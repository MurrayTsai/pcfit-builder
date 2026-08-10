# PCFit装机助手（V1 MVP）

面向电脑小白的 PC 配置推荐 Web 产品：用户只需回答「预算、用户类型、使用场景」三个问题，系统自动生成一套兼容、不超预算、附小白解释的完整电脑配置。

## 运行

```bash
npm install
npm run dev
```

打开 http://localhost:3000 即可体验完整流程。

## 检查命令

```bash
npm run lint      # ESLint
npx tsc --noEmit  # TypeScript 类型检查
npm run build     # 生产构建
npx tsx scripts/smoke.ts  # 推荐引擎冒烟测试（多种预算/场景）
```

## 代码结构

```
app/                    # Next.js 页面
  page.tsx              # 首页（装机向导）
  ladder/page.tsx       # 天梯榜页面
  builds/page.tsx       # 配置方案库页面
components/             # 页面 UI 组件
  BuildLibrary.tsx      # 配置方案库（预算选择、方案详情、196 套总表）
types/index.ts          # 全部 TypeScript 类型
data/
  sources/              # 数据源（原样保存，勿手工改）
    cpu_ladder_with_prices.json  # CPU 天梯与价格（990 条，全量含估算价）
    gpu_ladder_with_prices.json  # GPU 天梯与价格（371 条，全量含估算价）
    pc_builds_500_to_20000_step_100.json  # 预配置方案库（196 套，500~20000 元）
  generated/            # 由 scripts/build-catalog.ts 自动生成（勿手工改）
    cpus.ts                # 优化器候选 CPU 目录 + 可装机候选池
    gpus.ts                # 优化器候选 GPU 目录 + 可装机候选池
    ladder.ts              # 天梯全量行（990 CPU + 371 GPU，含估算价标记）
    builds.ts              # 预配置方案库（196 套，含按预算索引）
  specs/                # 人工核对的装机规格（JSON 中不包含插槽/核心数/显存）
    cpu-specs.ts
    gpu-specs.ts
  overrides/            # 人工修正（生成时优先于数据源）
    gpu-prices.ts          # 核实过的价格修正（如 RX 9060XT(16G) = 2899）
    new-retail-supplement.ts  # 为只有二手价的主流型号补充新品参考价
  components/
    index.ts            # 硬件库聚合入口
    cpus.ts             # 再导出 generated 的 CPU 目录
    gpus.ts             # 再导出 generated 的 GPU 目录
    motherboards.ts     # 17 款主板（AM4 / AM5 / LGA1700 × DDR4 / DDR5）
    memory.ts           # 12 款内存（DDR4 / DDR5，16G ~ 64G）
    storage.ts          # 8 款 SSD（PCIe 3.0 / 4.0 / 5.0，512G ~ 4TB）
    psus.ts             # 10 款电源（450W ~ 1200W）
    coolers.ts          # 8 款散热器（风冷 / 水冷）
    cases.ts            # 8 款机箱（M-ATX / ATX）
  users.ts              # 用户类型与使用场景定义（含场景权重）
lib/
  compatibility.ts      # 兼容性检查（Socket / DDR / 电源功率 / 散热器接口）
  recommendation/
    engine.ts           # 规则推荐引擎（预算分配、平台选件、余量升级、理由生成）
scripts/
  build-catalog.ts      # 从 data/sources/*.json 生成应用目录（npm run data:build）
  smoke.ts              # 推荐引擎冒烟测试
  e2e.ts                # 浏览器端到端测试（需本地 dev server）
```

## 数据更新

```bash
npm run data:build   # 重新读取 data/sources/*.json 并生成 data/generated/*
```

数据规则：
- 全部 990 CPU + 371 GPU 都进入天梯展示（1361 条）。
- `codex_optimizer_eligible = true` 的型号（CPU 117 / GPU 95）才进入自动装机优化器；
  `price_market = new_retail_reference` 默认可新机推荐，`used_market_reference` 在用户接受二手后可用，
  `used_estimated` 为低置信度估算价，只上天梯、不进自动推荐。
- `model_group = true` 的组合型号只上天梯展示（带「组合」标记），不参与自动装机。
- `global_rank` 仅表示排序（越小越靠前），用于换算 0-100 性能分与天梯档位，不代表线性性能差距。
- 装机必需的插槽/核心数/显存/功耗来自 `data/specs/` 人工核对表；未收录规格的型号不会进入自动推荐（天梯仍展示）。
- `data/overrides/` 中的人工修正优先于数据源：核实过的价格（如淘宝实价）与新品补充价都从这里注入，生成时覆盖。

## 推荐引擎工作逻辑

1. **需求 → 系统类型**：由用户类型（+0.5 加权）+ 使用场景权重共同推导，得到四类之一：游戏 / 办公学习 / 视频创作 / AI 创作。
2. **预算分配**：每种系统类型有独立的配件预算权重配置（`BASE_ALLOCATION`），场景选择会小幅微调（例如选 4K 游戏提高显卡权重、选本地大模型提高显存预算）。
3. **平台选件**：CPU + 主板 + 内存作为一个整体，在「总预算 − 显卡预算 − 其余配件最低价」的预算内，选择综合评分最高的兼容组合（Socket 与 DDR 类型强制匹配）。
4. **其余配件**：显卡按场景档位（入门/中端/高端）选择；SSD、电源、散热器、机箱在各自预算内选择；电源按 CPU + 显卡实际功耗 + 30% 余量计算。
5. **余量消化**：若预算有剩余，按「内存 → 硬盘 → 显卡 → 其他」的优先级升级，全程保证总价不超预算。
6. **理由生成**：每个配件与整体配置都生成小白友好的中文解释，说明「为什么这样配」。

## V1 范围说明

- CPU / GPU 性能排序与价格来自 `data/sources/*.json`（天梯 V6.092 + 2026 年市场参考价）；其余配件仍为 Mock 数据。
- 主板/内存/硬盘/电源/散热/机箱可在 `data/components/` 下按品类增删型号。
- 推荐规则为本地规则引擎，未接入任何 AI API。
- 不含登录、购物车、自由改配等后续版本功能。
