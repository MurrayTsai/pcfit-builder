/**
 * 从 data/sources/*.json 生成应用使用的 CPU / GPU 数据。
 *
 * 数据源（cpu_ladder_with_prices.json / gpu_ladder_with_prices.json）：
 * - 全部 990 / 371 条都有参考价（部分为低置信度二手估算价）
 * - codex_optimizer_eligible = true 的型号才进入自动装机优化器
 * - price_market = new_retail_reference 的型号可新机推荐；
 *   used_market_reference 的型号仅在用户接受二手时进入推荐；
 *   used_estimated 为估算价，只上天梯、不进自动推荐
 * - model_group = true 的组合型号保留排名，不参与自动推荐
 *
 * 人工修正（data/overrides/）优先于数据源：核实价格与新品补充价在此注入。
 */
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  CpuComponent,
  GpuComponent,
  PcBuild,
  PcBuildPart,
  PriceMarket,
  RankMeta,
} from "../types";
import { CPU_SPECS } from "../data/specs/cpu-specs";
import { GPU_SPECS } from "../data/specs/gpu-specs";
import { GPU_PRICE_OVERRIDES } from "../data/overrides/gpu-prices";
import { NEW_RETAIL_SUPPLEMENT } from "../data/overrides/new-retail-supplement";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");

interface SourceItem {
  global_rank: number;
  brand: string;
  family: string;
  model: string;
  reference_price_cny: number | null;
  price_market: PriceMarket | "unavailable";
  is_price_estimated: boolean;
  model_group: boolean;
  codex_optimizer_eligible: boolean;
}

interface SourceFile {
  metadata: { item_count?: number; coverage?: { total?: number } };
  items: SourceItem[];
}

function readSource(name: string): SourceFile {
  const raw = readFileSync(resolve(projectRoot, "data", "sources", name), "utf-8");
  return JSON.parse(raw) as SourceFile;
}

function scoreFromRank(rank: number, maxRank: number): number {
  const normalized = 101 - ((rank - 1) * 100) / Math.max(1, maxRank - 1);
  return Math.max(1, Math.min(100, Math.round(normalized)));
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function applyOverrides(item: SourceItem): void {
  const override = GPU_PRICE_OVERRIDES[item.model];
  if (override) {
    item.reference_price_cny = override.price;
  }
  const supplement = NEW_RETAIL_SUPPLEMENT[item.model];
  if (supplement) {
    item.reference_price_cny = supplement.price;
    item.price_market = "new_retail_reference";
    item.is_price_estimated = false;
    item.codex_optimizer_eligible = true;
  }
}

interface BuildResult<T> {
  eligible: T[];
  buildable: T[];
}

function buildCpus(): { result: BuildResult<CpuComponent>; rows: LadderRow[] } {
  const source = readSource("cpu_ladder_with_prices.json");
  const maxRank = source.metadata.item_count ?? source.metadata.coverage?.total ?? 990;
  const eligible: CpuComponent[] = [];
  const rows: LadderRow[] = [];

  for (const item of source.items) {
    applyOverrides(item);
    const spec = CPU_SPECS[item.model];
    const specsKnown = Boolean(spec);
    const score = scoreFromRank(item.global_rank, maxRank);
    const rankMeta: RankMeta = {
      globalRank: item.global_rank,
      family: item.family,
      priceMarket:
        item.price_market === "unavailable" ? "unavailable" : item.price_market,
      newBuildEligible:
        item.codex_optimizer_eligible &&
        item.price_market === "new_retail_reference",
      usedBuildEligible:
        item.codex_optimizer_eligible &&
        item.price_market === "used_market_reference",
      optimizerEligible: item.codex_optimizer_eligible,
      priceEstimated: item.is_price_estimated,
      modelGroup: item.model_group,
      specsKnown,
    };
    rows.push({
      id: `cpu_rank_${item.global_rank}`,
      rank: item.global_rank,
      brand: item.brand,
      family: item.family,
      model: item.model,
      price: item.reference_price_cny,
      priceMarket: rankMeta.priceMarket,
      estimated: rankMeta.priceEstimated,
      newEligible: rankMeta.newBuildEligible,
      usedEligible: rankMeta.usedBuildEligible,
      group: rankMeta.modelGroup,
      score,
      spec: specsKnown
        ? `${spec.cores}核${spec.threads}线程`
        : "规格未收录",
    });
    if (!item.codex_optimizer_eligible) continue;
    eligible.push({
      id: `cpu_rank_${item.global_rank}`,
      category: "cpu",
      brand: item.brand,
      model: item.model,
      price: item.reference_price_cny ?? 0,
      performanceScore: score,
      powerConsumption: spec?.tdp ?? 0,
      friendlyNote: `天梯第 ${item.global_rank} 名 · ${item.family} ${item.model}`,
      socket: spec?.socket ?? "AM5",
      cores: spec?.cores ?? 0,
      threads: spec?.threads ?? 0,
      gamingScore: score,
      productivityScore: score,
      tdp: spec?.tdp ?? 0,
      rankMeta,
    });
  }

  const buildable = eligible.filter(
    (c) => c.rankMeta.specsKnown && !c.rankMeta.modelGroup,
  );
  return { result: { eligible, buildable }, rows };
}

function buildGpus(): { result: BuildResult<GpuComponent>; rows: LadderRow[] } {
  const source = readSource("gpu_ladder_with_prices.json");
  const maxRank = source.metadata.item_count ?? source.metadata.coverage?.total ?? 371;
  const eligible: GpuComponent[] = [];
  const rows: LadderRow[] = [];

  for (const item of source.items) {
    applyOverrides(item);
    const spec = GPU_SPECS[item.model];
    const specsKnown = Boolean(spec);
    const score = scoreFromRank(item.global_rank, maxRank);
    const vram = spec?.vram ?? 0;
    const aiScore = clamp(score * 0.75 + Math.min(vram, 32) * (25 / 32), 1, 100);
    const rankMeta: RankMeta = {
      globalRank: item.global_rank,
      family: item.family,
      priceMarket:
        item.price_market === "unavailable" ? "unavailable" : item.price_market,
      newBuildEligible:
        item.codex_optimizer_eligible &&
        item.price_market === "new_retail_reference",
      usedBuildEligible:
        item.codex_optimizer_eligible &&
        item.price_market === "used_market_reference",
      optimizerEligible: item.codex_optimizer_eligible,
      priceEstimated: item.is_price_estimated,
      modelGroup: item.model_group,
      specsKnown,
    };
    rows.push({
      id: `gpu_rank_${item.global_rank}`,
      rank: item.global_rank,
      brand: item.brand,
      family: item.family,
      model: item.model,
      price: item.reference_price_cny,
      priceMarket: rankMeta.priceMarket,
      estimated: rankMeta.priceEstimated,
      newEligible: rankMeta.newBuildEligible,
      usedEligible: rankMeta.usedBuildEligible,
      group: rankMeta.modelGroup,
      score,
      spec: specsKnown ? `${vram}GB 显存` : "规格未收录",
    });
    if (!item.codex_optimizer_eligible) continue;
    eligible.push({
      id: `gpu_rank_${item.global_rank}`,
      category: "gpu",
      brand: item.brand,
      model: item.model,
      price: item.reference_price_cny ?? 0,
      performanceScore: score,
      powerConsumption: spec?.power ?? 0,
      friendlyNote: `天梯第 ${item.global_rank} 名 · ${item.family} ${item.model}`,
      vram,
      gamingScore: score,
      aiScore,
      power: spec?.power ?? 0,
      rankMeta,
    });
  }

  const buildable = eligible.filter(
    (c) => c.rankMeta.specsKnown && !c.rankMeta.modelGroup,
  );
  return { result: { eligible, buildable }, rows };
}

interface PcBuildSource {
  target_budget_cny: number;
  estimated_total_cny: number;
  budget_remaining_cny: number;
  profile: string;
  market_policy: string;
  used_components_present: boolean;
  cpu: Record<string, unknown>;
  gpu: Record<string, unknown>;
  motherboard: Record<string, unknown>;
  memory: Record<string, unknown>;
  storage: Record<string, unknown>;
  power_supply: Record<string, unknown>;
  case: Record<string, unknown>;
  cpu_cooler: Record<string, unknown>;
  case_fans: Record<string, unknown>;
}

function mapPart(source: Record<string, unknown>): PcBuildPart {
  return {
    model: (source.model as string | undefined) ?? null,
    spec: (source.spec as string | undefined) ?? null,
    referencePriceCny: (source.reference_price_cny as number) ?? 0,
    market: (source.market as string | undefined) ?? null,
    platform: (source.platform as string | undefined) ?? null,
  };
}

function buildPcBuilds(): PcBuild[] {
  const raw = readFileSync(
    resolve(
      projectRoot,
      "data",
      "sources",
      "pc_builds_500_to_20000_step_100.json",
    ),
    "utf-8",
  );
  const source = JSON.parse(raw) as { builds: PcBuildSource[] };
  return source.builds.map((b) => ({
    targetBudgetCny: b.target_budget_cny,
    estimatedTotalCny: b.estimated_total_cny,
    budgetRemainingCny: b.budget_remaining_cny,
    profile: b.profile,
    marketPolicy: b.market_policy,
    usedComponentsPresent: b.used_components_present,
    cpu: mapPart(b.cpu),
    gpu: mapPart(b.gpu),
    motherboard: mapPart(b.motherboard),
    memory: mapPart(b.memory),
    storage: mapPart(b.storage),
    powerSupply: mapPart(b.power_supply),
    case: mapPart(b.case),
    cpuCooler: mapPart(b.cpu_cooler),
    caseFans: mapPart(b.case_fans),
  }));
}

export interface LadderRow {
  id: string;
  rank: number;
  brand: string;
  family: string;
  model: string;
  price: number | null;
  priceMarket: PriceMarket;
  estimated: boolean;
  newEligible: boolean;
  usedEligible: boolean;
  group: boolean;
  score: number;
  spec: string;
}

function serialize<T>(typeName: string, prefix: string, list: T[]): string {
  return `// 本文件由 scripts/build-catalog.ts 自动生成，请勿手工修改。
// 数据源：data/sources/cpu_ladder_with_prices.json / gpu_ladder_with_prices.json
import type { ${typeName} } from "@/types";

export const ${prefix}: ${typeName}[] = ${JSON.stringify(list)};
`;
}

function stats(label: string, eligible: number, buildable: number): void {
  console.log(
    `${label}: 优化器候选 ${eligible} | 可装机（有规格）${buildable}`,
  );
}

function main(): void {
  const cpus = buildCpus();
  const gpus = buildGpus();
  const builds = buildPcBuilds();
  const outDir = resolve(projectRoot, "data", "generated");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    resolve(outDir, "cpus.ts"),
    serialize("CpuComponent", "CPUS", cpus.result.eligible) +
      `\n/** 规格已知且非组合型号（自动装机候选池，新/二手资格由推荐引擎再过滤） */\nexport const BUILDABLE_CPUS: CpuComponent[] = ${JSON.stringify(
        cpus.result.buildable,
      )};\n`,
    "utf-8",
  );
  writeFileSync(
    resolve(outDir, "gpus.ts"),
    serialize("GpuComponent", "GPUS", gpus.result.eligible) +
      `\n/** 规格已知且非组合型号（自动装机候选池，新/二手资格由推荐引擎再过滤） */\nexport const BUILDABLE_GPUS: GpuComponent[] = ${JSON.stringify(
        gpus.result.buildable,
      )};\n`,
    "utf-8",
  );
  writeFileSync(
    resolve(outDir, "ladder.ts"),
    `// 本文件由 scripts/build-catalog.ts 自动生成，请勿手工修改。
import type { PriceMarket } from "@/types";

export interface LadderRow {
  id: string;
  rank: number;
  brand: string;
  family: string;
  model: string;
  price: number | null;
  priceMarket: PriceMarket;
  estimated: boolean;
  newEligible: boolean;
  usedEligible: boolean;
  group: boolean;
  score: number;
  spec: string;
}

export const CPU_LADDER_ROWS: LadderRow[] = ${JSON.stringify(cpus.rows)};

export const GPU_LADDER_ROWS: LadderRow[] = ${JSON.stringify(gpus.rows)};
`,
    "utf-8",
  );
  const budgetMap = Object.fromEntries(
    builds.map((b) => [b.targetBudgetCny, b]),
  );
  writeFileSync(
    resolve(outDir, "builds.ts"),
    `// 本文件由 scripts/build-catalog.ts 自动生成，请勿手工修改。
// 数据源：data/sources/pc_builds_500_to_20000_step_100.json
import type { PcBuild } from "@/types";

export const PC_BUILDS: PcBuild[] = ${JSON.stringify(builds)};

export const PC_BUILD_BY_BUDGET: Record<number, PcBuild> = ${JSON.stringify(
      budgetMap,
    )};
`,
    "utf-8",
  );
  console.log(`天梯行：CPU ${cpus.rows.length} + GPU ${gpus.rows.length} = ${cpus.rows.length + gpus.rows.length}`);
  console.log(`预配置方案：${builds.length} 套（¥${builds[0].targetBudgetCny} ~ ¥${builds[builds.length - 1].targetBudgetCny}）`);
  stats("CPU", cpus.result.eligible.length, cpus.result.buildable.length);
  stats("GPU", gpus.result.eligible.length, gpus.result.buildable.length);
}

main();
