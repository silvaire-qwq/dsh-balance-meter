# 余额与对话花费 · Balance meter

一个 DeepSeek Harness（DSH）插件：在输入框底栏的 **Token 用量** 后面增加一个带单色钱包图标的 **剩余余额** 选项；展开后显示**今天跨会话共花费**、本次对话总费用、当前轮次（turn）花费与当前步骤（step）花费，余额会实时自动刷新。

DSH 插件规范见 [docs/DSH-PLUGIN-SPEC.md](docs/DSH-PLUGIN-SPEC.md)。

## 功能

- 读取当前 DeepSeek 账号的充值余额与赠送余额，合计为「剩余余额」，按账户钱包的币种显示（优先人民币，其次美元）。
- 底栏选项显示当前余额，格式如 `剩余余额 ¥12.34`。
- 主图标使用用户提供的单色钱包 SVG，颜色跟随 `currentColor`，因此自动适配浅色/深色主题；刷新按钮使用 DSH 内置图标库的 `refresh-outline`（`#dsw-icon-refresh-outline-regular`），不引入外部图标包。
- 展开弹层参考 DSH 内置「Token 用量」弹层：亮色标题行、分隔线、双列明细。
- 明细**只有四行**，顺序为：`今天共花费`（当天所有已收录会话的估算模型费用合计）、`本次对话共消耗`（整段会话累计）、`当前轮次花费`（当前/最近一个 turn 内全部已结算步骤的累计）、`当前步骤花费`（当前/最近一个 step 内各次模型尝试的累计）。不显示平均值；也不再显示缓存命中率、输入/输出 token 明细、充值/赠送余额分解或底部牌价说明文字。
- 余额实时更新：
  - 打开弹层后每 3 秒自动读取一次余额（页面不可见时暂停）。
  - 投影中的累计 token 或步数变化后，约 0.9 秒自动刷新一次。
  - 会话从运行变为空闲时自动刷新。
  - 弹层右上角的刷新按钮可手动立即刷新，手动刷新时图标旋转。
- 可访问性：弹层带 `role="dialog"`，打开后焦点进入弹层；按 Escape 关闭并把焦点归还底栏入口；点击弹层外部也会关闭；右上角刷新按钮的可点击区域为 24×24 CSS px。
- 支持简体中文、English、日本語、Español、Français、Deutsch、Русский、Português 界面与插件信息。
- 删除或停用插件后，底栏入口、弹层、样式和会话投影全部随之移除。

## 安装

这是一个本地 DSH bundle `@local/dsh-balance-meter`，无需构建步骤，也没有 npm 依赖。

在 DSH 的 **插件 / Plugins** 页面选择 **添加插件 / Add plugin**，指向本目录即可；也可以使用 `plugin_manager` 的 `install_bundle`，`target` 传本目录的绝对路径。

## 使用

1. 打开一个会话，在输入框下方看到 `剩余余额 ¥…`。
2. 点击它打开弹层。余额优先读取 DeepSeek Harness 中已登录的 DeepSeek 账号；未登录时，Host 会用 profile 中配置的 `DEEPSEEK_API_KEY` 查询官方余额接口作为兜底，密钥不会发送到浏览器。两者都不可用时余额显示 `—`，但本次对话的模型费用仍会按 token 估算。
3. 弹层打开期间余额会自动刷新；也可以点击标题右侧的刷新图标立即刷新。
4. 在 设置 → 通用 → 外观 切换主题或语言后，插件跟随当前主题 token 与语言。

> DSH 的账号登录回调只接受 `http://localhost:<端口>` 这类回环地址。若通过局域网 IP 或远程地址打开 Web UI，账号登录会失败；此时余额插件的 API Key 兜底可直接工作。要使用账号余额，请在浏览器端通过 SSH 端口转发等方式以 `http://localhost:<端口>` 打开同一 Web 服务后再登录。

## 费用估算规则

插件读取 DSH 会话日志里每个已结算模型尝试的 token 用量（未缓存输入、缓存命中输入、缓存写入、输出），并按照模型牌价估算：

| 模型 | 时段 | 缓存命中输入 / 百万 tok | 缓存未命中输入 / 百万 tok | 输出 / 百万 tok |
|---|---|---:|---:|---:|
| deepseek-flash | 空闲 | ¥0.02 | ¥1.00 | ¥4.00 |
| deepseek-flash | 高峰 | ¥0.04 | ¥2.00 | ¥8.00 |
| deepseek-v4-pro | 空闲 | ¥0.15 | ¥4.50 | ¥13.50 |
| deepseek-v4-pro | 高峰 | ¥0.30 | ¥9.00 | ¥27.00 |

美元牌价同时内置：Flash 为 `$0.003 / $0.15 / $0.6`（空闲）与 `$0.006 / $0.3 / $1.2`（高峰）；V4 Pro 为 `$0.022 / $0.66 / $1.98`（空闲）与 `$0.044 / $1.32 / $3.96`（高峰）。

- 牌价核对日期：**2026-12-27**，来源为 [DeepSeek API 文档：模型 & 价格](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/) 与 [English pricing page](https://api-docs.deepseek.com/quick_start/pricing/)。
- 高峰时段按北京时间（UTC+8）周一至周五 09:00–12:00、14:00–18:00 计；周末与法定节假日全天按空闲价。插件内置了 2026、2027 年国务院公布的法定节假日日期。
- `deepseek-v4-flash*`、`deepseek-v4.1-flash*` 旧名/版本名按 Flash 牌价；`deepseek-v4-pro-*` 按 V4 Pro 牌价。
- 每个模型尝试按日志结算时间判断峰谷；归并、替换与重试的规则与 DSH 内置 `tokenUsage` 投影一致。
- 拿不到牌价的模型不会被静默当成零费用：费用前显示 `≥` 或 `—`；界面上不再单列未计价 token 行，详情见本文件。
- 缓存写入 token 目前按缓存未命中输入价计；DeepSeek API 当前不单独上报此桶。

## 重要限制

- **这是估算，不是 DeepSeek 平台账单。** 实际扣费以 Platform 账单为准；赠送余额与充值余额的抵扣顺序不会反映到估算中。界面按要求不再显示牌价说明文字，但估算性质不变。
- API Key 兜底读取的是 `https://api.deepseek.com/user/balance` 的充值余额与赠送余额，和账号登录读取的钱包来自同一个官方接口族；它不包含账号专属的额外通知内容。通过代理或第三方网关配置的 API Key 也可能不支持该余额接口，此时仍会回退为未登录状态。
- 只估算 DSH 会话日志中的模型 token 费用，不包含：辅助任务（如会话标题生成/翻译）、未出现在会话列表中的子会话（subagent）、按次计费的联网搜索/抓取工具、文件解析/OCR、语音等额外费用。DSH 日志中尚未结算的尝试也可能尚未计入。
- `今天共花费` 是「今天」在 DSH 主机本地日历日（与当前桌面时区一致）内的会话投影合计：Client 从 DSH 会话列表的投影摘要汇总各会话的当日费用，并用当前打开会话的实时投影校正。已删除/未收录的会话不在列表中；fork 继承的历史前缀不会重复计入当天合计，但仍属于子会话自身的总费用。跨午夜时按每条模型结算时间归入当天。只统计有内置牌价的模型，未知模型会以 `≥` 或 `—` 表示。
- 只内置 `deepseek-flash` 与 `deepseek-v4-pro` 两个当前官方模型；其他供应商或模型会显示为 `≥` 或 `—`。官方价格变更后需要更新 `pricing.mjs` 中的价目表和核对日期。
- 未登记的年份没有节假日表，只按周末规则判断，可能把节假日高峰算成高峰价。
- 余额优先来自 DSH 账号服务的 `account.getBalance`；未登录、超时或失败时，Host 会读取 profile 中的 `DEEPSEEK_API_KEY` 并请求官方 `https://api.deepseek.com/user/balance`。密钥只保留在 Host 侧，不会发送到浏览器或其它第三方；该兜底路由要求已认证的 owner 连接，并限制为 10 秒缓存。自动轮询只在组件挂载及弹层打开期间进行，卸载或关闭弹层后停止。
- 两个余额来源都失败时不会伪造零余额；会显示不可用提示，下一次自动或手动刷新会重试。
- 界面主图标沿用用户提供的单色钱包路径（DSH 内置图标库没有 `$` 或金币字形）；`icon.svg` 是供插件管理器列表使用的 36×36 版本。刷新使用内置图标 sprite。
- 插件以当前运行的 DSH 版本 `0.4.0-rc.1` 为开发和验证基线，`engines.dsh` 声明为 `^0.4.0-rc.1`。

## 文件结构

| 文件 | 作用 |
|---|---|
| `package.json` | bundle 与客户端清单、本地化导出 |
| `cordis.patch.yml` | 插入 `balance-meter` 行 |
| `index.js` | Host 半：注册会话投影，并提供未登录时的 API Key 余额兜底路由 |
| `projection.mjs` | 纯函数折叠每个会话的 token、估算费用、当前 turn/step 费用与按本地日期分桶的 `dailyCosts`，生成客户端可见并进入会话摘要的投影 `balanceMeter` |
| `pricing.mjs` | 模型牌价、峰谷时段与节假日判断 |
| `client.js` | 底栏入口、弹层、余额读取与实时刷新、本地化金额格式化、用户提供的单色钱包 SVG、内置刷新图标引用、8 种语言词典 |
| `locale/*.json` | 插件管理器显示用的多语言标题与说明 |
| `icon.svg` | 插件管理器列表使用的 36×36 钱包图标 |

## 数据流

1. Host 的 `projection.mjs` 随会话日志增量折叠出 `balanceMeter` 投影，包含整段会话的 token 与估算费用、按本地日期分桶的 `dailyCosts`、当前 turn/step 各自的估算费用与未计价 token、轮数/步数、出现的模型。`turn/start` 重置当前 turn 费用与 step 位置；`step/start` 重置当前 step 费用但保留当前 turn 累计；同一 step 内的流式样本、重试与已结算尝试都按增量替换规则计入，不会重复累计。fork 继承的日志前缀仍计入该会话自身总费用，但不进入 `dailyCosts`，避免跨会话重复统计。投影状态版本为 `3`，并声明 `summary: true` 以进入 DSH 会话摘要。
2. Client 通过 `useProjection('balanceMeter')` 订阅当前会话；同时通过标准 `useSessions` Hook 读取各会话摘要里的 `balanceMeter`，汇总今天（浏览器本地日期）所有会话的 `dailyCosts[today]`，当前会话优先使用实时投影值。组件挂载和打开弹层时会调用 `ctx.sessions.refresh()` 取回其他会话的最新摘要。投影中的累计 token 或步数变化后约 0.9 秒自动刷新余额；会话从运行变为空闲时也刷新；弹层打开期间每 3 秒轮询一次。
3. 余额优先来自 `ctx.remote.account.getBalance({ version, locale, timezoneOffsetSeconds })`，即 DSH 现有 DeepSeek 账号服务公开的 Remote 方法；账号未登录时，Client 再请求 Host 的 `/balance-meter/api/balance`，由 Host 使用 `DEEPSEEK_API_KEY` 查询官方接口并返回钱包结构。浏览器内始终接触不到 API Key。
4. 新入口注册到 `conversation.composer.dock`，`id` 为 `balance`、`order` 为 `2`，因此排在内置 `activity`（0）与 `usage`（1）之后；弹层通过 portal 挂到 `document.body`，用 CSS anchor positioning 贴在上方。

## 许可

本仓库代码采用 MIT 许可证，详见 [LICENSE](LICENSE)。
