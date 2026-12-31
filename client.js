window.__ModuleLoader__.load({
  id: '@local/dsh-balance-meter',
  factory(require) {
    'use strict'

    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement

    const NS = 'balanceMeter'
    const SLOT = 'conversation.composer.dock'
    const SLOT_ID = 'balance'
    const SLOT_ORDER = 2

    const CSS = `
.dsh-bw-anchor {
  display: inline-flex;
  min-width: 0;
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
}
.dsh-bw-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  max-width: 100%;
  padding: 1px 8px;
  border: none;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-variant-numeric: tabular-nums;
  line-height: inherit;
  white-space: nowrap;
  cursor: pointer;
}
.dsh-bw-pill svg {
  width: 14px;
  height: 14px;
  flex: none;
}
.dsh-bw-pill[aria-expanded='true'] {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}
@media (hover: hover) {
  .dsh-bw-pill:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-secondary);
  }
}
.dsh-bw-pill:focus-visible,
.dsh-bw-refresh:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.dsh-bw-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsh-bw-value {
  flex: none;
  font-variant-numeric: tabular-nums;
}
.dsh-bw-panel {
  position: fixed;
  z-index: 1100;
  box-sizing: border-box;
  width: max-content;
  min-width: min(300px, calc(100vw - 24px));
  max-width: min(400px, calc(100vw - 24px));
  padding: 16px;
  border: 0;
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-specific-menu, var(--dsw-alias-bg-overlay));
  backdrop-filter: var(--dsw-menu-backdrop-filter);
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l1);
  box-shadow: var(--dsw-elevation-prominent);
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  cursor: default;
  max-height: calc(100dvh - 12px - max(12px, var(--dsh-frame-overlay-top, 12px)));
  overflow-x: hidden;
  overflow-y: auto;
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
  position-area: none;
  top: max(12px, var(--dsh-frame-overlay-top, 12px));
  bottom: calc(anchor(top) + 8px);
  left: anchor(left);
  right: 12px;
  position-try-fallbacks: --dsh-bw-window, --dsh-bw-opposite, --dsh-bw-wide-opposite, --dsh-bw-tall, --dsh-bw-viewport;
  align-self: end;
  justify-self: start;
  height: fit-content;
  min-height: 0;
  margin: 0;
}
.dsh-bw-panel:focus {
  outline: none;
}
.dsh-bw-title {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 8px;
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.dsh-bw-titleLabel {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.dsh-bw-titleLabel svg {
  width: 14px;
  height: 14px;
  flex: none;
}
.dsh-bw-titleValue {
  flex: none;
  font-variant-numeric: tabular-nums;
}
.dsh-bw-titleRight {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
}
.dsh-bw-notice {
  margin: -2px 0 10px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 17px;
}
.dsh-bw-titleRule {
  margin-bottom: 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}
.dsh-bw-details {
  display: grid;
  grid-template-columns: minmax(76px, auto) minmax(0, 1fr);
  gap: 6px 16px;
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-bw-details dt,
.dsh-bw-details dd {
  min-width: 0;
  margin: 0;
}
.dsh-bw-details dd {
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.dsh-bw-refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  flex: none;
  width: 24px;
  height: 24px;
  margin: -3px -4px -3px 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  line-height: inherit;
  cursor: pointer;
}
@media (hover: hover) {
  .dsh-bw-refresh:hover {
    background: var(--dsw-alias-interactive-bg-hover);
    color: var(--dsw-alias-label-secondary);
  }
}
.dsh-bw-refresh:disabled {
  cursor: default;
  opacity: 0.6;
}
.dsh-bw-refresh svg {
  width: 12px;
  height: 12px;
  flex: none;
}
@keyframes dsh-bw-spin {
  to { transform: rotate(360deg); }
}
.dsh-bw-refresh[data-refreshing='true'] svg {
  animation: dsh-bw-spin 1s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .dsh-bw-refresh[data-refreshing='true'] svg { animation: none; }
}
@position-try --dsh-bw-window {
  position-area: none;
  top: max(12px, var(--dsh-frame-overlay-top, 12px));
  bottom: calc(anchor(top) + 8px);
  left: 12px;
  right: 12px;
  margin: 0;
  align-self: safe end;
  justify-self: safe end;
}
@position-try --dsh-bw-opposite {
  top: calc(anchor(bottom) + 8px);
  bottom: 12px;
  align-self: start;
}
@position-try --dsh-bw-wide-opposite {
  top: calc(anchor(bottom) + 8px);
  bottom: 12px;
  left: 12px;
  right: 12px;
  align-self: start;
  justify-self: safe end;
}
@position-try --dsh-bw-tall {
  position-area: none;
  top: max(12px, var(--dsh-frame-overlay-top, 12px));
  bottom: 12px;
  left: anchor(left);
  right: 12px;
  margin: 0;
  align-self: safe start;
  justify-self: start;
}
@position-try --dsh-bw-viewport {
  position-area: none;
  inset: max(12px, var(--dsh-frame-overlay-top, 12px)) 12px 12px;
  margin: 0;
  align-self: safe start;
  justify-self: safe end;
}
`

    const MESSAGES = {
      en: {
        'pill.label': 'Balance',
        'dialog.title': 'Remaining balance',
        'dialog.todayCost': 'Spent today',
        'dialog.chatCost': 'This chat spent',
        'dialog.currentTurn': 'Current turn spend',
        'dialog.currentStep': 'Current step spend',
        'dialog.loading': 'Loading balance…',
        'dialog.signedOut': 'Sign in to DeepSeek to see your balance',
        'dialog.loadFailed': 'Balance is unavailable. Try again.',
        'dialog.refresh': 'Refresh balance',
        'dialog.triggerAria': 'Remaining balance {balance}. Open details',
      },
      zh: {
        'pill.label': '剩余余额',
        'dialog.title': '剩余余额',
        'dialog.todayCost': '今天共花费',
        'dialog.chatCost': '本次对话共消耗',
        'dialog.currentTurn': '当前轮次花费',
        'dialog.currentStep': '当前步骤花费',
        'dialog.loading': '正在读取余额…',
        'dialog.signedOut': '登录 DeepSeek 账号后显示余额',
        'dialog.loadFailed': '余额暂时无法获取，请重试',
        'dialog.refresh': '刷新余额',
        'dialog.triggerAria': '剩余余额 {balance}，打开明细',
      },
      ja: {
        'pill.label': '残高',
        'dialog.title': '残高',
        'dialog.todayCost': '本日の合計消費',
        'dialog.chatCost': 'この会話の合計消費',
        'dialog.currentTurn': '現在のターン消費',
        'dialog.currentStep': '現在のステップ消費',
        'dialog.loading': '残高を読み込み中…',
        'dialog.signedOut': 'DeepSeek にサインインすると残高が表示されます',
        'dialog.loadFailed': '残高を取得できません。もう一度お試しください。',
        'dialog.refresh': '残高を更新',
        'dialog.triggerAria': '残高 {balance}。詳細を開く',
      },
      es: {
        'pill.label': 'Saldo',
        'dialog.title': 'Saldo restante',
        'dialog.todayCost': 'Gastado hoy',
        'dialog.chatCost': 'Esta conversación gastó',
        'dialog.currentTurn': 'Gasto del turno actual',
        'dialog.currentStep': 'Gasto del paso actual',
        'dialog.loading': 'Cargando saldo…',
        'dialog.signedOut': 'Inicia sesión en DeepSeek para ver tu saldo',
        'dialog.loadFailed': 'El saldo no está disponible. Inténtalo de nuevo.',
        'dialog.refresh': 'Actualizar saldo',
        'dialog.triggerAria': 'Saldo restante {balance}. Abrir detalles',
      },
      fr: {
        'pill.label': 'Solde',
        'dialog.title': 'Solde restant',
        "dialog.todayCost": "Dépensé aujourd'hui",
        'dialog.chatCost': 'Cette conversation a dépensé',
        'dialog.currentTurn': 'Dépense du tour actuel',
        "dialog.currentStep": "Dépense de l'étape actuelle",
        'dialog.loading': 'Chargement du solde…',
        'dialog.signedOut': 'Connectez-vous à DeepSeek pour voir votre solde',
        'dialog.loadFailed': 'Le solde est indisponible. Réessayez.',
        'dialog.refresh': 'Actualiser le solde',
        'dialog.triggerAria': 'Solde restant {balance}. Ouvrir les détails',
      },
      de: {
        'pill.label': 'Guthaben',
        'dialog.title': 'Verbleibendes Guthaben',
        'dialog.todayCost': 'Heute ausgegeben',
        'dialog.chatCost': 'Dieser Chat kostete',
        'dialog.currentTurn': 'Aktuelle Runde',
        'dialog.currentStep': 'Aktueller Schritt',
        'dialog.loading': 'Guthaben wird geladen…',
        'dialog.signedOut': 'Melde dich bei DeepSeek an, um dein Guthaben zu sehen',
        'dialog.loadFailed': 'Guthaben ist nicht verfügbar. Versuche es erneut.',
        'dialog.refresh': 'Guthaben aktualisieren',
        'dialog.triggerAria': 'Verbleibendes Guthaben {balance}. Details öffnen',
      },
      ru: {
        'pill.label': 'Баланс',
        'dialog.title': 'Остаток баланса',
        'dialog.todayCost': 'Потрачено сегодня',
        'dialog.chatCost': 'Этот чат потратил',
        'dialog.currentTurn': 'Текущий ход',
        'dialog.currentStep': 'Текущий шаг',
        'dialog.loading': 'Загрузка баланса…',
        'dialog.signedOut': 'Войдите в DeepSeek, чтобы увидеть баланс',
        'dialog.loadFailed': 'Баланс недоступен. Попробуйте снова.',
        'dialog.refresh': 'Обновить баланс',
        'dialog.triggerAria': 'Остаток баланса {balance}. Открыть подробности',
      },
      pt: {
        'pill.label': 'Saldo',
        'dialog.title': 'Saldo restante',
        'dialog.todayCost': 'Gasto hoje',
        'dialog.chatCost': 'Esta conversa gastou',
        'dialog.currentTurn': 'Turno atual',
        'dialog.currentStep': 'Passo atual',
        'dialog.loading': 'Carregando saldo…',
        'dialog.signedOut': 'Entre no DeepSeek para ver seu saldo',
        'dialog.loadFailed': 'O saldo está indisponível. Tente novamente.',
        'dialog.refresh': 'Atualizar saldo',
        'dialog.triggerAria': 'Saldo restante {balance}. Abrir detalhes',
      },
    }

    const LOCALE_TAGS = {
      en: 'en-US', zh: 'zh-CN', ja: 'ja-JP', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', ru: 'ru-RU', pt: 'pt-BR',
    }
    const CURRENCY_KEYS = ['CNY', 'USD']

    function WalletIcon() {
      return h('svg', {
        width: 24,
        height: 24,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': true,
      }, h('path', {
        d: 'M15.75 14.5C15.3358 14.5 15 14.8358 15 15.25C15 15.6642 15.3358 16 15.75 16H18.25C18.6642 16 19 15.6642 19 15.25C19 14.8358 18.6642 14.5 18.25 14.5H15.75ZM4.75 5C3.23122 5 2 6.23122 2 7.75V16.25C2 17.7688 3.23122 19 4.75 19H19.25C20.7688 19 22 17.7688 22 16.25V7.75C22 6.23122 20.7688 5 19.25 5H4.75ZM3.5 16.25V11H20.5V16.25C20.5 16.9404 19.9404 17.5 19.25 17.5H4.75C4.05964 17.5 3.5 16.9404 3.5 16.25ZM3.5 9.5V7.75C3.5 7.05964 4.05964 6.5 4.75 6.5H19.25C19.9404 6.5 20.5 7.05964 20.5 7.75V9.5H3.5Z',
        fill: 'currentColor',
      }))
    }

    function BuiltinRefreshIcon() {
      const id = 'dsw-icon-refresh-outline-regular'
      return h('svg', {
        width: 12,
        height: 12,
        'data-icon': id,
        'aria-hidden': true,
      }, h('use', { href: '#' + id }))
    }

    function normalizeLocaleTag(localeId) {
      if (typeof localeId !== 'string' || localeId === '') return 'en-US'
      return LOCALE_TAGS[localeId] || localeId.replace(/_/g, '-')
    }

    function isFiniteNonNegative(value) {
      return typeof value === 'number' && Number.isFinite(value) && value >= 0
    }

    function formatCurrency(amount, currency, localeId, digits) {
      const safe = Number.isFinite(amount) ? amount : 0
      try {
        return new Intl.NumberFormat(normalizeLocaleTag(localeId), {
          style: 'currency',
          currency,
          currencyDisplay: 'narrowSymbol',
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        }).format(safe)
      } catch {
        const symbol = currency === 'USD' ? '$' : '¥'
        return symbol + safe.toFixed(digits)
      }
    }

    function formatBalance(amount, currency, localeId) {
      const safe = Number.isFinite(amount) ? amount : 0
      if (safe === 0) return formatCurrency(0, currency, localeId, 2)
      const magnitude = Math.abs(safe)
      if (safe < 0) {
        const rounded = Math.max(0.01, Math.ceil(magnitude * 100 - 1e-9) / 100)
        return '-' + formatCurrency(rounded, currency, localeId, 2)
      }
      if (magnitude < 0.01) return '<' + formatCurrency(0.01, currency, localeId, 2)
      const truncated = Math.floor(magnitude * 100 + 1e-9) / 100
      return formatCurrency(truncated, currency, localeId, 2)
    }

    function formatCost(amount, currency, localeId) {
      const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0
      if (safe === 0) return formatCurrency(0, currency, localeId, 4)
      const magnitude = Math.abs(safe)
      const digits = magnitude < 0.0001 ? 6 : magnitude < 1 ? 4 : 2
      return formatCurrency(safe, currency, localeId, digits)
    }

    function walletAmount(wallets, currency) {
      let total = 0
      for (const wallet of Array.isArray(wallets) ? wallets : []) {
        if (wallet?.currency !== currency) continue
        const value = Number(wallet.balance)
        if (Number.isFinite(value)) total += value
      }
      return total
    }

    function readWalletSummary(details) {
      const normal = Array.isArray(details?.value) ? details.value : []
      const bonus = Array.isArray(details?.bonusWallets) ? details.bonusWallets : []
      const totals = {}
      const present = new Set()
      for (const currency of CURRENCY_KEYS) {
        const normalAmount = walletAmount(normal, currency)
        const bonusAmount = walletAmount(bonus, currency)
        totals[currency] = { normal: normalAmount, bonus: bonusAmount, total: normalAmount + bonusAmount }
        if ([...normal, ...bonus].some(wallet => wallet?.currency === currency)) present.add(currency)
      }
      let currency = null
      if (present.has('CNY') && present.has('USD')) {
        currency = totals.CNY.total <= 0 && totals.USD.total > 0 ? 'USD' : 'CNY'
      } else if (present.has('CNY')) {
        currency = 'CNY'
      } else if (present.has('USD')) {
        currency = 'USD'
      }
      return { currency, totals }
    }

    function readClientVersion() {
      const release = globalThis.__DSH_BOOT__?.release
      if (release && typeof release.version === 'string' && release.version !== '') return release.version
      return '0.4.0-rc.1'
    }

    function localDayKey(timeMs) {
      const date = new Date(timeMs)
      const year = String(date.getFullYear()).padStart(4, '0')
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }

    function BalancePill(props) {
      const t = props.t
      const useProjection = props.useProjection
      const useSession = props.useSession
      const useSessions = props.useSessions
      const sessionId = props.sessionId
      const readBalance = props.readBalance
      const getLocaleId = props.getLocaleId
      const refreshSessions = props.refreshSessions

      const localeId = getLocaleId()
      const report = useProjection('balanceMeter')
      const running = useSession(session => session.running)
      const sessionsById = useSessions(list => list.byId)

      const [open, setOpen] = React.useState(false)
      const [balance, setBalance] = React.useState({ kind: 'loading' })
      const [refreshing, setRefreshing] = React.useState(false)
      const requestSeq = React.useRef(0)
      const inFlight = React.useRef(false)
      const mounted = React.useRef(true)
      const wasRunning = React.useRef(running)
      const rootRef = React.useRef(null)
      const panelRef = React.useRef(null)
      const buttonRef = React.useRef(null)
      const generatedId = React.useId().replace(/[^\w-]/g, '')
      const anchorName = '--dsh-balance-' + generatedId
      const panelId = 'dsh-balance-panel-' + generatedId

      const refresh = React.useCallback((silent) => {
        if (inFlight.current) return
        inFlight.current = true
        const seq = ++requestSeq.current
        if (silent !== true) setRefreshing(true)
        let request
        try {
          request = Promise.resolve(readBalance())
        } catch (error) {
          request = Promise.reject(error)
        }
        request.then(result => {
          if (seq !== requestSeq.current || !mounted.current) return
          if (!result || result.ok !== true) {
            setBalance({ kind: 'failed' })
            return
          }
          const value = result.value
          if (value === null || value === undefined) {
            setBalance({ kind: 'signed-out' })
          } else if (value.status === 'ready') {
            setBalance({ kind: 'ready', details: value })
          } else {
            setBalance({ kind: 'failed' })
          }
        }).catch(() => {
          if (seq === requestSeq.current && mounted.current) setBalance({ kind: 'failed' })
        }).finally(() => {
          inFlight.current = false
          if (seq === requestSeq.current && mounted.current) setRefreshing(false)
        })
      }, [readBalance])

      const syncToday = React.useCallback(() => {
        try {
          const pending = refreshSessions()
          if (pending && typeof pending.catch === 'function') pending.catch(() => {})
        } catch {
          // The summary refresh is best effort; the live projection still renders.
        }
      }, [refreshSessions])

      React.useEffect(() => {
        mounted.current = true
        refresh(true)
        syncToday()
        return () => {
          mounted.current = false
          requestSeq.current += 1
        }
      }, [refresh])

      React.useEffect(() => {
        if (open) {
          refresh(true)
          syncToday()
        }
      }, [open, refresh, syncToday])

      React.useEffect(() => {
        if (wasRunning.current && !running) refresh(true)
        wasRunning.current = running
      }, [running, refresh])

      const usageSignal = report && report.tokens && Number.isFinite(report.tokens.totalTokens)
        ? report.tokens.totalTokens
        : 0
      const stepSignal = report && Number.isFinite(report.steps) ? report.steps : 0
      React.useEffect(() => {
        const timer = setTimeout(() => refresh(true), 900)
        return () => clearTimeout(timer)
      }, [usageSignal, stepSignal, refresh])

      React.useEffect(() => {
        if (!open) return undefined
        const timer = setInterval(() => {
          if (!document.hidden) refresh(true)
        }, 3000)
        return () => clearInterval(timer)
      }, [open, refresh])

      React.useEffect(() => {
        if (!open) return
        if (panelRef.current) panelRef.current.focus({ preventScroll: true })
      }, [open])

      React.useEffect(() => {
        if (!open) return undefined
        const isInside = target => {
          return (rootRef.current && rootRef.current.contains(target))
            || (panelRef.current && panelRef.current.contains(target))
        }
        const onPointerDown = event => {
          if (!isInside(event.target)) setOpen(false)
        }
        const onClick = event => {
          if (!isInside(event.target)) setOpen(false)
        }
        const onKeyDown = event => {
          if (event.key !== 'Escape') return
          setOpen(false)
          if (buttonRef.current) buttonRef.current.focus()
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        document.addEventListener('click', onClick, true)
        document.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          document.removeEventListener('click', onClick, true)
          document.removeEventListener('keydown', onKeyDown)
        }
      }, [open])

      const wallet = balance.kind === 'ready' ? readWalletSummary(balance.details) : { currency: null, totals: null }
      const balanceCurrency = wallet.currency
      const balanceAmount = balanceCurrency && wallet.totals ? wallet.totals[balanceCurrency].total : null
      const balanceDisplay = balance.kind === 'ready'
        ? (balanceAmount !== null ? formatBalance(balanceAmount, balanceCurrency, localeId) : '—')
        : balance.kind === 'loading' ? '…' : '—'

      const costCurrency = balanceCurrency || 'CNY'
      const cost = report && report.cost ? report.cost : { CNY: 0, USD: 0 }
      const unpricedTokens = report && isFiniteNonNegative(report.unpricedTokens) ? report.unpricedTokens : 0
      const rawCost = isFiniteNonNegative(cost[costCurrency]) ? cost[costCurrency] : 0
      const currentTurnCost = report && report.currentTurnCost ? report.currentTurnCost : { CNY: 0, USD: 0 }
      const currentStepCost = report && report.currentStepCost ? report.currentStepCost : { CNY: 0, USD: 0 }
      const currentTurnAmount = isFiniteNonNegative(currentTurnCost[costCurrency]) ? currentTurnCost[costCurrency] : 0
      const currentStepAmount = isFiniteNonNegative(currentStepCost[costCurrency]) ? currentStepCost[costCurrency] : 0
      const currentTurnUnpriced = report && isFiniteNonNegative(report.currentTurnUnpricedTokens)
        ? report.currentTurnUnpricedTokens
        : 0
      const currentStepUnpriced = report && isFiniteNonNegative(report.currentStepUnpricedTokens)
        ? report.currentStepUnpricedTokens
        : 0
      const formatSpend = (amount, unpriced) => {
        if (unpriced > 0 && amount <= 0) return '—'
        return (unpriced > 0 ? '≥' : '') + formatCost(amount, costCurrency, localeId)
      }
      const todayKey = localDayKey(Date.now())
      let todayCny = 0
      let todayUsd = 0
      let todayUnpricedTokens = 0
      for (const [id, row] of Object.entries(sessionsById || {})) {
        const view = id === sessionId
          ? (report ?? row?.projectionValues?.balanceMeter)
          : row?.projectionValues?.balanceMeter
        const day = view && view.dailyCosts ? view.dailyCosts[todayKey] : undefined
        if (!day) continue
        if (isFiniteNonNegative(day.CNY)) todayCny += day.CNY
        if (isFiniteNonNegative(day.USD)) todayUsd += day.USD
        if (isFiniteNonNegative(day.unpricedTokens)) todayUnpricedTokens += day.unpricedTokens
      }
      const todayAmount = costCurrency === 'USD' ? todayUsd : todayCny
      const todayCostText = formatSpend(todayAmount, todayUnpricedTokens)
      const totalCostText = formatSpend(rawCost, unpricedTokens)
      const currentTurnText = formatSpend(currentTurnAmount, currentTurnUnpriced)
      const currentStepText = formatSpend(currentStepAmount, currentStepUnpriced)

      let notice = null
      if (balance.kind === 'loading') notice = t('dialog.loading')
      else if (balance.kind === 'signed-out') notice = t('dialog.signedOut')
      else if (balance.kind === 'failed') notice = t('dialog.loadFailed')

      const rows = [
        [t('dialog.todayCost'), todayCostText],
        [t('dialog.chatCost'), totalCostText],
        [t('dialog.currentTurn'), currentTurnText],
        [t('dialog.currentStep'), currentStepText],
      ]

      const trigger = h('button', {
        ref: buttonRef,
        type: 'button',
        className: 'dsh-bw-pill',
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-controls': open ? panelId : undefined,
        'aria-label': t('dialog.triggerAria', { balance: balanceDisplay }),
        onClick: () => setOpen(value => !value),
      },
        h(WalletIcon),
        h('span', { className: 'dsh-bw-label' }, t('pill.label')),
        h('span', { className: 'dsh-bw-value', 'aria-live': 'polite' }, balanceDisplay),
      )

      let panel = null
      if (open) {
        const detailNodes = rows.map((row, index) => h(React.Fragment, { key: index },
          h('dt', null, row[0]),
          h('dd', null, row[1]),
        ))
        panel = ReactDOM.createPortal(h('div', {
          ref: panelRef,
          id: panelId,
          className: 'dsh-bw-panel',
          role: 'dialog',
          'aria-label': t('dialog.title'),
          tabIndex: -1,
          style: { positionAnchor: anchorName },
        },
          h('div', { className: 'dsh-bw-title' },
            h('span', { className: 'dsh-bw-titleLabel' },
              h(WalletIcon),
              h('span', null, t('dialog.title')),
            ),
            h('span', { className: 'dsh-bw-titleRight' },
              h('span', { className: 'dsh-bw-titleValue', 'aria-live': 'polite' }, balanceDisplay),
              h('button', {
                type: 'button',
                className: 'dsh-bw-refresh',
                disabled: refreshing,
                'data-refreshing': refreshing ? 'true' : 'false',
                'aria-label': t('dialog.refresh'),
                title: t('dialog.refresh'),
                onClick: () => refresh(false),
              }, h(BuiltinRefreshIcon)),
            ),
          ),
          notice !== null && h('div', { className: 'dsh-bw-notice', role: 'status' }, notice),
          h('div', { className: 'dsh-bw-titleRule', 'aria-hidden': true }),
          detailNodes.length > 0 && h('dl', { className: 'dsh-bw-details' }, detailNodes),
        ), document.body)
      }

      return h(React.Fragment, null,
        h('span', {
          ref: rootRef,
          className: 'dsh-bw-anchor',
          style: { anchorName },
          'data-composer-stat': 'balance',
        }, trigger),
        panel,
      )
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'remote', 'remote:account'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, MESSAGES), 'balance-meter: locales')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.setAttribute('data-dsh-balance-meter', '')
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'balance-meter: styles')

        const locale = ctx.locale
        const readBalance = async () => {
          const version = readClientVersion()
          const metadata = {
            version,
            locale: locale.getSnapshot().active,
            timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
          }
          let accountResult
          try {
            accountResult = await ctx.remote.account.getBalance(metadata)
          } catch {
            accountResult = null
          }
          if (accountResult?.ok === true && accountResult.value?.status === 'ready') return accountResult
          try {
            const response = await fetch('/balance-meter/api/balance', {
              credentials: 'same-origin',
              cache: 'no-store',
            })
            if (response.ok) {
              const value = await response.json()
              if (value?.status === 'ready') return { ok: true, value }
            }
          } catch {
            // The signed-out account result remains the answer when the fallback fails.
          }
          return accountResult ?? { ok: false }
        }
        const getLocaleId = () => locale.getSnapshot().active
        const refreshSessions = () => ctx.sessions.refresh()
        const BoundBalancePill = props => h(BalancePill, {
          ...props,
          readBalance,
          getLocaleId,
          refreshSessions,
        })

        ctx.slots.inject(SLOT, () => ctx.slots.register({
          name: SLOT,
          id: SLOT_ID,
          order: SLOT_ORDER,
          locale: NS,
        }, BoundBalancePill))
      },
    }
  },
})
