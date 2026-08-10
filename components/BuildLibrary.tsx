"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { PcBuild, PcBuildPart } from "@/types";
import { PC_BUILDS, PC_BUILD_BY_BUDGET } from "@/data/components/builds";

const QUICK_BUDGETS = [500, 1000, 2000, 3000, 5000, 6000, 8000, 10000, 15000, 20000];
const MIN_BUDGET = PC_BUILDS[0]?.targetBudgetCny ?? 500;
const MAX_BUDGET = PC_BUILDS[PC_BUILDS.length - 1]?.targetBudgetCny ?? 20000;

const SLOT_META: Array<{
  key: keyof PcBuild;
  label: string;
  icon: string;
}> = [
  { key: "cpu", label: "CPU 处理器", icon: "🧠" },
  { key: "gpu", label: "显卡", icon: "🎮" },
  { key: "motherboard", label: "主板", icon: "🔧" },
  { key: "memory", label: "内存", icon: "⚡" },
  { key: "storage", label: "存储", icon: "💾" },
  { key: "powerSupply", label: "电源", icon: "🔌" },
  { key: "cpuCooler", label: "CPU 散热", icon: "❄️" },
  { key: "case", label: "机箱", icon: "🖳" },
  { key: "caseFans", label: "机箱风扇", icon: "🌬️" },
];

function snapBudget(value: number): number {
  const clamped = Math.max(MIN_BUDGET, Math.min(MAX_BUDGET, Math.round(value / 100) * 100));
  return clamped;
}

function partTitle(part: PcBuildPart): string {
  if (part.model) return part.model;
  if (part.spec) return part.spec;
  return "—";
}

function partMarket(part: PcBuildPart): { text: string; cls: string } | null {
  if (part.market === "new") return { text: "新品", cls: "bg-emerald-400/15 text-emerald-300" };
  if (part.market === "used") return { text: "二手", cls: "bg-amber-400/15 text-amber-300" };
  if (part.market === "integrated") return { text: "核显/集成", cls: "bg-sky-400/15 text-sky-300" };
  return null;
}

export default function BuildLibrary() {
  const searchParams = useSearchParams();
  const initial = searchParams.get("budget");
  const [budget, setBudget] = useState<number>(() =>
    snapBudget(initial ? Number(initial) || 6000 : 6000),
  );
  const [input, setInput] = useState(String(budget));

  const build = PC_BUILD_BY_BUDGET[budget];

  const handleInput = (value: string) => {
    setInput(value);
    const parsed = Number(value.replace(/[^\d]/g, ""));
    if (parsed >= MIN_BUDGET && parsed <= MAX_BUDGET) {
      setBudget(snapBudget(parsed));
    }
  };

  const selectBudget = (value: number) => {
    setBudget(value);
    setInput(String(value));
  };

  const sortedBuilds = useMemo(
    () => [...PC_BUILDS].sort((a, b) => a.targetBudgetCny - b.targetBudgetCny),
    [],
  );

  if (!build) {
    return (
      <p className="py-10 text-center text-slate-500">
        该预算档暂无预配置方案，请选择其他价位。
      </p>
    );
  }

  return (
    <div>
      {/* 预算选择 */}
      <div className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-white/[0.04] p-6">
        <h2 className="text-lg font-bold">选择预算查看方案</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_BUDGETS.map((value) => (
            <button
              key={value}
              onClick={() => selectBudget(value)}
              className={`rounded-xl border px-3 py-1.5 text-sm transition ${
                budget === value
                  ? "border-indigo-400 bg-indigo-500/15 text-indigo-100"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
              }`}
            >
              ¥{value.toLocaleString()}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="flex items-center rounded-xl border border-white/10 bg-black/30 px-3 py-2 focus-within:border-indigo-400">
            <span className="mr-1 text-slate-500">¥</span>
            <input
              type="number"
              min={MIN_BUDGET}
              max={MAX_BUDGET}
              step={100}
              value={input}
              onChange={(e) => handleInput(e.target.value)}
              className="w-28 bg-transparent font-semibold outline-none placeholder:text-slate-600"
            />
          </div>
          <button
            onClick={() => setBudget(snapBudget(Number(input) || budget))}
            className="rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
          >
            查看方案
          </button>
          <div className="ml-auto flex gap-2">
            <button
              onClick={() => selectBudget(Math.max(MIN_BUDGET, budget - 100))}
              disabled={budget <= MIN_BUDGET}
              className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 disabled:opacity-40"
            >
              ← 低一档
            </button>
            <button
              onClick={() => selectBudget(Math.min(MAX_BUDGET, budget + 100))}
              disabled={budget >= MAX_BUDGET}
              className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 disabled:opacity-40"
            >
              高一档 →
            </button>
          </div>
        </div>
      </div>

      {/* 方案详情 */}
      <div className="mt-6 overflow-hidden rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-indigo-500/15 via-white/[0.04] to-cyan-500/10">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div>
            <p className="text-sm text-indigo-300">
              ¥{build.targetBudgetCny.toLocaleString()} 档方案
            </p>
            <p className="mt-1 text-sm text-slate-400">{build.profile}</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-black text-white">
              ¥{build.estimatedTotalCny.toLocaleString()}
            </p>
            <p className="mt-1 text-sm text-emerald-300">
              预算剩余 ¥{build.budgetRemainingCny}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 px-6 pb-5">
          <span
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              build.marketPolicy.includes("二手")
                ? "bg-amber-400/15 text-amber-300"
                : "bg-emerald-400/15 text-emerald-300"
            }`}
          >
            {build.marketPolicy}
          </span>
          {build.usedComponentsPresent && (
            <span className="rounded-lg bg-amber-400/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
              含二手部件
            </span>
          )}
        </div>
      </div>

      {/* 配件清单 */}
      <div className="mt-6 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]">
        <div className="border-b border-white/10 px-6 py-4 font-bold">配件清单</div>
        <div className="divide-y divide-white/5">
          {SLOT_META.map((slot) => {
            const part = build[slot.key] as PcBuildPart;
            const market = partMarket(part);
            return (
              <div key={slot.key} className="flex items-center justify-between gap-4 px-6 py-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-xl">{slot.icon}</span>
                  <div>
                    <p className="text-xs text-slate-500">{slot.label}</p>
                    <p className="mt-0.5 font-semibold">{partTitle(part)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {market && (
                    <span className={`rounded-md px-1.5 py-0.5 text-[11px] ${market.cls}`}>
                      {market.text}
                    </span>
                  )}
                  <span className="font-bold">¥{part.referencePriceCny.toLocaleString()}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 全部方案总表 */}
      <div className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]">
        <div className="border-b border-white/10 px-6 py-4">
          <h3 className="font-bold">全部 196 套方案（500 ~ 20000 元）</h3>
          <p className="mt-1 text-xs text-slate-500">点击任意一行查看该价位方案</p>
        </div>
        <div className="max-h-[32rem] overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-[#0a1020] text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3">预算</th>
                <th className="px-4 py-3">CPU</th>
                <th className="px-4 py-3">显卡</th>
                <th className="px-4 py-3 text-right">总价</th>
                <th className="px-4 py-3">市场</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {sortedBuilds.map((b) => (
                <tr
                  key={b.targetBudgetCny}
                  onClick={() => selectBudget(b.targetBudgetCny)}
                  className={`cursor-pointer transition hover:bg-white/5 ${
                    b.targetBudgetCny === budget ? "bg-indigo-500/10" : ""
                  }`}
                >
                  <td className="px-4 py-2.5 font-semibold">
                    ¥{b.targetBudgetCny.toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-slate-300">{partTitle(b.cpu)}</td>
                  <td className="px-4 py-2.5 text-slate-300">{partTitle(b.gpu)}</td>
                  <td className="px-4 py-2.5 text-right">
                    ¥{b.estimatedTotalCny.toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5">
                    {b.marketPolicy.includes("二手") ? (
                      <span className="rounded-md bg-amber-400/15 px-1.5 py-0.5 text-[11px] text-amber-300">
                        二手优先
                      </span>
                    ) : (
                      <span className="rounded-md bg-emerald-400/15 px-1.5 py-0.5 text-[11px] text-emerald-300">
                        新品优先
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-8 text-center text-xs leading-relaxed text-slate-500">
        方案库为「游戏性能 / 性价比优先」的参考配置：低预算档二手优先、高预算档新品优先。
        其余配件为常见价位档占位，不代表固定 SKU 实时成交价。
      </p>
    </div>
  );
}
