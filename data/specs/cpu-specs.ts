import type { CpuComponent } from "@/types";

/**
 * cpu_data_source.json 只提供性能排序与价格，不提供插槽/核心数等装机规格。
 * 这里按 JSON 中的 model 字段（精确匹配）补充人工核对的规格。
 * 未收录的型号（含 Threadripper 等无对应主板库的平台）不会进入自动装机推荐。
 */
export const CPU_SPECS: Record<
  string,
  Pick<CpuComponent, "socket" | "cores" | "threads" | "tdp">
> = {
  // ── 新一代（可新机购买） ──
  "9950X3D2": { socket: "AM5", cores: 16, threads: 32, tdp: 170 },
  "9950X3D": { socket: "AM5", cores: 16, threads: 32, tdp: 170 },
  "9950X": { socket: "AM5", cores: 16, threads: 32, tdp: 170 },
  "9850X3D": { socket: "AM5", cores: 12, threads: 24, tdp: 170 },
  "9800X3D": { socket: "AM5", cores: 8, threads: 16, tdp: 120 },
  "9700X": { socket: "AM5", cores: 8, threads: 16, tdp: 105 },
  "9600X": { socket: "AM5", cores: 6, threads: 12, tdp: 65 },
  "9500F": { socket: "AM5", cores: 6, threads: 12, tdp: 65 },
  "7500F": { socket: "AM5", cores: 6, threads: 12, tdp: 65 },
  "270K Plus": { socket: "LGA1851", cores: 20, threads: 28, tdp: 250 },
  "285K": { socket: "LGA1851", cores: 24, threads: 32, tdp: 250 },
  "230F": { socket: "LGA1851", cores: 6, threads: 12, tdp: 65 },
  "13490F": { socket: "LGA1700", cores: 10, threads: 16, tdp: 148 },
  "14900KS": { socket: "LGA1700", cores: 24, threads: 32, tdp: 253 },

  // ── 主流/二手常见型号 ──
  "7700": { socket: "AM5", cores: 8, threads: 16, tdp: 105 },
  "7600": { socket: "AM5", cores: 6, threads: 12, tdp: 65 },
  "7900X": { socket: "AM5", cores: 12, threads: 24, tdp: 170 },
  "7950X": { socket: "AM5", cores: 16, threads: 32, tdp: 170 },
  "5900X": { socket: "AM4", cores: 12, threads: 24, tdp: 105 },
  "5950X": { socket: "AM4", cores: 16, threads: 32, tdp: 105 },
  "5700X3D": { socket: "AM4", cores: 8, threads: 16, tdp: 105 },
  "5600X": { socket: "AM4", cores: 6, threads: 12, tdp: 65 },
  "5600": { socket: "AM4", cores: 6, threads: 12, tdp: 65 },
  "5500": { socket: "AM4", cores: 6, threads: 12, tdp: 65 },
  "5800XT": { socket: "AM4", cores: 8, threads: 16, tdp: 105 },
  "3900X": { socket: "AM4", cores: 12, threads: 24, tdp: 105 },
  "3800X": { socket: "AM4", cores: 8, threads: 16, tdp: 105 },
  "3700X": { socket: "AM4", cores: 8, threads: 16, tdp: 65 },
  "3600X": { socket: "AM4", cores: 6, threads: 12, tdp: 95 },
  "3600": { socket: "AM4", cores: 6, threads: 12, tdp: 65 },
  "13500": { socket: "LGA1700", cores: 14, threads: 20, tdp: 65 },
  "12900KS": { socket: "LGA1700", cores: 16, threads: 24, tdp: 241 },
};
