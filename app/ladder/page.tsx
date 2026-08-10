import Link from "next/link";
import Ladder from "@/components/Ladder";

export const metadata = {
  title: "CPU / GPU 天梯榜 - PCFit装机助手",
  description: "按性能从高到低查看 CPU 与显卡天梯，选购前先看一眼。",
};

export default function LadderPage() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 left-1/2 h-80 w-[38rem] -translate-x-1/2 rounded-full bg-indigo-600/15 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-4xl px-4 pb-24 pt-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-300 transition hover:border-indigo-400/40 hover:text-indigo-200"
        >
          ← 返回 PCFit装机助手
        </Link>

        <header className="mt-8 text-center">
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            硬件天梯榜
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-400">
            把 CPU 和显卡按性能从高到低排成阶梯，越靠上越强。
            <br />
            换性能口径（游戏 / 办公创作 / AI）可以看到不同的排名。
          </p>
        </header>

        <div className="mt-8">
          <Ladder />
        </div>

        <footer className="mt-16 text-center text-xs text-slate-600">
          参考价格与配件库为演示数据，实际购买请以市场行情为准
        </footer>
      </div>
    </main>
  );
}
