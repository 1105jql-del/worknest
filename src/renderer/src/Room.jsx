import { useEffect, useRef, useState } from 'react'

function greeting(hour) {
  if (hour < 6) return '夜深了'
  if (hour < 12) return '早上好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

function AppTile({ item, onClick, onRemove }) {
  return (
    <div className="group relative">
      <button
        onClick={() => onClick(item)}
        className="flex w-full flex-col items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.03] px-3 pb-3 pt-5 transition hover:-translate-y-0.5 hover:border-white/15 hover:bg-white/[0.07] active:translate-y-0"
      >
        <div className="flex h-14 w-14 items-center justify-center">
          {item.icon ? (
            <img src={item.icon} alt="" className="h-12 w-12 object-contain" draggable={false} />
          ) : (
            <span className="text-2xl text-white/30">{item.name.slice(0, 1)}</span>
          )}
        </div>
        <span className="line-clamp-1 w-full text-center text-xs text-white/70">
          {item.name}
        </span>
      </button>

      <button
        onClick={(e) => {
          e.stopPropagation()
          onRemove(item)
        }}
        title="移出工作间"
        className="absolute -right-1.5 -top-1.5 hidden h-5 w-5 items-center justify-center rounded-full border border-white/10 bg-[#1a1d24] text-[10px] text-white/50 hover:border-white/30 hover:text-white group-hover:flex"
      >
        ×
      </button>
    </div>
  )
}

export default function Room({ apps, onChanged }) {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)
  const now = new Date()

  useEffect(() => () => clearTimeout(timer.current), [])

  function showToast(text) {
    setToast(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(null), 2200)
  }

  async function launch(item) {
    try {
      await window.worknest.apps.launch(item.path)
      showToast(`正在打开 ${item.name}`)
    } catch (err) {
      showToast(`打不开 ${item.name}：${err.message}`)
    }
  }

  async function remove(item) {
    const next = apps.filter((a) => a.path !== item.path).map((a) => a.path)
    await window.worknest.apps.save(next)
    await onChanged()
    showToast(`已把 ${item.name} 移出工作间`)
  }

  async function add() {
    const item = await window.worknest.apps.add()
    if (!item) return
    if (apps.some((a) => a.path === item.path)) {
      showToast(`${item.name} 已经在工作间里了`)
      return
    }
    await window.worknest.apps.save([...apps.map((a) => a.path), item.path])
    await onChanged()
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#0b0d12]">
      {/* 背景 */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-1/4 h-[560px] w-[560px] rounded-full bg-sky-500/[0.07] blur-3xl" />
        <div className="absolute -right-40 bottom-0 h-[620px] w-[620px] rounded-full bg-indigo-500/[0.07] blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/40 to-transparent" />
      </div>

      <header className="relative px-12 pt-10">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-white/30">
              {new Intl.DateTimeFormat('zh-CN', {
                month: 'long',
                day: 'numeric',
                weekday: 'long'
              }).format(now)}
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-white/90">
              {greeting(now.getHours())}，这里是你的工作间
            </h1>
            <p className="mt-1.5 text-sm text-white/35">
              外面的浪潮留在门外，这里只有你要用的东西
            </p>
          </div>
        </div>
      </header>

      <main className="relative flex-1 overflow-y-auto px-12 py-10">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-4">
          {apps.map((item) => (
            <AppTile key={item.path} item={item} onClick={launch} onRemove={remove} />
          ))}

          <button
            onClick={add}
            className="flex min-h-[128px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/10 text-white/25 transition hover:border-white/25 hover:text-white/60"
          >
            <span className="text-2xl font-light">+</span>
            <span className="text-[11px]">添加 App</span>
          </button>
        </div>

        {apps.length === 0 && (
          <p className="mt-8 text-sm text-white/30">工作间还是空的，点「添加 App」放点东西进来。</p>
        )}
      </main>

      <footer className="relative flex items-center justify-between border-t border-white/[0.04] px-12 py-4">
        <span className="text-[11px] text-white/25">
          {apps.length} 个 App · 点击打开
        </span>
        <span className="text-[11px] text-white/20">工作间 · v0.1</span>
      </footer>

      <div
        className={`pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#171a21]/95 px-4 py-2 text-xs text-white/70 shadow-xl transition duration-300 ${
          toast ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`}
      >
        {toast}
      </div>
    </div>
  )
}
