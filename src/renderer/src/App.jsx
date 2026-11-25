const env = window.worknest?.versions

export default function App() {
  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-hidden bg-[#0b0d12]">
      {/* 背景：一点点"外面的浪潮" */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-1/3 h-[520px] w-[520px] rounded-full bg-sky-500/10 blur-3xl" />
        <div className="absolute -right-40 bottom-0 h-[620px] w-[620px] rounded-full bg-indigo-500/10 blur-3xl" />
      </div>

      <main className="relative flex flex-col items-center gap-6 text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-[28px] border border-white/10 bg-white/5 text-5xl shadow-2xl shadow-black/40">
          🐚
        </div>

        <div>
          <h1 className="text-3xl font-semibold tracking-wide">工作间</h1>
          <p className="mt-2 text-sm text-white/50">
            外面的浪潮留在门外，这里只有你要用的东西
          </p>
        </div>

        <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
          骨架已跑通 · 窗口正常
        </span>

        {env && (
          <p className="text-[11px] text-white/25">
            Electron {env.electron} · Chrome {env.chrome} · Node {env.node}
          </p>
        )}
      </main>
    </div>
  )
}
