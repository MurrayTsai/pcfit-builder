"use client";

import { useMemo, useState } from "react";
import {
  CPU_LADDER_ROWS,
  GPU_LADDER_ROWS,
  type LadderRow,
} from "@/data/components/ladder";

type CategoryTab = "cpu" | "gpu";
type MarketFilter = "all" | "new" | "used" | "estimated";
type RankLimit = 100 | 300 | "all";

const TIERS = [
  {
    key: "T0",
    label: "旗舰",
    badge: "bg-amber-400 text-amber-950",
    border: "border-amber-400/25",
    text: "text-amber-300",
    bar: "from-amber-400 to-yellow-300",
  },
  {
    key: "T1",
    label: "高端",
    badge: "bg-violet-400 text-violet-950",
    border: "border-violet-400/25",
    text: "text-violet-300",
    bar: "from-violet-400 to-indigo-300",
  },
  {
    key: "T2",
    label: "主流",
    badge: "bg-cyan-400 text-cyan-950",
    border: "border-cyan-400/25",
    text: "text-cyan-300",
    bar: "from-cyan-400 to-sky-300",
  },
  {
    key: "T3",
    label: "入门",
    badge: "bg-slate-400 text-slate-950",
    border: "border-slate-400/20",
    text: "text-slate-300",
    bar: "from-slate-400 to-slate-300",
  },
] as const;

type Tier = (typeof TIERS)[number];

function tierOf(rank: number, maxRank: number): Tier {
  const pct = (rank - 1) / Math.max(1, maxRank - 1);
  if (pct < 0.08) return TIERS[0];
  if (pct < 0.2) return TIERS[1];
  if (pct < 0.45) return TIERS[2];
  return TIERS[3];
}

function marketBadge(row: LadderRow): { text: string; cls: string } | null {
  if (row.estimated || row.priceMarket === "used_estimated") {
    return { text: "估算价", cls: "bg-sky-400/15 text-sky-300" };
  }
  if (row.priceMarket === "new_retail_reference") {
    return { text: "新品价", cls: "bg-emerald-400/15 text-emerald-300" };
  }
  if (row.priceMarket === "used_market_reference") {
    return { text: "二手价", cls: "bg-amber-400/15 text-amber-300" };
  }
  return null;
}

export default function Ladder() {
  const [tab, setTab] = useState<CategoryTab>("cpu");
  const [filter, setFilter] = useState<MarketFilter>("all");
  const [rankLimit, setRankLimit] = useState<RankLimit>(300);

  const rows = useMemo<LadderRow[]>(
    () => (tab === "cpu" ? CPU_LADDER_ROWS : GPU_LADDER_ROWS),
    [tab],
  );

  const pool = useMemo(() => {
    const filtered = rows.filter((r) => {
      if (filter === "new") return r.newEligible && !r.group;
      if (filter === "used") return r.usedEligible && !r.group && !r.estimated;
      if (filter === "estimated") return r.estimated;
      return true;
    });
    if (rankLimit === "all") return filtered;
    return filtered.filter((r) => r.rank <= rankLimit);
  }, [rows, filter, rankLimit]);

  const groups = useMemo(() => {
    const localMax = Math.max(1, ...pool.map((r) => r.rank));
    const map = new Map<string, LadderRow[]>();
    for (const row of pool) {
      const key = tierOf(row.rank, localMax).key;
      const list = map.get(key) ?? [];
      list.push(row);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.rank - b.rank);
    }
    return TIERS.map((tier) => ({ tier, items: map.get(tier.key) ?? [] })).filter(
      (g) => g.items.length > 0,
    );
  }, [pool]);

  const totalCount = rows.length;

  return (
    <div>
      {/* 分类切换 */}
      <div className="mx-auto flex max-w-sm gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5">
        {(["cpu", "gpu"] as CategoryTab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              tab === t
                ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/20"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {t === "cpu" ? `CPU 天梯（${CPU_LADDER_ROWS.length}）` : `GPU 天梯（${GPU_LADDER_ROWS.length}）`}
          </button>
        ))}
      </div>

      {/* 价格/资格筛选 */}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <div className="flex gap-1 rounded-xl bg-black/20 p-1">
          {(
            [
              ["all", "全部"],
              ["new", "只看新品"],
              ["used", "只看二手"],
              ["estimated", "只看估算"],
            ] as Array<[MarketFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-sm transition ${
                filter === key
                  ? "bg-white/10 font-semibold text-white"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 展示范围 */}
      <div className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-500">
        <span>展示范围：</span>
        {(
          [
            [100, "前 100"],
            [300, "前 300"],
            ["all", "全部"],
          ] as Array<[RankLimit, string]>
        ).map(([limit, label]) => (
          <button
            key={String(limit)}
            onClick={() => setRankLimit(limit)}
            className={`rounded-lg px-3 py-1 transition ${
              rankLimit === limit
                ? "bg-indigo-500/20 font-semibold text-indigo-200"
                : "hover:text-slate-300"
            }`}
          >
            {label}
          </button>
        ))}
        <span className="ml-2">共 {totalCount} 款，当前显示 {pool.length} 款</span>
      </div>

      {/* 天梯主体 */}
      <div className="mt-8">
        {groups.length === 0 && (
          <p className="py-10 text-center text-sm text-slate-500">
            当前筛选下没有型号
          </p>
        )}
        {groups.map(({ tier, items }, index) => (
          <div
            key={tier.key}
            style={{ paddingLeft: `${Math.min(index * 18, 72)}px` }}
            className="mt-4"
          >
            <div
              className={`rounded-2xl border ${tier.border} bg-white/[0.03] backdrop-blur-sm`}
            >
              <div className="flex items-center gap-3 border-b border-white/5 px-5 py-3">
                <span
                  className={`rounded-lg px-2.5 py-1 text-sm font-black ${tier.badge}`}
                >
                  {tier.key}
                </span>
                <span className={`font-bold ${tier.text}`}>{tier.label}</span>
                <span className="ml-auto text-xs text-slate-500">
                  {items.length} 款
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5 px-5 py-4">
                {items.map((item) => {
                  const market = marketBadge(item);
                  return (
                    <div
                      key={item.id}
                      className="min-w-[180px] flex-1 basis-44 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 transition hover:border-white/25"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5">
                          <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-xs font-bold text-indigo-200">
                            #{item.rank}
                          </span>
                          <span className="text-sm font-semibold leading-snug">
                            {item.model}
                          </span>
                        </span>
                      </div>
                      <div className="mt-1 truncate text-xs text-slate-500">
                        {item.brand} · {item.family} · {item.spec}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-200">
                          {item.price !== null
                            ? `¥${item.price.toLocaleString()}`
                            : "无价格"}
                        </span>
                        <span className="flex shrink-0 gap-1">
                          {market && (
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[11px] ${market.cls}`}
                            >
                              {market.text}
                            </span>
                          )}
                          {item.group && (
                            <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] text-slate-400">
                              组合
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/5">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${tier.bar}`}
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-8 text-center text-xs leading-relaxed text-slate-500">
        天梯排名来自数据源（global_rank，越小越靠前），仅表示排序、不代表性能差距。
        <br />
        价格区分：新品参考价 / 二手参考价 / 二手估算价（低置信度，仅作参考）。
        「组合」为多型号合并条目；估算价与组合型号不参与自动装机。
      </p>
    </div>
  );
}
