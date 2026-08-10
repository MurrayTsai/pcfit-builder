export type ComponentCategory =
  | "cpu"
  | "gpu"
  | "motherboard"
  | "ram"
  | "ssd"
  | "psu"
  | "cooler"
  | "case";

export interface BaseComponent {
  id: string;
  category: ComponentCategory;
  brand: string;
  model: string;
  price: number;
  /** 0-100 的综合性能分，用于同品类内排序 */
  performanceScore: number;
  /** 典型满载功耗（瓦） */
  powerConsumption: number;
  /** 给小白看的友好说明 */
  friendlyNote: string;
}

export type PriceMarket =
  | "new_retail_reference"
  | "used_market_reference"
  | "used_estimated"
  | "unavailable";

/** 数据源（cpu/gpu_data_source.json）提供的排序与价格信息 */
export interface RankMeta {
  /** 天梯总榜位置，数字越小性能越靠前（仅为排序，不代表线性差距） */
  globalRank: number;
  family: string;
  priceMarket: PriceMarket;
  newBuildEligible: boolean;
  usedBuildEligible: boolean;
  /** 数据源是否允许进入自动装机优化器 */
  optimizerEligible: boolean;
  /** 价格是否为低置信度估算（二手估算价） */
  priceEstimated: boolean;
  modelGroup: boolean;
  /** 是否具备完整装机规格（插槽/核心数/显存等），缺规格的型号不进自动推荐 */
  specsKnown: boolean;
}

export interface CpuComponent extends BaseComponent {
  category: "cpu";
  socket: "AM4" | "AM5" | "LGA1700" | "LGA1851";
  cores: number;
  threads: number;
  gamingScore: number;
  productivityScore: number;
  tdp: number;
  rankMeta: RankMeta;
}

export interface GpuComponent extends BaseComponent {
  category: "gpu";
  vram: number;
  gamingScore: number;
  aiScore: number;
  /** 推荐电源功率（瓦） */
  power: number;
  rankMeta: RankMeta;
}

export interface MotherboardComponent extends BaseComponent {
  category: "motherboard";
  socket: "AM4" | "AM5" | "LGA1700" | "LGA1851";
  ramType: "DDR4" | "DDR5";
  formFactor: "ATX" | "M-ATX" | "ITX";
}

export interface RamComponent extends BaseComponent {
  category: "ram";
  capacity: number;
  ramType: "DDR4" | "DDR5";
  speed: number;
}

export interface SsdComponent extends BaseComponent {
  category: "ssd";
  capacity: number;
  interfaceType: "NVMe PCIe 3.0" | "NVMe PCIe 4.0" | "NVMe PCIe 5.0";
}

export interface PsuComponent extends BaseComponent {
  category: "psu";
  wattage: number;
  rating: string;
}

export interface CoolerComponent extends BaseComponent {
  category: "cooler";
  supportedSockets: Array<CpuComponent["socket"]>;
  type: "风冷" | "一体式水冷";
}

export interface CaseComponent extends BaseComponent {
  category: "case";
  formFactor: "ATX" | "M-ATX" | "ITX";
  maxGpuLength: number;
}

export type Component =
  | CpuComponent
  | GpuComponent
  | MotherboardComponent
  | RamComponent
  | SsdComponent
  | PsuComponent
  | CoolerComponent
  | CaseComponent;

export type UserType =
  | "college_student"
  | "office_worker"
  | "gamer"
  | "designer"
  | "video_editor"
  | "programmer"
  | "ai_user"
  | "family_user";

export type ScenarioId =
  | "lol"
  | "cs2"
  | "valorant"
  | "aa_games"
  | "gaming_2k"
  | "gaming_4k"
  | "office"
  | "coding"
  | "photoshop"
  | "premiere"
  | "cad"
  | "3d_modeling"
  | "ai_drawing"
  | "local_llm"
  | "browsing_video";

export type SystemType = "gaming" | "productivity" | "video" | "ai";

export type GpuTier = "entry" | "mid" | "high";

export interface BuildRequest {
  budget: number;
  userType: UserType;
  scenarios: ScenarioId[];
  /** 用户是否接受二手硬件（默认 false：只推荐可新机购买且为新品参考价的型号） */
  allowUsed?: boolean;
}

export interface ComponentSelection {
  component: Component;
  slotLabel: string;
  reason: string;
}

export type CompatibilityWarningType =
  | "over_budget"
  | "psu_margin"
  | "relaxed_ram"
  | "relaxed_ssd"
  | "relaxed_gpu";

export interface RecommendationWarning {
  type: CompatibilityWarningType;
  message: string;
}

export interface RecommendationResult {
  systemType: SystemType;
  systemLabel: string;
  selections: ComponentSelection[];
  totalPrice: number;
  budget: number;
  remaining: number;
  summary: string;
  warnings: RecommendationWarning[];
}

export interface RecommendationError {
  message: string;
  minimumBudget: number;
}

/** 预配置方案库：500 ~ 20000 元、每 100 元一档的整机方案 */
export interface PcBuildPart {
  model?: string | null;
  spec?: string | null;
  referencePriceCny: number;
  market?: string | null;
  platform?: string | null;
}

export interface PcBuild {
  targetBudgetCny: number;
  estimatedTotalCny: number;
  budgetRemainingCny: number;
  profile: string;
  marketPolicy: string;
  usedComponentsPresent: boolean;
  cpu: PcBuildPart;
  gpu: PcBuildPart;
  motherboard: PcBuildPart;
  memory: PcBuildPart;
  storage: PcBuildPart;
  powerSupply: PcBuildPart;
  case: PcBuildPart;
  cpuCooler: PcBuildPart;
  caseFans: PcBuildPart;
}
