"use client";

import { useState } from "react";
import type {
  RecommendationError,
  RecommendationResult,
  ScenarioId,
  UserType,
} from "@/types";
import { generateRecommendation } from "@/lib/recommendation/engine";
import { USER_TYPES, SCENARIOS, SCENARIO_CATEGORIES } from "@/data/users";
import type { ScenarioInfo } from "@/data/users";
import BuildResult from "@/components/BuildResult";

const PRESET_BUDGETS = [3000, 4000, 5000, 6000, 8000, 10000, 15000];

type Step = 1 | 2 | 3;

export default function Wizard() {
  const [step, setStep] = useState<Step>(1);
  const [budget, setBudget] = useState<number | null>(6000);
  const [budgetInput, setBudgetInput] = useState("");
  const [userType, setUserType] = useState<UserType | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioId[]>([]);
  const [allowUsed, setAllowUsed] = useState(false);
  const [result, setResult] = useState<
    RecommendationResult | RecommendationError | null
  >(null);
  const [generating, setGenerating] = useState(false);

  const canNext =
    step === 1
      ? budget !== null && budget > 0
      : step === 2
        ? userType !== null
        : scenarios.length > 0;

  const toggleScenario = (id: ScenarioId) => {
    setScenarios((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const selectPreset = (value: number) => {
    setBudget(value);
    setBudgetInput(String(value));
    setResult(null);
  };

  const handleBudgetInput = (value: string) => {
    setBudgetInput(value);
    const parsed = Number(value.replace(/[^\d]/g, ""));
    setBudget(parsed > 0 ? parsed : null);
    setResult(null);
  };

  const chooseUserType = (id: UserType) => {
    setUserType(id);
    setResult(null);
  };

  const generate = () => {
    if (budget === null || userType === null) return;
    setGenerating(true);
    // 模拟一点“分析中”的过程感，让用户感觉系统在思考
    window.setTimeout(() => {
      setResult(
        generateRecommendation({
          budget,
          userType,
          scenarios,
          allowUsed,
        }),
      );
      setGenerating(false);
    }, 600);
  };

  const resetAll = () => {
    setStep(1);
    setBudget(6000);
    setBudgetInput("6000");
    setUserType(null);
    setScenarios([]);
    setResult(null);
  };

  const steps: Array<{ id: Step; label: string }> = [
    { id: 1, label: "预算" },
    { id: 2, label: "用户类型" },
    { id: 3, label: "使用场景" },
  ];

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* 步骤指示 */}
      <div className="mb-8 flex items-center justify-center gap-2 sm:gap-4">
        {steps.map((s, i) => (
          <div key={s.id} className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={() => s.id < step && setStep(s.id)}
              className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm transition ${
                step === s.id
                  ? "bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-400/40"
                  : s.id < step
                    ? "text-indigo-300 hover:bg-white/5"
                    : "text-slate-500"
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                  s.id <= step ? "bg-indigo-500 text-white" : "bg-white/10"
                }`}
              >
                {s.id < step ? "✓" : s.id}
              </span>
              <span className="hidden sm:inline">{s.label}</span>
            </button>
            {i < steps.length - 1 && <span className="h-px w-6 bg-white/10" />}
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-indigo-950/40 backdrop-blur-sm sm:p-8">
        {step === 1 && (
          <section>
            <h2 className="text-xl font-bold">你的预算是多少？</h2>
            <p className="mt-1 text-sm text-slate-400">
              不用很精确，选一个大概的范围就好
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PRESET_BUDGETS.map((value) => (
                <button
                  key={value}
                  onClick={() => selectPreset(value)}
                  className={`rounded-2xl border px-4 py-3 text-center transition ${
                    budget === value
                      ? "border-indigo-400 bg-indigo-500/15 text-indigo-100"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
                  }`}
                >
                  <span className="text-lg font-bold">¥{value.toLocaleString()}</span>
                </button>
              ))}
            </div>
            <div className="mt-5">
              <label className="mb-2 block text-sm text-slate-400">
                或者自己输入金额
              </label>
              <div className="flex items-center rounded-2xl border border-white/10 bg-black/30 px-4 py-3 focus-within:border-indigo-400">
                <span className="mr-2 text-slate-500">¥</span>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={budgetInput}
                  onChange={(e) => handleBudgetInput(e.target.value)}
                  placeholder="例如 6500"
                  className="w-full bg-transparent text-lg font-semibold outline-none placeholder:text-slate-600"
                />
              </div>
            </div>
            <div className="mt-8 flex justify-end">
              <button
                onClick={() => canNext && setStep(2)}
                disabled={!canNext}
                className="rounded-xl bg-indigo-500 px-6 py-3 font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                下一步
              </button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section>
            <h2 className="text-xl font-bold">你属于哪类用户？</h2>
            <p className="mt-1 text-sm text-slate-400">
              帮助系统更准确地理解你的需求
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {USER_TYPES.map((u) => (
                <button
                  key={u.id}
                  onClick={() => chooseUserType(u.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    userType === u.id
                      ? "border-indigo-400 bg-indigo-500/15"
                      : "border-white/10 bg-white/[0.03] hover:border-white/25"
                  }`}
                >
                  <span className="text-2xl">{u.icon}</span>
                  <span className="mt-2 block font-semibold">{u.label}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-400">
                    {u.description}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-8 flex items-center justify-between">
              <button
                onClick={() => setStep(1)}
                className="rounded-xl px-5 py-3 text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
              >
                ← 上一步
              </button>
              <button
                onClick={() => canNext && setStep(3)}
                disabled={!canNext}
                className="rounded-xl bg-indigo-500 px-6 py-3 font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                下一步
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section>
            <h2 className="text-xl font-bold">你主要用它做什么？</h2>
            <p className="mt-1 text-sm text-slate-400">
              可以多选，选你真实会用到的事情就行
            </p>
            <div className="mt-6 space-y-6">
              {SCENARIO_CATEGORIES.map((category) => {
                const items = SCENARIOS.filter((s) => s.category === category);
                return (
                  <div key={category}>
                    <h3 className="mb-3 text-sm font-semibold text-indigo-300">
                      {category}
                    </h3>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {items.map((s: ScenarioInfo) => {
                        const active = scenarios.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            onClick={() => toggleScenario(s.id)}
                            className={`rounded-2xl border p-3 text-left transition ${
                              active
                                ? "border-indigo-400 bg-indigo-500/15"
                                : "border-white/10 bg-white/[0.03] hover:border-white/25"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span className="text-lg">{s.icon}</span>
                              <span className="text-sm font-semibold">{s.label}</span>
                            </span>
                            <span className="mt-1 block text-xs text-slate-400">
                              {s.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-white/10 bg-black/20 p-4">
              <button
                onClick={() => setAllowUsed((v) => !v)}
                aria-pressed={allowUsed}
                className={`mt-0.5 flex h-6 w-11 shrink-0 items-center rounded-full p-1 transition ${
                  allowUsed ? "bg-indigo-500" : "bg-white/15"
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-white transition ${
                    allowUsed ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
              <div>
                <p className="text-sm font-semibold">接受二手硬件</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  默认只推荐可新机购买的型号。打开后可以选二手参考价的型号，
                  同预算能买到更高档的硬件（价格以二手市场参考价为准）。
                </p>
              </div>
            </div>
            <div className="mt-8 flex items-center justify-between">
              <button
                onClick={() => setStep(2)}
                className="rounded-xl px-5 py-3 text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
              >
                ← 上一步
              </button>
              <button
                onClick={generate}
                disabled={!canNext || generating}
                className="rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-6 py-3 font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {generating ? "正在分析需求…" : "生成配置"}
              </button>
            </div>
          </section>
        )}
      </div>

      {/* 结果区 */}
      {result && (
        <div className="mt-8">
          <BuildResult
            result={result}
            onReset={resetAll}
            budget={budget ?? 0}
            userType={userType ?? "family_user"}
            scenarios={scenarios}
            allowUsed={allowUsed}
          />
        </div>
      )}
    </div>
  );
}
