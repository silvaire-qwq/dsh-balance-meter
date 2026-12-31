/**
 * Published DeepSeek API list prices, in currency units per one million tokens.
 * Prices checked 2026-12-27 against:
 *   https://api-docs.deepseek.com/zh-cn/quick_start/pricing/
 *   https://api-docs.deepseek.com/quick_start/pricing/
 *
 * Off-peak prices are half of peak prices. Peak hours are Beijing time
 * Monday-Friday 09:00-12:00 and 14:00-18:00, excluding Chinese public
 * holidays. Weekends and holidays are off-peak all day.
 */

export const PRICE_CHECKED_ON = '2026-12-27'

export const MODEL_PRICES = {
  'deepseek-flash': {
    CNY: {
      offPeak: { cacheHit: 0.02, cacheMiss: 1, output: 4 },
      peak: { cacheHit: 0.04, cacheMiss: 2, output: 8 },
    },
    USD: {
      offPeak: { cacheHit: 0.003, cacheMiss: 0.15, output: 0.6 },
      peak: { cacheHit: 0.006, cacheMiss: 0.3, output: 1.2 },
    },
  },
  'deepseek-v4-pro': {
    CNY: {
      offPeak: { cacheHit: 0.15, cacheMiss: 4.5, output: 13.5 },
      peak: { cacheHit: 0.3, cacheMiss: 9, output: 27 },
    },
    USD: {
      offPeak: { cacheHit: 0.022, cacheMiss: 0.66, output: 1.98 },
      peak: { cacheHit: 0.044, cacheMiss: 1.32, output: 3.96 },
    },
  },
}

/** Public holiday dates (all off-peak) for the years covered by the checked price page. */
const HOLIDAY_RANGES = [
  // 2026, 国办发明电〔2025〕7号
  ['2026-01-01', '2026-01-03'],
  ['2026-02-15', '2026-02-23'],
  ['2026-04-04', '2026-04-06'],
  ['2026-05-01', '2026-05-05'],
  ['2026-06-19', '2026-06-21'],
  ['2026-09-25', '2026-09-27'],
  ['2026-10-01', '2026-10-07'],
  // 2027, 国办发明电〔2026〕10号
  ['2027-01-01', '2027-01-03'],
  ['2027-02-05', '2027-02-13'],
  ['2027-04-03', '2027-04-05'],
  ['2027-05-01', '2027-05-05'],
  ['2027-06-09', '2027-06-09'],
  ['2027-09-15', '2027-09-15'],
  ['2027-10-01', '2027-10-07'],
]

function expandHolidays(ranges) {
  const days = new Set()
  for (const [from, to] of ranges) {
    const cursor = new Date(`${from}T00:00:00Z`)
    const end = new Date(`${to}T00:00:00Z`)
    while (cursor <= end) {
      days.add(cursor.toISOString().slice(0, 10))
      cursor.setUTCDate(cursor.getUTCDate() + 1)
    }
  }
  return days
}

export const HOLIDAYS = expandHolidays(HOLIDAY_RANGES)

/** Beijing time date parts for one epoch-millisecond timestamp (China has no DST). */
export function beijingParts(timeMs) {
  const shifted = new Date(timeMs + 8 * 60 * 60 * 1000)
  return {
    date: shifted.toISOString().slice(0, 10),
    weekday: shifted.getUTCDay(), // 0 Sunday ... 6 Saturday
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  }
}

/** Whether one epoch-millisecond timestamp falls in DeepSeek's published peak window. */
export function isPeakTime(timeMs) {
  const { date, weekday, minutes } = beijingParts(timeMs)
  if (weekday === 0 || weekday === 6) return false
  if (HOLIDAYS.has(date)) return false
  return (minutes >= 9 * 60 && minutes < 12 * 60)
    || (minutes >= 14 * 60 && minutes < 18 * 60)
}

/**
 * Resolve a model ID to the price sheet row that bills it.
 * @param {string | null | undefined} model
 * @returns {'deepseek-flash' | 'deepseek-v4-pro' | null}
 */
export function priceBookForModel(model) {
  if (typeof model !== 'string') return null
  const id = model.trim().toLowerCase()
  if (id === 'deepseek-flash' || id.startsWith('deepseek-v4-flash') || id.startsWith('deepseek-v4.1-flash')) {
    return 'deepseek-flash'
  }
  if (id === 'deepseek-v4-pro' || id.startsWith('deepseek-v4-pro-')) return 'deepseek-v4-pro'
  return null
}

/**
 * Estimate one attempt's cost in both currencies from its disjoint token buckets.
 * Cache-write tokens are charged at the cache-miss input rate; DeepSeek's API
 * does not currently report a separate cache-write bucket.
 * @param {string | null | undefined} model
 * @param {{ uncachedInputTokens: number, cacheReadTokens: number, cacheWriteTokens: number, outputTokens: number }} tokens
 * @param {number} timeMs settlement timestamp of the attempt
 * @returns {{ CNY: number, USD: number } | null} null when the model has no published rate here
 */
export function estimateCost(model, tokens, timeMs) {
  const bookKey = priceBookForModel(model)
  if (bookKey === null) return null
  const book = MODEL_PRICES[bookKey]
  const band = isPeakTime(timeMs) ? 'peak' : 'offPeak'
  const missInput = tokens.uncachedInputTokens + tokens.cacheWriteTokens
  const result = { CNY: 0, USD: 0 }
  for (const currency of ['CNY', 'USD']) {
    const rate = book[currency][band]
    result[currency] = (
      missInput * rate.cacheMiss
      + tokens.cacheReadTokens * rate.cacheHit
      + tokens.outputTokens * rate.output
    ) / 1_000_000
    // Guard against NaN/Infinity leaking into persisted projection state.
    if (!Number.isFinite(result[currency])) result[currency] = 0
  }
  return result
}
