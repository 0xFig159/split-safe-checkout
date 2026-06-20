# SplitSafe Checkout

## Track

DeFi & Payments

## 一句话

多人拼单/团队采购的一次性结账 PTB：每个人只签自己的份额，凑齐后商户一次收款；未凑齐自动退款。

## 为什么更容易拿奖金

- 赛道命题命中明确：不是泛工具，而是用 Sui/Walrus/DeepBook 的核心原语完成闭环。
- MVP 小：评委可以在 3-5 分钟内看完端到端流程。
- 差异化清楚：避开 0xFig159 的支付/工资/金库项目：只做 checkout 协调。竞品 SplitRail 是工资单，NoFlake 是 RSVP 押金，本项目是商户收款场景。

## 获奖理由

- **现实场景强**：拼单、团队采购、活动报名都需要“多人凑齐才成交，否则退款”。
- **PTB 展示强**：多人份额、超时退款、商户一次 claim，都能体现 Sui 可编程交易和对象所有权。
- **比工资/订阅更窄**：范围小，容易做成高完成度 demo。
- **用户体验好讲**：评委不需要懂复杂 DeFi，也能理解“凑齐付款”。
- **获奖风险**：多人签名异步流程容易拖 demo；建议 MVP 用 2-3 个预置测试钱包或 demo mode。

## MVP 范围

1) 发起 split checkout；2) 生成每个参与者份额；3) Sui 对象记录 paid/unpaid；4) 达标后 merchant claim；5) 超时 refund。

## 不做

- 不做完整商业后台。
- 不做多链。
- 不做复杂权限/策略市场，除非 demo 已跑通。

## Demo 脚本

1. 打开项目首页，看 1 屏说明和当前 testnet 状态。
2. 连接钱包或进入 demo mode。
3. 完成一笔核心链上动作。
4. 展示对象/交易 digest/可验证数据位置。
5. 用 30 秒解释为什么 Sui/Walrus/DeepBook 让这个方案成立。

## 最小提交材料

- Logo：1:1 PNG/SVG。
- GitHub：公开仓库，README 有 quick start。
- Demo Video：≤ 5 分钟，YouTube 优先。
- Website：Cloudflare/Vercel 可访问。
- Deployment：Testnet package/object id 或 Walrus blob id。
- DeepSurge：项目页、赛道、截图、链接齐全。
