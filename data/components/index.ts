import type { Component, ComponentCategory } from "@/types";
import { CPUS } from "./cpus";
import { GPUS } from "./gpus";
import { MOTHERBOARDS } from "./motherboards";
import { RAMS } from "./memory";
import { SSDS } from "./storage";
import { PSUS } from "./psus";
import { COOLERS } from "./coolers";
import { CASES } from "./cases";

export { CPUS, BUILDABLE_CPUS } from "./cpus";
export { GPUS, BUILDABLE_GPUS } from "./gpus";

export const COMPONENTS: Component[] = [
  ...CPUS,
  ...GPUS,
  ...MOTHERBOARDS,
  ...RAMS,
  ...SSDS,
  ...PSUS,
  ...COOLERS,
  ...CASES,
];

export const componentById: Record<string, Component> = Object.fromEntries(
  COMPONENTS.map((c) => [c.id, c]),
);

export function getComponentsByCategory(
  category: ComponentCategory,
): Component[] {
  return COMPONENTS.filter((c) => c.category === category);
}
