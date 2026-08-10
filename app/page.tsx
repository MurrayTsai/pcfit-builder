import Link from "next/link";
import Wizard from "@/components/Wizard";

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* 背景光晕 */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute right-0 top-1/3 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-fuchsia-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-5xl px-4 pb-24 pt-14 sm:pt-20">
        <div className="mb-8 flex justify-end gap-2">
          <Link
            href="/ladder"
            className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-300 transition hover:border-indigo-400/40 hover:text-indigo-200"
          >
            CPU / GPU 天梯榜 ↗
          </Link>
          <Link
            href="/builds"
            className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-300 transition hover:border-indigo-400/40 hover:text-indigo-200"
          >
            配置方案库 ↗
          </Link>
        </div>
        <header className="mb-10 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-3xl shadow-lg shadow-indigo-500/30">
            🖥️
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            PCFit装机助手
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-slate-400">
            不懂 CPU、显卡、主板也没关系。告诉我你的预算和用途，
            <span className="text-slate-200">30 秒生成一套兼容、够用、不浪费钱的配置。</span>
          </p>
        </header>

        <Wizard />

        <footer className="mt-16 text-center text-xs text-slate-600">
          参考价格与配件库为演示数据，实际购买请以市场行情为准
        </footer>
      </div>
    </main>
  );
}
