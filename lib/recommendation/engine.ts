import type {
  BuildRequest,
  CaseComponent,
  Component,
  ComponentCategory,
  ComponentSelection,
  CoolerComponent,
  CpuComponent,
  GpuComponent,
  GpuTier,
  MotherboardComponent,
  PsuComponent,
  RamComponent,
  RecommendationError,
  RecommendationResult,
  RecommendationWarning,
  RankMeta,
  ScenarioId,
  SsdComponent,
  SystemType,
  UserType,
} from "@/types";
import { getComponentsByCategory } from "@/data/components";
import { BUILDABLE_CPUS, BUILDABLE_GPUS } from "@/data/components";
import { scenarioById, userTypeById } from "@/data/users";
import { checkCompatibility } from "@/lib/compatibility";

export interface Profile {
  systemType: SystemType;
  priority: ComponentCategory[];
  gpuTier: GpuTier;
  minRam: number;
  minSsd: number;
  allocation: Record<ComponentCategory, number>;
  summaryTemplate: string;
}

/** 按用户是否接受二手硬件过滤可装机候选（price_cny 已保证非空、组合型号已排除） */
function buildEligible<T extends { rankMeta: RankMeta }>(allowUsed: boolean) {
  return (c: T) =>
    allowUsed
      ? c.rankMeta.newBuildEligible || c.rankMeta.usedBuildEligible
      : c.rankMeta.newBuildEligible;
}

export const SYSTEM_LABELS: Record<SystemType, string> = {
  gaming: "游戏主机",
  productivity: "办公学习主机",
  video: "视频创作主机",
  ai: "AI 创作主机",
};

export const SLOT_LABELS: Record<ComponentCategory, string> = {
  cpu: "CPU 处理器",
  gpu: "显卡",
  motherboard: "主板",
  ram: "内存",
  ssd: "固态硬盘",
  psu: "电源",
  cooler: "CPU 散热器",
  case: "机箱",
};

export const SLOT_ICONS: Record<ComponentCategory, string> = {
  cpu: "🧠",
  gpu: "🎮",
  motherboard: "🔧",
  ram: "⚡",
  ssd: "💾",
  psu: "🔌",
  cooler: "❄️",
  case: "🖳",
};

const BASE_ALLOCATION: Record<SystemType, Record<ComponentCategory, number>> = {
  gaming: {
    cpu: 0.2,
    gpu: 0.4,
    motherboard: 0.1,
    ram: 0.1,
    ssd: 0.07,
    psu: 0.07,
    cooler: 0.04,
    case: 0.02,
  },
  productivity: {
    cpu: 0.3,
    gpu: 0.08,
    motherboard: 0.12,
    ram: 0.17,
    ssd: 0.12,
    psu: 0.07,
    cooler: 0.07,
    case: 0.07,
  },
  video: {
    cpu: 0.28,
    gpu: 0.22,
    motherboard: 0.1,
    ram: 0.14,
    ssd: 0.1,
    psu: 0.07,
    cooler: 0.05,
    case: 0.04,
  },
  ai: {
    cpu: 0.14,
    gpu: 0.46,
    motherboard: 0.07,
    ram: 0.14,
    ssd: 0.09,
    psu: 0.06,
    cooler: 0.02,
    case: 0.02,
  },
};

function buildProfile(request: BuildRequest, systemType: SystemType): Profile {
  const has = (id: ScenarioId) => request.scenarios.includes(id);
  const allocation = { ...BASE_ALLOCATION[systemType] };

  if (has("gaming_4k")) {
    allocation.gpu += 0.06;
    allocation.cpu -= 0.03;
  } else if (has("gaming_2k")) {
    allocation.gpu += 0.03;
  }
  if (has("local_llm")) {
    allocation.gpu += 0.06;
    allocation.ram += 0.02;
  }
  if (has("premiere")) {
    allocation.ssd += 0.02;
  }
  if (has("3d_modeling")) {
    allocation.ram += 0.02;
  }

  const priorityByType: Record<SystemType, ComponentCategory[]> = {
    gaming: ["cpu", "gpu", "motherboard", "ram", "ssd", "psu", "cooler", "case"],
    productivity: [
      "cpu",
      "ram",
      "ssd",
      "motherboard",
      "gpu",
      "psu",
      "cooler",
      "case",
    ],
    video: [
      "cpu",
      "ram",
      "ssd",
      "gpu",
      "motherboard",
      "psu",
      "cooler",
      "case",
    ],
    ai: ["gpu", "ram", "cpu", "ssd", "motherboard", "psu", "cooler", "case"],
  };

  let budgetTier: "low" | "mid" | "high" = "mid";
  if (request.budget < 4000) budgetTier = "low";
  else if (request.budget > 8000) budgetTier = "high";

  if (budgetTier === "low") {
    if (systemType === "gaming") {
      allocation.gpu = 0.31;
      allocation.cpu = 0.25;
      allocation.motherboard = 0.11;
      allocation.ram = 0.09;
      allocation.ssd = 0.07;
      allocation.psu = 0.07;
      allocation.cooler = 0.06;
      allocation.case = 0.04;
    } else {
      allocation.cpu += 0.04;
      allocation.gpu -= 0.02;
      allocation.case -= 0.01;
    }
  } else if (budgetTier === "high") {
    allocation.gpu += 0.03;
    allocation.cpu -= 0.02;
  }

  const priorities = priorityByType[systemType];
  const total = priorities.reduce((sum, p) => sum + allocation[p], 0);
  for (const p of priorities) {
    allocation[p] = allocation[p] / total;
  }

  const gpuTier: GpuTier =
    systemType === "ai"
      ? "high"
      : has("gaming_4k")
        ? "high"
        : has("gaming_2k") || has("aa_games")
          ? "mid"
          : "entry";

  const highDemandGaming =
    has("gaming_2k") || has("gaming_4k") || has("aa_games");
  const minRam =
    systemType === "video" || systemType === "ai" || highDemandGaming ? 32 : 16;
  const minSsd = systemType === "video" || systemType === "ai" ? 1024 : 512;

  const labels = request.scenarios
    .map((id) => scenarioById[id]?.label)
    .filter(Boolean);
  const scenarioText =
    labels.length > 0
      ? `你的主要需求是${labels.join("、")}`
      : `你的用户类型是「${userTypeById[request.userType]?.label ?? "自定义"}」`;

  const typeReason: Record<SystemType, string> = {
    gaming:
      "，所以这套配置把较多预算投给了显卡，保证游戏帧数和画面；CPU 选择够用但不过度，把钱花在刀刃上。",
    productivity:
      "，所以这套配置更看重 CPU、内存和固态硬盘，让开机、办公、多开软件都流畅，显卡够用即可。",
    video:
      "，所以 CPU、内存、显卡和硬盘都比较重要：CPU 负责剪辑渲染，内存保证时间线不卡，大容量固态让素材加载飞快。",
    ai:
      "，所以显卡显存和内存容量是重中之重：大显存才能运行更大的模型，大内存让多任务和推理更稳定。",
  };

  return {
    systemType,
    priority: priorities,
    gpuTier,
    minRam,
    minSsd,
    allocation,
    summaryTemplate: scenarioText + typeReason[systemType],
  };
}

export function deriveSystemType(request: BuildRequest): SystemType {
  const scores: Record<SystemType, number> = {
    gaming: 0,
    productivity: 0,
    video: 0,
    ai: 0,
  };
  for (const id of request.scenarios) {
    const info = scenarioById[id];
    if (!info) continue;
    for (const [system, weight] of Object.entries(info.systemWeights)) {
      scores[system as SystemType] += weight ?? 0;
    }
  }

  const userTypeBoost: Partial<Record<UserType, SystemType>> = {
    gamer: "gaming",
    video_editor: "video",
    ai_user: "ai",
    designer: "productivity",
    programmer: "productivity",
    family_user: "productivity",
    college_student: "gaming",
    office_worker: "productivity",
  };
  const boost = userTypeBoost[request.userType];
  if (boost) scores[boost] += 0.5;

  let best: SystemType = "productivity";
  let bestScore = -1;
  (Object.keys(scores) as SystemType[]).forEach((s) => {
    if (scores[s] > bestScore) {
      best = s;
      bestScore = scores[s];
    }
  });
  return best;
}

// ─── 选件辅助 ─────────────────────────────────────────────────────

function cpuScore(cpu: CpuComponent, systemType: SystemType): number {
  if (systemType === "gaming") return cpu.gamingScore;
  if (systemType === "ai") return cpu.productivityScore * 0.7 + cpu.gamingScore * 0.3;
  return cpu.productivityScore;
}

function gpuScore(gpu: GpuComponent, systemType: SystemType): number {
  if (systemType === "ai") return gpu.aiScore;
  if (systemType === "video") return gpu.gamingScore * 0.5 + gpu.aiScore * 0.5;
  return gpu.gamingScore;
}

function pickGpu(
  tier: GpuTier,
  maxPrice: number,
  systemType: SystemType,
  allowUsed: boolean,
): { component: GpuComponent | null; relaxed: boolean } {
  const pool = BUILDABLE_GPUS.filter(buildEligible<GpuComponent>(allowUsed));
  const affordable = pool.filter((g) => g.price <= maxPrice);
  const isAi = systemType === "ai";
  const metric = (g: GpuComponent) => (isAi ? g.aiScore : g.gamingScore);
  const tierThreshold: Record<GpuTier, number> = isAi
    ? { entry: 0, mid: 40, high: 60 }
    : { entry: 0, mid: 72, high: 88 };
  const minScore = tierThreshold[tier];
  const byNeed = [...affordable]
    .filter((g) => metric(g) >= minScore)
    .sort((a, b) => metric(b) - metric(a));
  if (byNeed[0]) return { component: byNeed[0], relaxed: false };
  const fallback = [...affordable].sort((a, b) => metric(b) - metric(a))[0];
  return { component: fallback ?? null, relaxed: true };
}

function pickSsd(
  minCapacity: number,
  maxPrice: number,
): { component: SsdComponent | null; relaxed: boolean } {
  const pool = getComponentsByCategory("ssd") as SsdComponent[];
  const good = pool
    .filter((s) => s.capacity >= minCapacity)
    .sort((a, b) => a.price - b.price)
    .find((s) => s.price <= maxPrice);
  if (good) return { component: good, relaxed: false };
  const affordable = pool
    .filter((s) => s.price <= maxPrice)
    .sort((a, b) => b.capacity - a.capacity);
  if (affordable[0]) return { component: affordable[0], relaxed: true };
  return {
    component: [...pool].sort((a, b) => a.price - b.price)[0] ?? null,
    relaxed: true,
  };
}

function pickPsu(
  minWatt: number,
  maxPrice?: number,
): { component: PsuComponent | null; relaxed: boolean } {
  const pool = getComponentsByCategory("psu") as PsuComponent[];
  const enough = pool
    .filter(
      (p) =>
        p.wattage >= minWatt &&
        (maxPrice === undefined || p.price <= maxPrice),
    )
    .sort((a, b) => a.price - b.price);
  if (enough[0]) return { component: enough[0], relaxed: false };
  if (maxPrice !== undefined) {
    const affordable = pool
      .filter((p) => p.price <= maxPrice)
      .sort((a, b) => b.wattage - a.wattage);
    if (affordable[0]) return { component: affordable[0], relaxed: true };
  }
  return {
    component: [...pool].sort((a, b) => b.wattage - a.wattage)[0] ?? null,
    relaxed: true,
  };
}

function pickCooler(
  socket: CpuComponent["socket"],
  maxPrice: number,
): CoolerComponent | null {
  const pool = getComponentsByCategory("cooler") as CoolerComponent[];
  const compatible = pool.filter((c) => c.supportedSockets.includes(socket));
  return (
    compatible
      .filter((c) => c.price <= maxPrice)
      .sort((a, b) => b.performanceScore - a.performanceScore)[0] ??
    [...compatible].sort((a, b) => a.price - b.price)[0] ??
    null
  );
}

function pickCase(maxPrice: number): CaseComponent | null {
  const pool = getComponentsByCategory("case") as CaseComponent[];
  return (
    pool
      .filter((c) => c.price <= maxPrice)
      .sort((a, b) => b.performanceScore - a.performanceScore)[0] ??
    [...pool].sort((a, b) => a.price - b.price)[0] ??
    null
  );
}

/** 在剩余预算内挑选更优的配件（保持 CPU/主板/内存/散热器兼容） */
function upgradeWithinBudget(
  current: Component,
  category: ComponentCategory,
  systemType: SystemType,
  remaining: number,
  selections: Map<ComponentCategory, Component>,
  allowUsed: boolean,
  categoryCap?: number,
): Component | null {
  const mb = selections.get("motherboard") as MotherboardComponent | undefined;
  const cpu = selections.get("cpu") as CpuComponent | undefined;
  const score = (c: Component) =>
    category === "cpu"
      ? cpuScore(c as CpuComponent, systemType)
      : category === "gpu"
        ? gpuScore(c as GpuComponent, systemType)
        : c.performanceScore;

  return (
    getComponentsByCategory(category)
      .filter((c) => {
        if (c.id === current.id || c.price > remaining + current.price) return false;
        if (categoryCap !== undefined && c.price > categoryCap) return false;
        if (category === "cpu" && mb) return (c as CpuComponent).socket === mb.socket;
        if (category === "ram" && mb) {
          const maxRam = systemType === "video" || systemType === "ai" ? 64 : 32;
          return (
            (c as RamComponent).ramType === mb.ramType &&
            (c as RamComponent).capacity <= maxRam
          );
        }
        if (category === "cooler" && cpu) {
          return (c as CoolerComponent).supportedSockets.includes(cpu.socket);
        }
        if (category === "gpu") {
          const g = c as GpuComponent;
          return (
            g.rankMeta.newBuildEligible ||
            (allowUsed && g.rankMeta.usedBuildEligible)
          );
        }
        return true;
      })
      .filter((c) => {
        switch (category) {
          case "ram":
            return (c as RamComponent).capacity > (current as RamComponent).capacity;
          case "ssd":
            return (c as SsdComponent).capacity > (current as SsdComponent).capacity;
          default:
            return score(c) > score(current);
        }
      })
      .sort((a, b) => score(b) - score(a))[0] ?? null
  );
}

function sumPrices(selections: Map<ComponentCategory, Component>): number {
  return Array.from(selections.values()).reduce((s, c) => s + c.price, 0);
}

function requiredPsuWatt(components: Component[]): number {
  const cpu = components.find((c) => c.category === "cpu") as
    | CpuComponent
    | undefined;
  const gpu = components.find((c) => c.category === "gpu") as
    | GpuComponent
    | undefined;
  const load =
    80 + (cpu?.powerConsumption ?? 0) + (gpu?.powerConsumption ?? 0);
  return Math.max(450, Math.ceil(load * 1.3));
}

function createReason(
  component: Component,
  profile: Profile,
  request: BuildRequest,
  allComponents: Component[],
  relaxed: boolean,
): string {
  const scenarioLabel =
    request.scenarios
      .map((id) => scenarioById[id]?.label)
      .filter(Boolean)
      .slice(0, 2)
      .join("、") || "你的主要需求";
  const relaxedNote = relaxed
    ? "考虑到预算，这是当前预算内最合适的选择，以后预算充足可以再升级。"
    : "";

  switch (component.category) {
    case "cpu":
      if (profile.systemType === "gaming") {
        return `游戏对 CPU 的要求比显卡低一些，${component.model} 已经能很好带动「${scenarioLabel}」，省下的钱留给显卡更划算。${relaxedNote}`;
      }
      if (profile.systemType === "ai") {
        return `${component.model} 的多核性能稳定可靠，负责调度模型推理和日常操作，不会成为瓶颈。${relaxedNote}`;
      }
      return `${component.model} 的运算能力足以流畅应对「${scenarioLabel}」，多任务切换和软件响应都很跟手。${relaxedNote}`;
    case "gpu":
      if (profile.systemType === "ai") {
        return `${component.model} 拥有 ${component.vram}GB 显存，AI 模型主要吃显存，显存越大能跑的模型越大、出图越快。${relaxedNote}`;
      }
      if (profile.systemType === "video") {
        return `${component.model} 能加速视频预览和渲染导出，让剪辑过程更流畅。${relaxedNote}`;
      }
      return `你的核心需求是「${scenarioLabel}」，显卡决定游戏画面和帧数，所以这套配置把最多的预算放在了这块 ${component.model} 上。${relaxedNote}`;
    case "motherboard":
      return `${component.model} 与 CPU、内存完全兼容，接口够用、供电稳定，是可靠的基础部件。`;
    case "ram":
      return `${component.capacity}GB ${component.ramType} 内存，满足「${scenarioLabel}」的同时，多开软件、后台挂东西都不卡。${
        profile.minRam >= 32 ? "这套需求对内存容量要求较高，32GB 起步更稳妥。" : ""
      }${relaxedNote}`;
    case "ssd":
      return `${component.capacity >= 1024 ? "1TB" : `${component.capacity}GB`} 固态硬盘，开机、进游戏、打开大文件都快人一步，${
        component.capacity >= 1024
          ? "容量也足够装下你的游戏和素材。"
          : "预算有限时优先保证速度，容量不够可后期加装。"
      }`;
    case "psu": {
      const load = requiredPsuWatt(allComponents);
      return `整机估算功耗约 ${load}W，这款 ${component.wattage}W 电源留出足够余量，稳定供电、避免重启或蓝屏。${relaxedNote}`;
    }
    case "cooler":
      return `${component.model} 能把 CPU 温度压得稳稳的，长时间游戏或渲染也不降频。`;
    case "case":
      return `${component.model} 空间足够容纳这套配置，散热风道合理，装机走线也方便。`;
  }
}

/** 构造满足 profile 最低要求的最便宜兼容配置 */
function cheapestCompatibleBuild(
  profile: Profile,
  allowUsed: boolean,
): { components: Component[]; cpu: CpuComponent } | null {
  const cpus = BUILDABLE_CPUS.filter(buildEligible<CpuComponent>(allowUsed));
  const gpus = BUILDABLE_GPUS.filter(buildEligible<GpuComponent>(allowUsed));
  const motherboards = getComponentsByCategory("motherboard") as MotherboardComponent[];
  const rams = getComponentsByCategory("ram") as RamComponent[];
  const ssds = getComponentsByCategory("ssd") as SsdComponent[];
  const psus = getComponentsByCategory("psu") as PsuComponent[];
  const coolers = getComponentsByCategory("cooler") as CoolerComponent[];
  const cases = getComponentsByCategory("case") as CaseComponent[];

  // 尝试每种 CPU 平台，取总价最便宜的一组
  let best: Component[] | null = null;
  let bestCpu: CpuComponent | null = null;

  for (const cpu of cpus) {
    const mbs = motherboards.filter((m) => m.socket === cpu.socket);
    if (mbs.length === 0) continue;
    for (const ramType of ["DDR4", "DDR5"] as const) {
      const mb = mbs
        .filter((m) => m.ramType === ramType)
        .sort((a, b) => a.price - b.price)[0];
      if (!mb) continue;
      const ram = rams
        .filter((r) => r.ramType === ramType && r.capacity >= profile.minRam)
        .sort((a, b) => a.price - b.price)[0];
      if (!ram) continue;
      const ssd = ssds
        .filter((s) => s.capacity >= profile.minSsd)
        .sort((a, b) => a.price - b.price)[0];
      if (!ssd) continue;
      const gpu = [...gpus].sort((a, b) => a.price - b.price)[0];
      const psu = [...psus].sort((a, b) => a.price - b.price)[0];
      const cooler = coolers
        .filter((c) => c.supportedSockets.includes(cpu.socket))
        .sort((a, b) => a.price - b.price)[0];
      if (!cooler) continue;
      const chassis = [...cases].sort((a, b) => a.price - b.price)[0];
      const combo = [cpu, gpu, mb, ram, ssd, psu, cooler, chassis];
      const total = combo.reduce((s, c) => s + c.price, 0);
      if (!best || total < best.reduce((s, c) => s + c.price, 0)) {
        best = combo;
        bestCpu = cpu;
      }
    }
  }

  if (!best || !bestCpu) return null;
  return { components: best, cpu: bestCpu };
}

export function generateRecommendation(
  request: BuildRequest,
): RecommendationResult | RecommendationError {
  const allowUsed = request.allowUsed === true;

  if (!request.budget || request.budget < 1000) {
    return {
      message: "预算需要至少 1000 元才能生成配置哦",
      minimumBudget: 1000,
    };
  }
  if (request.scenarios.length === 0) {
    return {
      message: "请至少选择一个使用场景",
      minimumBudget: 1000,
    };
  }

  const systemType = deriveSystemType(request);
  const profile = buildProfile(request, systemType);

  // 最低可行性检查
  const baseline = cheapestCompatibleBuild(profile, allowUsed);
  if (!baseline) {
    return {
      message: "暂时无法找到满足需求的配件组合，请尝试调整场景。",
      minimumBudget: 3000,
    };
  }
  const baselineTotal = baseline.components.reduce((s, c) => s + c.price, 0);
  const minTotal = baselineTotal;
  if (request.budget < minTotal) {
    const usedBaseline = cheapestCompatibleBuild(profile, true);
    const usedMin = usedBaseline
      ? usedBaseline.components.reduce((s, c) => s + c.price, 0)
      : minTotal;
    const usedHint =
      usedMin < minTotal && !allowUsed
        ? `接受二手硬件后最低约 ¥${usedMin}。`
        : "";
    return {
      message: allowUsed
        ? `这套需求至少要准备约 ¥${minTotal}，当前预算不够。建议提高预算，或减少高要求的场景。`
        : `这套需求全新配置至少要准备约 ¥${minTotal}，当前预算不够。建议提高预算，或减少高要求的场景。${usedHint}`,
      minimumBudget: minTotal,
    };
  }

  // 第一轮：从基础配置出发，把“超出基础件的预算”按优先级分配升级
  const selections = new Map<ComponentCategory, Component>(
    baseline.components.map((c) => [c.category, c]),
  );
  const relaxedSlots = new Set<ComponentCategory>();

  const shareOf = (cat: ComponentCategory) =>
    Math.max(1, Math.round(request.budget * profile.allocation[cat]));

  // 显卡预算 = 份额（至少覆盖最便宜显卡）
  const cheapestGpuPrice =
    BUILDABLE_GPUS.filter(buildEligible<GpuComponent>(allowUsed)).sort(
      (a, b) => a.price - b.price,
    )[0]?.price ?? 2399;
  const gpuBudget = Math.max(shareOf("gpu"), cheapestGpuPrice);
  // 平台预算 = 总预算 - 显卡预算 - 其余配件最低成本
  const minPrice = (cat: ComponentCategory) =>
    getComponentsByCategory(cat).sort((a, b) => a.price - b.price)[0]?.price ?? 0;
  const platformBudget = Math.max(
    1,
    request.budget -
      gpuBudget -
      minPrice("ssd") -
      minPrice("psu") -
      minPrice("cooler") -
      minPrice("case"),
  );
  const cpus = BUILDABLE_CPUS.filter(buildEligible<CpuComponent>(allowUsed));
  const motherboards = getComponentsByCategory("motherboard") as MotherboardComponent[];
  const rams = getComponentsByCategory("ram") as RamComponent[];
  let bestPlatform: {
    cpu: CpuComponent;
    mb: MotherboardComponent;
    ram: RamComponent;
    total: number;
    score: number;
  } | null = null;
  const cpuWeight = (cat: SystemType) =>
    cat === "gaming" ? 0.6 : cat === "ai" ? 0.35 : 0.75;
  for (const cpu of cpus) {
    const mbCandidates = motherboards.filter((m) => m.socket === cpu.socket);
    for (const ramType of ["DDR4", "DDR5"] as const) {
      const mb = mbCandidates
        .filter((m) => m.ramType === ramType)
        .sort((a, b) => a.price - b.price)[0];
      if (!mb) continue;
      const ramOptions = rams
        .filter((r) => r.ramType === ramType)
        .sort((a, b) => a.price - b.price);
      for (const ram of ramOptions) {
        const total = cpu.price + mb.price + ram.price;
        if (total > platformBudget) continue;
        const capacityBonus =
          (ram.capacity >= profile.minRam ? 25 : 0) -
          (ram.capacity > 32 ? 10 : 0);
        const score =
          cpuScore(cpu, systemType) * cpuWeight(systemType) +
          mb.performanceScore * 0.15 +
          ram.performanceScore * 0.1 +
          capacityBonus;
        if (!bestPlatform || score > bestPlatform.score) {
          bestPlatform = { cpu, mb, ram, total, score };
        }
      }
    }
  }
  if (!bestPlatform) {
    // 平台预算不足以升级，保留基础平台
    const cpu0 = selections.get("cpu") as CpuComponent;
    const mb0 = selections.get("motherboard") as MotherboardComponent;
    const ram0 = selections.get("ram") as RamComponent;
    bestPlatform = {
      cpu: cpu0,
      mb: mb0,
      ram: ram0,
      total: cpu0.price + mb0.price + ram0.price,
      score: cpuScore(cpu0, systemType) + mb0.performanceScore + ram0.performanceScore,
    };
  }
  selections.set("cpu", bestPlatform.cpu);
  selections.set("motherboard", bestPlatform.mb);
  selections.set("ram", bestPlatform.ram);
  if (bestPlatform.ram.capacity < profile.minRam) relaxedSlots.add("ram");

  // 其余部件按“剩余预算”顺序选件
  const remainingFor = (...cats: ComponentCategory[]) =>
    request.budget -
    cats.reduce((sum, cat) => sum + (selections.get(cat)?.price ?? 0), 0);

  const finalized: ComponentCategory[] = ["cpu", "motherboard", "ram"];

  // 显卡
  const gpuPick = pickGpu(
    profile.gpuTier,
    Math.min(
      gpuBudget,
      remainingFor(...finalized) -
        minPrice("ssd") -
        minPrice("psu") -
        minPrice("cooler") -
        minPrice("case"),
    ),
    systemType,
    allowUsed,
  );
  if (gpuPick.component) {
    selections.set("gpu", gpuPick.component);
    if (gpuPick.relaxed) relaxedSlots.add("gpu");
  }
  finalized.push("gpu");

  // 固态硬盘
  const ssdPick = pickSsd(
    profile.minSsd,
    Math.min(
      shareOf("ssd"),
      Math.max(
        0,
        remainingFor(...finalized) -
          minPrice("psu") -
          minPrice("cooler") -
          minPrice("case"),
      ),
    ),
  );
  if (ssdPick.component) {
    selections.set("ssd", ssdPick.component);
    if (ssdPick.relaxed) relaxedSlots.add("ssd");
  }
  finalized.push("ssd");

  // 电源
  const psuPick = pickPsu(
    requiredPsuWatt(Array.from(selections.values())),
    Math.max(
      0,
      remainingFor(...finalized) - minPrice("cooler") - minPrice("case"),
    ),
  );
  if (psuPick.component) {
    selections.set("psu", psuPick.component);
    if (psuPick.relaxed) relaxedSlots.add("psu");
  }
  finalized.push("psu");

  // 散热器
  const coolerPick = pickCooler(
    bestPlatform.cpu.socket,
    Math.min(
      shareOf("cooler"),
      Math.max(0, remainingFor(...finalized) - minPrice("case")),
    ),
  );
  if (coolerPick) selections.set("cooler", coolerPick);
  finalized.push("cooler");

  // 机箱
  const casePick = pickCase(
    Math.min(
      shareOf("case"),
      Math.max(0, remainingFor(...finalized)),
    ),
  );
  if (casePick) selections.set("case", casePick);

  // 电源保障：确保最终电源满足 CPU + 显卡功耗需求
  const ensurePsuFeasible = () => {
    let guard = 0;
    while (guard < 12) {
      guard += 1;
      const comps = Array.from(selections.values());
      const need = requiredPsuWatt(comps);
      const psu = selections.get("psu") as PsuComponent | undefined;
      if (!psu || psu.wattage >= need) return;
      const remaining = request.budget - sumPrices(selections);
      // 1) 预算够就直接换足功率电源
      const better = pickPsu(need, remaining + psu.price);
      if (
        better.component &&
        better.component.wattage > psu.wattage &&
        better.component.price - psu.price <= remaining
      ) {
        selections.set("psu", better.component);
        continue;
      }
      // 2) 降级同插槽、更便宜的 CPU（主板/内存/散热仍兼容）
      const cpu = selections.get("cpu") as CpuComponent | undefined;
      if (cpu) {
        const cheaperCpus = BUILDABLE_CPUS.filter(
          buildEligible<CpuComponent>(allowUsed),
        )
          .filter((c) => c.socket === cpu.socket && c.price < cpu.price)
          .sort((a, b) => b.price - a.price);
        if (cheaperCpus[0]) {
          selections.set("cpu", cheaperCpus[0]);
          continue;
        }
      }
      // 3) 换更低功耗（且更便宜）的显卡
      const gpu = selections.get("gpu") as GpuComponent | undefined;
      if (gpu) {
        const lowerPowerGpus = BUILDABLE_GPUS.filter(
          buildEligible<GpuComponent>(allowUsed),
        )
          .filter((g) => g.price < gpu.price)
          .sort((a, b) => a.powerConsumption - b.powerConsumption);
        if (lowerPowerGpus[0]) {
          selections.set("gpu", lowerPowerGpus[0]);
          continue;
        }
      }
      return;
    }
  };
  ensurePsuFeasible();
  // 电源已满足需求时，清除之前留下的“余量偏紧”标记
  const psuAfterEnsure = selections.get("psu") as PsuComponent | undefined;
  if (
    psuAfterEnsure &&
    psuAfterEnsure.wattage >=
      requiredPsuWatt(Array.from(selections.values()))
  ) {
    relaxedSlots.delete("psu");
  }

  // 余量消化：把剩余预算按优先级继续升级（保持平台兼容）
  const spendLeftover = () => {
    let remaining = request.budget - sumPrices(selections);
    let changed = true;
    let guard = 0;
    const order: ComponentCategory[] = [
      "gpu",
      "psu",
      "ram",
      "ssd",
      "cooler",
      "case",
    ];
    while (changed && remaining > 0 && guard < 30) {
      changed = false;
      guard += 1;
      for (const category of order) {
        if (remaining <= 0) break;
        const current = selections.get(category);
        if (!current) continue;
        if (category === "gpu") {
          // 显卡升级会改变功耗需求：先确认新显卡 + 对应电源一起能放进预算
          const candidate = upgradeWithinBudget(
            current,
            category,
            systemType,
            remaining,
            selections,
            allowUsed,
            undefined,
          );
          if (candidate) {
            const delta = candidate.price - current.price;
            if (delta <= remaining) {
              const psuNow = selections.get("psu") as PsuComponent | undefined;
              const nextComponents = Array.from(selections.values()).map((c) =>
                c.id === current.id ? candidate : c,
              );
              const needAfter = requiredPsuWatt(nextComponents);
              let psuCandidate: PsuComponent | null = null;
              let psuDelta = 0;
              if (psuNow && psuNow.wattage < needAfter) {
                const pick = pickPsu(
                  needAfter,
                  remaining - delta + psuNow.price,
                );
                if (
                  !pick.component ||
                  pick.component.wattage < needAfter
                ) {
                  continue;
                }
                psuCandidate = pick.component;
                psuDelta = psuCandidate.price - psuNow.price;
              }
              if (delta + psuDelta <= remaining) {
                remaining -= delta + psuDelta;
                selections.set(category, candidate);
                if (psuCandidate) selections.set("psu", psuCandidate);
                changed = true;
              }
            }
          }
          continue;
        }
        if (category === "psu") {
          // 电源只在功耗不足时升级，且必须不超剩余预算
          const needNow = requiredPsuWatt(Array.from(selections.values()));
          if ((current as PsuComponent).wattage < needNow) {
            const candidate = pickPsu(needNow, remaining + current.price);
            if (candidate.component) {
              const delta = candidate.component.price - current.price;
              if (delta <= remaining) {
                remaining -= delta;
                selections.set("psu", candidate.component);
                if (candidate.relaxed) relaxedSlots.add("psu");
                changed = true;
              }
            }
          }
          continue;
        }
        const candidate = upgradeWithinBudget(
          current,
          category,
          systemType,
          remaining,
          selections,
          allowUsed,
          category === "cooler"
            ? 599
            : category === "case"
              ? 499
              : undefined,
        );
        if (candidate) {
          const delta = candidate.price - current.price;
          if (delta <= remaining) {
            remaining -= delta;
            selections.set(category, candidate);
            changed = true;
          }
        }
      }
    }
    return remaining;
  };
  spendLeftover();

  // 最终电源复检
  const needFinal = requiredPsuWatt(Array.from(selections.values()));
  const psuFinal = selections.get("psu") as PsuComponent | undefined;
  if (psuFinal && psuFinal.wattage < needFinal) {
    const remainingBudget = request.budget - sumPrices(selections);
    const better = pickPsu(needFinal, remainingBudget + psuFinal.price);
    if (better.component) selections.set("psu", better.component);
  }

  const components = Array.from(selections.values());
  const totalPrice = components.reduce((sum, c) => sum + c.price, 0);
  const finalRemaining = request.budget - totalPrice;
  const compat = checkCompatibility(components);

  const warnings: RecommendationWarning[] = [];
  if (finalRemaining < 0) {
    warnings.push({
      type: "over_budget",
      message: `当前配置总价 ${totalPrice} 元，超出预算 ${-finalRemaining} 元。`,
    });
  }
  if (relaxedSlots.has("ram")) {
    warnings.push({
      type: "relaxed_ram",
      message: "内存容量在预算内做了适当取舍，以后可以再升级。",
    });
  }
  if (relaxedSlots.has("ssd")) {
    warnings.push({
      type: "relaxed_ssd",
      message: "硬盘容量在预算内做了适当取舍，后期可以加装扩容。",
    });
  }
  if (relaxedSlots.has("gpu")) {
    warnings.push({
      type: "relaxed_gpu",
      message: "显卡在预算内选择了最合适的一款，满足需求的同时控制了总价。",
    });
  }
  if (relaxedSlots.has("psu")) {
    warnings.push({
      type: "psu_margin",
      message: "电源余量偏紧，建议预算允许时升级更高功率的电源。",
    });
  }
  if (compat.problems.length > 0) {
    warnings.push({
      type: "psu_margin",
      message: compat.problems[0],
    });
  }

  const selectionRows: ComponentSelection[] = components.map((c) => ({
    component: c,
    slotLabel: SLOT_LABELS[c.category],
    reason: createReason(c, profile, request, components, relaxedSlots.has(c.category)),
  }));

  return {
    systemType,
    systemLabel: SYSTEM_LABELS[systemType],
    selections: selectionRows,
    totalPrice,
    budget: request.budget,
    remaining: finalRemaining,
    summary: profile.summaryTemplate,
    warnings,
  };
}
