import type { ScenarioId, SystemType, UserType } from "@/types";

export interface UserTypeInfo {
  id: UserType;
  label: string;
  description: string;
  icon: string;
  defaultScenarios: ScenarioId[];
}

export const USER_TYPES: UserTypeInfo[] = [
  {
    id: "college_student",
    label: "大学生",
    description: "学习、娱乐都要，预算一般有限",
    icon: "🎓",
    defaultScenarios: ["office", "lol"],
  },
  {
    id: "office_worker",
    label: "上班族",
    description: "办公软件为主，偶尔摸鱼玩游戏",
    icon: "💼",
    defaultScenarios: ["office", "browsing_video"],
  },
  {
    id: "gamer",
    label: "游戏玩家",
    description: "为游戏而生，追求流畅和高画质",
    icon: "🎮",
    defaultScenarios: ["aa_games", "cs2"],
  },
  {
    id: "designer",
    label: "设计师",
    description: "PS、AI 作图，需要稳定色彩和流畅操作",
    icon: "🎨",
    defaultScenarios: ["photoshop", "ai_drawing"],
  },
  {
    id: "video_editor",
    label: "视频剪辑用户",
    description: "剪视频、渲染导出，吃 CPU 和内存",
    icon: "🎬",
    defaultScenarios: ["premiere"],
  },
  {
    id: "programmer",
    label: "程序员",
    description: "写代码、开一堆开发工具",
    icon: "⌨️",
    defaultScenarios: ["coding"],
  },
  {
    id: "ai_user",
    label: "AI / 本地模型用户",
    description: "本地跑大模型、AI 绘图，显存很重要",
    icon: "🤖",
    defaultScenarios: ["local_llm", "ai_drawing"],
  },
  {
    id: "family_user",
    label: "家庭普通用户",
    description: "上网、看视频、轻度办公",
    icon: "🏠",
    defaultScenarios: ["browsing_video", "office"],
  },
];

export const userTypeById: Record<UserType, UserTypeInfo> = Object.fromEntries(
  USER_TYPES.map((t) => [t.id, t]),
) as Record<UserType, UserTypeInfo>;

export interface ScenarioInfo {
  id: ScenarioId;
  category: "游戏" | "生产力" | "AI 与创作";
  label: string;
  description: string;
  icon: string;
  systemWeights: Partial<Record<SystemType, number>>;
}

export const SCENARIOS: ScenarioInfo[] = [
  {
    id: "lol",
    category: "游戏",
    label: "英雄联盟 LOL",
    description: "网游，对配置要求不高",
    icon: "⚔️",
    systemWeights: { gaming: 0.7, productivity: 0.3 },
  },
  {
    id: "cs2",
    category: "游戏",
    label: "CS2 / 瓦罗兰特",
    description: "竞技射击，帧数越高越好",
    icon: "🎯",
    systemWeights: { gaming: 0.9, productivity: 0.1 },
  },
  {
    id: "valorant",
    category: "游戏",
    label: "无畏契约 Valorant",
    description: "轻量竞技游戏，配置要求不高",
    icon: "🔫",
    systemWeights: { gaming: 0.9, productivity: 0.1 },
  },
  {
    id: "aa_games",
    category: "游戏",
    label: "3A 大作",
    description: "荒野大镖客、黑神话等大型游戏",
    icon: "🗺️",
    systemWeights: { gaming: 1 },
  },
  {
    id: "gaming_2k",
    category: "游戏",
    label: "2K 分辨率游戏",
    description: "画质细腻，需要更强显卡",
    icon: "🖥️",
    systemWeights: { gaming: 1 },
  },
  {
    id: "gaming_4k",
    category: "游戏",
    label: "4K 分辨率游戏",
    description: "极致画质，显卡要求最高",
    icon: "🖼️",
    systemWeights: { gaming: 1 },
  },
  {
    id: "office",
    category: "生产力",
    label: "Office 办公",
    description: "Word / Excel / PPT",
    icon: "📄",
    systemWeights: { productivity: 1 },
  },
  {
    id: "coding",
    category: "生产力",
    label: "编程开发",
    description: "代码编译、开发工具多开",
    icon: "💻",
    systemWeights: { productivity: 1 },
  },
  {
    id: "photoshop",
    category: "生产力",
    label: "Photoshop",
    description: "修图调色，吃内存和 CPU",
    icon: "🖌️",
    systemWeights: { productivity: 0.8, video: 0.2 },
  },
  {
    id: "premiere",
    category: "生产力",
    label: "Premiere 剪辑",
    description: "视频剪辑、导出渲染",
    icon: "🎞️",
    systemWeights: { video: 1 },
  },
  {
    id: "cad",
    category: "生产力",
    label: "CAD 制图",
    description: "工程制图，吃单核性能",
    icon: "📐",
    systemWeights: { productivity: 1 },
  },
  {
    id: "3d_modeling",
    category: "生产力",
    label: "3D 建模",
    description: "Blender、C4D 等，吃 CPU 和显卡",
    icon: "🧊",
    systemWeights: { video: 0.5, productivity: 0.5 },
  },
  {
    id: "ai_drawing",
    category: "AI 与创作",
    label: "AI 绘图",
    description: "Stable Diffusion 等，吃显存",
    icon: "✨",
    systemWeights: { ai: 1 },
  },
  {
    id: "local_llm",
    category: "AI 与创作",
    label: "本地运行大模型",
    description: "本地跑 AI 对话模型，显存越大越好",
    icon: "🧠",
    systemWeights: { ai: 1 },
  },
  {
    id: "browsing_video",
    category: "生产力",
    label: "上网看视频",
    description: "浏览器多开、视频追剧",
    icon: "🌐",
    systemWeights: { productivity: 1 },
  },
];

export const scenarioById: Record<ScenarioId, ScenarioInfo> = Object.fromEntries(
  SCENARIOS.map((s) => [s.id, s]),
) as Record<ScenarioId, ScenarioInfo>;

export const SCENARIO_CATEGORIES = [
  "游戏",
  "生产力",
  "AI 与创作",
] as const;
