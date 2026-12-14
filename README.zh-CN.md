# pretoken-radar

[![CI](https://github.com/wyy157/pretoken-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/wyy157/pretoken-radar/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](https://nodejs.org)

一个透明、可复现的研究工具：从 [DefiLlama 公开 API](https://api.llama.fi/protocols)
拉取协议数据，筛出**尚未发币（pre-token）的 DeFi 协议**并排名。

零依赖。Node.js ≥ 22 可直接运行 TypeScript 源码，无需构建、无需安装任何包。

> **仅供研究，不是投资建议。** 排名只是对公开数据的启发式计算；上榜协议可能
> 永远不发币，TVL 可能被刷或已过期，假的代币领取（claim）网站是常见的盗币
> 手段。每份报告都附带逐协议的核实清单，请务必使用。

[English](README.md)

## 功能

- **实时或离线**：拉取 DefiLlama 最新协议列表，或用保存的 JSON 快照离线复现。
- **模型透明**：一个有文档的公式，不硬编码任何协议名，每个数字都可追溯到
  原始数据（见 [docs/model.md](docs/model.md)）。
- **筛选**：`--min-tvl`、`--category`、`--chain`、`--top`。
- **三种报告格式**：Markdown（带研究核实清单）、JSON、CSV。
- **静态仪表盘**：`--out` 生成自包含的 HTML/CSS/JS 看板，可排序、搜索、
  按类别/链筛选，含评分拆解与逐协议核实清单，离线可看。
- **有测试**：`node:test` 覆盖评分、筛选、格式化与 CLI，CI 每次推送都跑。

## 快速开始

```sh
git clone https://github.com/wyy157/pretoken-radar.git
cd pretoken-radar

# 实时数据排名前 20
node bin/pretoken-radar.ts --top 20

# 用仓库自带的样本快照离线运行
node bin/pretoken-radar.ts --input examples/sample-snapshot.json --format json

# 筛选 + 生成静态仪表盘到 ./out
node bin/pretoken-radar.ts --category Lending --chain Ethereum --out out
```

也可以用 npm 脚本：`npm start -- --top 20`、`npm run report`、`npm test`。

## 原理

1. **拉取** — `GET https://api.llama.fi/protocols`（或 `--input <快照>`）。
2. **筛选** — 保留无代币符号（`"-"` 或空）、无 CoinGecko id、无市值的协议；
   中心化交易所类别排除。
3. **评分** — 三个归一化分量的加权和：

   ```
   score = 0.65 * tvlNorm + 0.15 * growthNorm + 0.20 * ageNorm

   tvlNorm    = log10(TVL) 从 [$1M, $1B] 映射到 [0, 1]，截断
   growthNorm = 7 日 TVL 涨幅截断到 [-30%, +60%] 后映射到 [0, 1]
   ageNorm    = 上市年限（上限 4 年）除以 4
   ```

4. **排名** — `impliedValue = TVL * 0.3 * 10^score`（0.3x–3x 倍数），
   降序排列，平局规则确定性。

完整推导、算例与局限见 [docs/model.md](docs/model.md)。

## 数据来源

全部数据来自 [DefiLlama](https://defillama.com) 公开 API
（`https://api.llama.fi/protocols`）：名称、符号、TVL、7 日涨幅、链、类别、
上市日期、审计数量、是否开源、官方链接。本项目不添加自有数据，也不对其
未来计划作任何断言。GitHub Actions 每日定时用同一数据源刷新报告。

## 安全提醒

- 官方链接要用第二个独立来源交叉核实；数据里的 URL 可信度取决于上游收录。
- 永远不要点搜索广告、私信、评论区里的代币领取链接；真正的上线公告会先
  出现在官网。
- 看审计要看范围和问题是否修复，「审计过」本身说明不了什么。
- 本工具只排研究候选，不预测空投、发币或价格，不构成投资建议。

## 参与贡献

欢迎 issue 与 PR，见 [CONTRIBUTING.md](CONTRIBUTING.md)。模型变更必须在同一
PR 中同步更新 [docs/model.md](docs/model.md) 与测试，保证排名可审计。

## 许可证

[MIT](LICENSE) © 2026 Yiyang Wang
