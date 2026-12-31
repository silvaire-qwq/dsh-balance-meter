/**
 * Whole-log spend projection for one Session.
 *
 * The fold follows the same attempt-replacement rules as the built-in
 * `tokenUsage` projection, but prices each sample immediately at the route's
 * published rate and at the attempt's Beijing-time peak/off-peak band. The
 * result is a client-visible, checkpointable JSON snapshot; nothing here
 * performs I/O or touches the Session log.
 */

import { estimateCost, priceBookForModel } from './pricing.mjs'

export const BALANCE_PROJECTION_KEY = 'balanceMeter'
export const BALANCE_PROJECTION_VERSION = 3

const TOKEN_BUCKETS = [
  'uncachedInputTokens',
  'cacheReadTokens',
  'cacheWriteTokens',
  'outputTokens',
]

/** The projection registry only calls `parse` on its schemas. */
const passthroughSchema = Object.freeze({
  parse(value) { return value },
  safeParse(value) { return { success: true, data: value } },
})

/** @returns {object} a new empty client view */
export function emptyView() {
  return {
    turns: 0,
    steps: 0,
    tokens: {
      uncachedInputTokens: 0,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    },
    cost: { CNY: 0, USD: 0 },
    dailyCosts: {},
    currentTurnCost: { CNY: 0, USD: 0 },
    currentStepCost: { CNY: 0, USD: 0 },
    currentTurnUnpricedTokens: 0,
    currentStepUnpricedTokens: 0,
    unpricedTokens: 0,
    models: [],
    unpricedModels: [],
  }
}

function isCount(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function normalizeBuckets(usage) {
  if (typeof usage !== 'object' || usage === null) return null
  if (!isCount(usage.inputTokens) || !isCount(usage.outputTokens)) return null
  const cacheRead = usage.cacheReadTokens ?? 0
  const cacheWrite = usage.cacheWriteTokens ?? 0
  if (!isCount(cacheRead) || !isCount(cacheWrite)) return null
  return {
    uncachedInputTokens: usage.inputTokens,
    cacheReadTokens: cacheRead,
    cacheWriteTokens: cacheWrite,
    outputTokens: usage.outputTokens,
  }
}

function sumTokens(buckets) {
  return buckets.uncachedInputTokens + buckets.cacheReadTokens
    + buckets.cacheWriteTokens + buckets.outputTokens
}

function streamChunk(stream, type) {
  if (!Array.isArray(stream)) return undefined
  for (let index = stream.length - 1; index >= 0; index -= 1) {
    const record = stream[index]
    if (record?.type === 'chunk' && record.chunk?.type === type) return record.chunk
  }
  return undefined
}

function usageOf(event) {
  if (event.type === 'assistant/message' && event.data?.usage !== undefined) return event.data.usage
  if (event.type !== 'assistant/message' && event.type !== 'assistant/attempt') return undefined
  return streamChunk(event.data?.stream, 'usage')?.usage
}

function routeFrom(value) {
  if (typeof value !== 'object' || value === null) return null
  const provider = typeof value.provider === 'string' ? value.provider.trim() : ''
  const model = typeof value.model === 'string' ? value.model.trim() : ''
  return provider === '' && model === '' ? null : { provider, model }
}

function sameRoute(left, right) {
  if (left === right) return true
  return left !== null && right !== null && left.provider === right.provider && left.model === right.model
}

function labelOf(route) {
  if (route === null) return 'unknown'
  return route.model || route.provider || 'unknown'
}

function addUnique(list, value) {
  return list.includes(value) ? list : [...list, value]
}

function cleanCost(value) {
  if (!Number.isFinite(value) || value <= 0) return 0
  return Math.round(value * 1e12) / 1e12
}

function cleanCount(value) {
  if (!Number.isFinite(value) || value <= 0) return 0
  return Math.round(value)
}

/** Local calendar day key for bucketing a Session's spend into "today". */
export function localDayKey(timeMs) {
  const date = new Date(timeMs)
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function nextViewWithUsage(state, sample, nextLast) {
  const previous = state.last !== null
    && state.last.turn === sample.turn
    && state.last.step === sample.step
    ? state.last
    : null
  const previousBuckets = previous?.buckets ?? {
    uncachedInputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, outputTokens: 0,
  }
  const nextTokens = {}
  for (const bucket of TOKEN_BUCKETS) {
    nextTokens[bucket] = cleanCount(state.view.tokens[bucket] - previousBuckets[bucket] + sample.buckets[bucket])
  }
  nextTokens.totalTokens = sumTokens(nextTokens)
  const previousCost = previous?.cost ?? { CNY: 0, USD: 0 }
  const nextCost = {
    CNY: cleanCost(state.view.cost.CNY - previousCost.CNY + sample.cost.CNY),
    USD: cleanCost(state.view.cost.USD - previousCost.USD + sample.cost.USD),
  }
  const nextUnpriced = cleanCount(state.view.unpricedTokens - (previous?.unpricedTokens ?? 0) + sample.unpricedTokens)

  let models = state.view.models
  if (!models.includes(sample.label)) models = [...models, sample.label]
  let unpricedModels = state.view.unpricedModels
  if (sample.unpricedTokens > 0) unpricedModels = addUnique(unpricedModels, sample.label)

  // Current-turn and current-step accumulators follow the same replacement
  // delta as the whole-session totals, so retries and streaming samples are
  // reflected without double-counting.
  let currentTurn = state.currentTurn
  let currentStep = state.currentStep
  let currentTurnCost = { ...state.currentTurnCost }
  let currentStepCost = { ...state.currentStepCost }
  let currentTurnUnpricedTokens = state.currentTurnUnpricedTokens
  let currentStepUnpricedTokens = state.currentStepUnpricedTokens
  if (sample.turn !== currentTurn) {
    currentTurn = sample.turn
    currentTurnCost = { CNY: 0, USD: 0 }
    currentTurnUnpricedTokens = 0
    currentStep = null
    currentStepCost = { CNY: 0, USD: 0 }
    currentStepUnpricedTokens = 0
  }
  if (currentStep === null || currentStep.turn !== sample.turn || currentStep.step !== sample.step) {
    currentStep = { turn: sample.turn, step: sample.step }
    currentStepCost = { CNY: 0, USD: 0 }
    currentStepUnpricedTokens = 0
  }
  const costDelta = {
    CNY: sample.cost.CNY - previousCost.CNY,
    USD: sample.cost.USD - previousCost.USD,
  }
  const unpricedDelta = sample.unpricedTokens - (previous?.unpricedTokens ?? 0)
  currentTurnCost = {
    CNY: cleanCost(currentTurnCost.CNY + costDelta.CNY),
    USD: cleanCost(currentTurnCost.USD + costDelta.USD),
  }
  currentStepCost = {
    CNY: cleanCost(currentStepCost.CNY + costDelta.CNY),
    USD: cleanCost(currentStepCost.USD + costDelta.USD),
  }
  currentTurnUnpricedTokens = cleanCount(currentTurnUnpricedTokens + unpricedDelta)
  currentStepUnpricedTokens = cleanCount(currentStepUnpricedTokens + unpricedDelta)

  // Daily buckets back the cross-Session "today" total. A forked Session's
  // inherited prefix is already billed in its parent, so those samples adjust
  // the Session totals above but never the daily bucket.
  let dailyCosts = state.view.dailyCosts ?? {}
  const adjustDay = (day, deltaCny, deltaUsd, deltaUnpriced) => {
    const current = dailyCosts[day] ?? { CNY: 0, USD: 0, unpricedTokens: 0 }
    const next = {
      CNY: cleanCost(current.CNY + deltaCny),
      USD: cleanCost(current.USD + deltaUsd),
      unpricedTokens: cleanCount(current.unpricedTokens + deltaUnpriced),
    }
    if (next.CNY === 0 && next.USD === 0 && next.unpricedTokens === 0) delete dailyCosts[day]
    else dailyCosts[day] = next
  }
  if (previous?.counted === true || sample.counted === true) {
    dailyCosts = { ...dailyCosts }
    if (previous?.counted === true) {
      adjustDay(previous.day, -previous.cost.CNY, -previous.cost.USD, -previous.unpricedTokens)
    }
    if (sample.counted === true) {
      adjustDay(sample.day, sample.cost.CNY, sample.cost.USD, sample.unpricedTokens)
    }
  }

  const view = {
    ...state.view,
    tokens: nextTokens,
    cost: nextCost,
    dailyCosts,
    currentTurnCost,
    currentStepCost,
    currentTurnUnpricedTokens,
    currentStepUnpricedTokens,
    unpricedTokens: nextUnpriced,
    models,
    unpricedModels,
  }
  return {
    ...state,
    last: nextLast,
    currentTurn,
    currentStep,
    currentTurnCost,
    currentStepCost,
    currentTurnUnpricedTokens,
    currentStepUnpricedTokens,
    view,
  }
}

/**
 * Pure transition for one committed Session event. Unrelated events return the
 * same state reference, matching the projection contract.
 * @param {object} state
 * @param {object} event
 * @returns {object}
 */
export function foldBalanceMeter(state, event) {
  switch (event.type) {
    case 'request/header': {
      const route = routeFrom(event.data?.header?.config)
      if (route === null || sameRoute(route, state.currentRoute)) return state
      return { ...state, currentRoute: route }
    }
    case 'llm/retry-started': {
      if (state.last === null) return state
      if (state.last.turn !== event.data?.turn || state.last.step !== event.data?.step) return state
      return { ...state, last: null }
    }
    case 'assistant/message':
    case 'assistant/attempt': {
      const usage = usageOf(event)
      if (usage === undefined) return state
      const buckets = normalizeBuckets(usage)
      if (buckets === null) return state
      const turn = event.data?.turn
      const step = event.data?.step
      if (!Number.isSafeInteger(turn) || !Number.isSafeInteger(step)) return state

      const route = event.type === 'assistant/message'
        ? (routeFrom(event.data?.message?.source) ?? state.currentRoute)
        : state.currentRoute
      const label = labelOf(route)
      const priced = estimateCost(route?.model, buckets, event.time)
      const known = priced !== null && priceBookForModel(route?.model) !== null
      const cost = priced ?? { CNY: 0, USD: 0 }
      const unpricedTokens = known ? 0 : sumTokens(buckets)
      const counted = typeof event.seq !== 'number' || event.seq >= state.inheritedEventCount
      const sample = {
        turn,
        step,
        buckets,
        cost,
        unpricedTokens,
        label,
        day: localDayKey(event.time),
        counted,
      }
      const closed = event.type === 'assistant/attempt' && streamChunk(event.data?.stream, 'finish') !== undefined
      return nextViewWithUsage(state, sample, closed ? null : sample)
    }
    case 'turn/start': {
      const turn = event.data?.turn
      if (!Number.isSafeInteger(turn)) return state
      const zero = { CNY: 0, USD: 0 }
      const view = {
        ...state.view,
        currentTurnCost: zero,
        currentStepCost: zero,
        currentTurnUnpricedTokens: 0,
        currentStepUnpricedTokens: 0,
      }
      return {
        ...state,
        currentTurn: turn,
        currentStep: null,
        currentTurnCost: zero,
        currentStepCost: zero,
        currentTurnUnpricedTokens: 0,
        currentStepUnpricedTokens: 0,
        view,
      }
    }
    case 'step/start': {
      const turn = event.data?.turn
      const step = event.data?.step
      if (!Number.isSafeInteger(turn) || !Number.isSafeInteger(step)) return state
      const zero = { CNY: 0, USD: 0 }
      const newTurn = turn !== state.currentTurn
      const currentTurnCost = newTurn ? zero : state.currentTurnCost
      const currentTurnUnpricedTokens = newTurn ? 0 : state.currentTurnUnpricedTokens
      const view = {
        ...state.view,
        currentTurnCost,
        currentStepCost: zero,
        currentTurnUnpricedTokens,
        currentStepUnpricedTokens: 0,
      }
      return {
        ...state,
        currentTurn: turn,
        currentStep: { turn, step },
        currentTurnCost,
        currentStepCost: zero,
        currentTurnUnpricedTokens,
        currentStepUnpricedTokens: 0,
        view,
      }
    }
    case 'step/end': {
      const turn = event.data?.turn
      if (!Number.isSafeInteger(turn)) return state
      const turns = state.lastTurn === turn ? state.view.turns : state.view.turns + 1
      const view = { ...state.view, turns, steps: state.view.steps + 1 }
      return { ...state, lastTurn: turn, view }
    }
    default:
      return state
  }
}

/** Registration object for `ctx.sessionProjections.register()`. */
export const balanceMeterProjection = {
  key: BALANCE_PROJECTION_KEY,
  stateVersion: BALANCE_PROJECTION_VERSION,
  stateSchema: passthroughSchema,
  init: (_header, inheritedEventCount) => ({
    inheritedEventCount: Number.isSafeInteger(inheritedEventCount) ? inheritedEventCount : 0,
    currentRoute: null,
    last: null,
    lastTurn: null,
    currentTurn: null,
    currentStep: null,
    currentTurnCost: { CNY: 0, USD: 0 },
    currentStepCost: { CNY: 0, USD: 0 },
    currentTurnUnpricedTokens: 0,
    currentStepUnpricedTokens: 0,
    view: emptyView(),
  }),
  apply: foldBalanceMeter,
  wire: {
    viewSchema: passthroughSchema,
    view: state => state.view,
    summary: true,
  },
}
