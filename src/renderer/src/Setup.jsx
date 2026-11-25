import { useEffect, useMemo, useState } from 'react'

function Tile({ item, selected, onToggle }) {
  return (
    <button
      onClick={() => onToggle(item.path)}
      className={`group relative flex flex-col items-center gap-2 rounded-2xl border p-3 transition ${
        selected
          ? 'border-emerald-400/50 bg-emerald-400/10'
          : 'border-white/5 bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.06]'
      }`}
    >
      <div className="flex h-12 w-12 items-center justify-center">
        {item.icon ? (
          <img src={item.icon} alt="" className="h-10 w-10 object-contain" draggable={false} />
        ) : (
          <span className="text-lg text-white/40">{item.name.slice(0, 1)}</span>
        )}
      </div>
      <span className="line-clamp-2 w-full text-center text-[11px] leading-tight text-white/70">
        {item.name}
      </span>
      {selected && (
        <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 text-[10px] font-bold text-black">
          ✓
        </span>
      )}
    </button>
  )
}

export default function Setup({ onDone }) {
  const [candidates, setCandidates] = useState(null)
  const [selected, setSelected] = useState(new Set())
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let alive = true
    window.worknest.apps.candidates().then((list) => {
      if (alive) setCandidates(list)
    })
    return () => {
      alive = false
    }
  }, [])

  const filtered = useMemo(() => {
    if (!candidates) return []
    const q = query.trim().toLowerCase()
    if (!q) return candidates
    return candidates.filter((c) => c.name.toLowerCase().includes(q))
  }, [candidates, query])

  function toggle(path) {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(path) ? next.delete(path) : next.add(path)
      return next
    })
  }

  async function addFromDisk() {
    const item = await window.worknest.apps.add()
    if (!item) return
    setCandidates((prev) => {
      const list = prev || []
      if (list.some((c) => c.path === item.path)) return list
      return [item, ...list]
    })
    setSelected((prev) => new Set(prev).add(item.path))
  }

  async function enter() {
    if (selected.size === 0 || saving) return
    setSaving(true)
    await window.worknest.apps.save([...selected])
    await onDone()
  }

  return (
    <div className="flex h-full flex-col bg-[#0b0d12]">
      <header className="px-10 pt-9">
        <h1 className="text-xl font-semibold text-white/90">先把要用的 App 挑出来</h1>
        <p className="mt-1.5 text-sm text-white/40">
          工作间里只放这些。以后不用在开始菜单里翻，也看不到别的程序。
        </p>
        <div className="mt-5 flex items-center gap-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索应用…"
            className="w-56 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm text-white/80 outline-none placeholder:text-white/25 focus:border-emerald-400/40"
          />
          <button
            onClick={addFromDisk}
            className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/60 hover:border-white/25 hover:text-white/90"
          >
            + 从电脑里选一个
          </button>
        </div>
      </header>

      <main className="mt-6 flex-1 overflow-y-auto px-10 pb-6">
        {!candidates ? (
          <p className="mt-10 text-sm text-white/35">正在整理你的开始菜单…</p>
        ) : filtered.length === 0 ? (
          <p className="mt-10 text-sm text-white/35">
            没找到匹配的应用。可以点右上角「从电脑里选一个」手动添加。
          </p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-3">
            {filtered.map((item) => (
              <Tile
                key={item.path}
                item={item}
                selected={selected.has(item.path)}
                onToggle={toggle}
              />
            ))}
          </div>
        )}
      </main>

      <footer className="flex items-center justify-between border-t border-white/5 px-10 py-4">
        <span className="text-xs text-white/35">
          已选 {selected.size} 个 · 之后还能再改
        </span>
        <button
          onClick={enter}
          disabled={selected.size === 0 || saving}
          className="rounded-xl bg-emerald-400 px-6 py-2 text-sm font-medium text-black transition enabled:hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30"
        >
          {saving ? '正在进入…' : '进入工作间'}
        </button>
      </footer>
    </div>
  )
}
