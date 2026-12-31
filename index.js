/** Host half: registers the whole-log balanceMeter spend projection and the balance fallback. */

import { balanceMeterProjection } from './projection.mjs'

export const name = 'balance-meter'

/** The projection registry is required; without it this bundle stays inactive. */
export const inject = ['sessionProjections']

const API_KEY_REF = 'DEEPSEEK_API_KEY'
const BALANCE_URL = 'https://api.deepseek.com/user/balance'
const BALANCE_ROUTE = '/balance-meter/api/balance'
const CACHE_MS = 10_000
const REQUEST_TIMEOUT_MS = 8_000

/** Send one JSON response and close it. */
function sendJson(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

/** Convert one API balance quantity into the wallet shape the Client reads. */
function walletEntry(currency, amount) {
  const value = Number(amount)
  return { currency, balance: Number.isFinite(value) ? String(value) : '0' }
}

/**
 * Convert the API-key balance response into the AccountDetails balance shape.
 * The API reports topped-up and granted balances separately, matching value and
 * bonusWallets in the signed-in account response.
 */
function toBalanceDetails(payload) {
  const infos = Array.isArray(payload?.balance_infos) ? payload.balance_infos : []
  const value = []
  const bonusWallets = []
  for (const info of infos) {
    if (typeof info?.currency !== 'string') continue
    value.push(walletEntry(info.currency, info.topped_up_balance))
    bonusWallets.push(walletEntry(info.currency, info.granted_balance))
  }
  if (value.length === 0) return null
  return { status: 'ready', value, bonusWallets }
}

/** Read the official balance through the profile's DeepSeek API key, without exposing the key. */
async function readApiKeyBalance(ctx) {
  let key
  const credentials = ctx.get('credentials')
  if (credentials !== undefined) key = (await credentials.resolve(API_KEY_REF))?.value
  if (key === undefined || key.trim() === '') key = process.env[API_KEY_REF]
  if (key === undefined || key.trim() === '') return null
  const response = await fetch(BALANCE_URL, {
    headers: {
      authorization: `Bearer ${key.trim()}`,
      accept: 'application/json',
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!response.ok) return null
  return toBalanceDetails(await response.json())
}

/**
 * Register the spend projection, and serve a signed-out balance fallback.
 * The Web profile's account sign-in only accepts loopback callback origins, so
 * a browser opened through a LAN address cannot complete account sign-in. That
 * fallback keeps the meter useful there by querying the official API-key
 * balance endpoint from the Host, where the key stays.
 * @param {object} ctx - Host plugin context.
 */
export async function apply(ctx) {
  await ctx.sessionProjections.register(balanceMeterProjection)
  let cached = { at: 0, details: null }
  ctx.inject(['webServer'], (web) => {
    web.effect(() => web.webServer.register({
      kind: 'exact',
      path: BALANCE_ROUTE,
      auth: 'required',
      handler: async (req, res, peer) => {
        if (peer?.principal.kind !== 'owner') {
          sendJson(res, 403, { status: 'failed', code: 'forbidden' })
          return
        }
        if (req.method !== 'GET') {
          res.setHeader('allow', 'GET')
          sendJson(res, 405, { status: 'failed', code: 'method-not-allowed' })
          return
        }
        const now = Date.now()
        if (now - cached.at >= CACHE_MS) {
          let details = null
          try {
            details = await readApiKeyBalance(ctx)
          } catch {
            details = null
          }
          cached = { at: Date.now(), details }
        }
        if (cached.details === null) {
          sendJson(res, 404, { status: 'failed' })
          return
        }
        sendJson(res, 200, cached.details)
      },
    }), 'balance-meter: API-key balance route')
  })
}
