"use client";

import type {
  RecommendationError,
  RecommendationResult,
  ScenarioId,
  UserType,
} from "@/types";
import { SLOT_ICONS } from "@/lib/recommendation/engine";
import { scenarioById, userTypeById } from "@/data/users";

interface Props {
  result: RecommendationResult | RecommendationError;
  onReset: () => void;
  budget: number;
  userType: UserType;
  scenarios: ScenarioId[];
  allowUsed: boolean;
}

export default function BuildResult({
  result,
  onReset,
  budget,
  userType,
  scenarios,
  allowUsed,
}: Props) {
  if ("message" in result) {
    return (
      <div className="rounded-3xl border border-amber-400/30 bg-amber-500/10 p-8 text-center">
        <span className="text-4xl">🤔</span>
        <h3 className="mt-3 text-lg font-bold text-amber-200">暂时无法生成</h3>
        <p className="mt-2 text-sm leading-relaxed text-amber-100/80">
          {result.message}
        </p>
        {result.minimumBudget > budget && (
          <p className="mt-2 text-sm text-amber-100/80">
            这套需求建议预算至少 ¥{result.minimumBudget.toLocaleString()}，或者减少高要求的场景。
          </p>
        )}
        <button
          onClick={onReset}
          className="mt-6 rounded-xl bg-amber-400 px-6 py-3 font-semibold text-amber-950 transition hover:bg-amber-300"
        >
          重新填写
        </button>
      </div>
    );
  }

  const scenarioLabels = scenarios
    .map((id) => scenarioById[id]?.label)
    .filter(Boolean)
    .join("、");
  const userLabel = userTypeById[userType]?.label ?? "";
  const overBudget = result.remaining < 0;

  return (
    <div className="space-y-6">
      {/* 需求回顾 */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">你的需求</h3>
            <p className="mt-1 text-sm text-slate-400">
              预算 ¥{budget.toLocaleString()} · {userLabel}
              {scenarioLabels ? ` · ${scenarioLabels}` : ""}
              {allowUsed ? " · 接受二手硬件" : " · 全新硬件"}
            </p>
          </div>
          <button
            onClick={onReset}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/5"
          >
            重新填写
          </button>
        </div>
      </div>

      {/* 总览 */}
      <div className="overflow-hidden rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-indigo-500/15 via-white/[0.04] to-cyan-500/10 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-indigo-300">推荐类型</p>
            <h3 className="mt-1 text-2xl font-bold">
              {result.systemLabel}
            </h3>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-400">整机总价</p>
            <p className="mt-1 text-3xl font-black text-white">
              ¥{result.totalPrice.toLocaleString()}
            </p>
            <p
              className={`mt-1 text-sm ${
                overBudget ? "text-rose-300" : "text-emerald-300"
              }`}
            >
              {overBudget
                ? `超出预算 ¥${(-result.remaining).toLocaleString()}`
                : `预算内，剩余 ¥${result.remaining.toLocaleString()}`}
            </p>
          </div>
        </div>
        {result.warnings.length > 0 && (
          <div className="mt-5 space-y-2 rounded-2xl bg-black/20 p-4">
            {result.warnings.map((w, i) => (
              <p key={i} className="flex items-start gap-2 text-sm text-amber-200/90">
                <span>⚠️</span>
                <span>{w.message}</span>
              </p>
            ))}
          </div>
        )}
      </div>

      {/* 推荐理由 */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
        <h4 className="text-sm font-semibold text-indigo-300">为什么这样配？</h4>
        <p className="mt-3 leading-relaxed text-slate-200">{result.summary}</p>
      </div>

      {/* 配件清单 */}
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]">
        <div className="border-b border-white/10 px-6 py-4">
          <h4 className="font-bold">完整配置单</h4>
        </div>
        <div className="divide-y divide-white/5">
          {result.selections.map((s) => (
            <div key={s.component.id} className="px-6 py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-xl">
                    {SLOT_ICONS[s.component.category]}
                  </span>
                  <div>
                    <p className="text-xs text-slate-500">{s.slotLabel}</p>
                    <p className="mt-0.5 font-semibold">
                      {s.component.brand} {s.component.model}
                    </p>
                    {"rankMeta" in s.component && (
                      <span
                        className={`mt-1 inline-block rounded-md px-1.5 py-0.5 text-[11px] ${
                          s.component.rankMeta.priceMarket ===
                          "new_retail_reference"
                            ? "bg-emerald-400/15 text-emerald-300"
                            : s.component.rankMeta.priceMarket ===
                                "used_market_reference"
                              ? "bg-amber-400/15 text-amber-300"
                              : "bg-white/10 text-slate-400"
                        }`}
                      >
                        {s.component.rankMeta.priceMarket ===
                        "new_retail_reference"
                          ? "新品参考价"
                          : s.component.rankMeta.priceMarket ===
                              "used_market_reference"
                            ? "二手参考价"
                            : "无价格数据"}
                      </span>
                    )}
                  </div>
                </div>
                <span className="shrink-0 font-bold text-white">
                  ¥{s.component.price.toLocaleString()}
                </span>
              </div>
              <p className="mt-2 pl-8 text-sm leading-relaxed text-slate-400">
                {s.reason}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 合计 */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] px-6 py-5">
        <div className="flex items-center justify-between">
          <span className="text-slate-300">整机总价</span>
          <span className="text-xl font-black">¥{result.totalPrice.toLocaleString()}</span>
        </div>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-slate-400">你的预算</span>
          <span>¥{result.budget.toLocaleString()}</span>
        </div>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-slate-400">预算剩余</span>
          <span className={overBudget ? "text-rose-300" : "text-emerald-300"}>
            ¥{result.remaining.toLocaleString()}
          </span>
        </div>
        <button
          onClick={onReset}
          className="mt-6 w-full rounded-2xl border border-white/10 bg-white/[0.04] py-3 text-sm text-slate-300 transition hover:bg-white/10"
        >
          ← 重新填写需求，生成另一套配置
        </button>
        <a
          href={`/builds?budget=${budget}`}
          className="mt-3 block w-full rounded-2xl border border-indigo-400/30 bg-indigo-500/10 py-3 text-center text-sm text-indigo-200 transition hover:bg-indigo-500/20"
        >
          查看 ¥{budget.toLocaleString()} 同价位预配置方案 →
        </a>
      </div>
    </div>
  );
}
