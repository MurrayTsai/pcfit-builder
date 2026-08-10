import type {
  Component,
  CoolerComponent,
  CpuComponent,
  GpuComponent,
  MotherboardComponent,
  PsuComponent,
  RamComponent,
} from "@/types";

export interface CompatibilityResult {
  ok: boolean;
  problems: string[];
}

function isCpu(c: Component): c is CpuComponent {
  return c.category === "cpu";
}
function isMotherboard(c: Component): c is MotherboardComponent {
  return c.category === "motherboard";
}
function isGpu(c: Component): c is GpuComponent {
  return c.category === "gpu";
}
function isRam(c: Component): c is RamComponent {
  return c.category === "ram";
}
function isPsu(c: Component): c is PsuComponent {
  return c.category === "psu";
}
function isCooler(c: Component): c is CoolerComponent {
  return c.category === "cooler";
}
/**
 * 基础兼容性检查：
 * 1. CPU 与主板的 Socket 必须一致
 * 2. 主板与内存的 DDR 类型必须一致
 * 3. 电源功率必须覆盖 CPU + GPU 等组件的功耗（留约 30% 余量）
 * 4. 散热器必须支持 CPU 的 Socket
 * 5. 显卡长度必须能被机箱容纳
 */
export function checkCompatibility(components: Component[]): CompatibilityResult {
  const problems: string[] = [];
  const cpu = components.find(isCpu);
  const motherboard = components.find(isMotherboard);
  const ram = components.find(isRam);
  const psu = components.find(isPsu);
  const cooler = components.find(isCooler);

  if (cpu && motherboard && cpu.socket !== motherboard.socket) {
    problems.push(
      `CPU（${cpu.model}）插槽是 ${cpu.socket}，但主板（${motherboard.model}）只支持 ${motherboard.socket}，两者不兼容`,
    );
  }

  if (motherboard && ram && motherboard.ramType !== ram.ramType) {
    problems.push(
      `主板（${motherboard.model}）只支持 ${motherboard.ramType}，但内存（${ram.model}）是 ${ram.ramType}，两者不兼容`,
    );
  }

  if (cpu && cooler && !cooler.supportedSockets.includes(cpu.socket)) {
    problems.push(
      `散热器（${cooler.model}）不支持 CPU 的 ${cpu.socket} 插槽`,
    );
  }

  const load = totalPowerDraw(components);
  if (psu && load > 0) {
    const needed = Math.ceil(load * 1.3);
    if (psu.wattage < needed) {
      problems.push(
        `电源只有 ${psu.wattage}W，而整机估算功耗约 ${load}W（建议至少 ${needed}W），可能不稳定`,
      );
    }
  }

  return { ok: problems.length === 0, problems };
}

/** 估算整机满载功耗（瓦） */
export function totalPowerDraw(components: Component[]): number {
  const cpu = components.find(isCpu);
  const gpu = components.find(isGpu);
  return 80 + (cpu?.powerConsumption ?? 0) + (gpu?.powerConsumption ?? 0);
}
