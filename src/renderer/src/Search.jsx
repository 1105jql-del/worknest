import { useEffect, useRef, useState } from 'react'
import { formatElapsed } from './time'

export default function Search({ onBack, work }) {
  const [platforms, setPlatforms] = useState([])
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(new Set(['bilibili', 'zhihu']))
  const [toast, setToast] = useState(null)
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newTemplate, setNewTemplate] = useState('')
  const [formError, setFormError] = useState('')
  const toastTimer = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    window.worknest.search.platforms().then(setPlatforms)
    return () => clearTimeout(toastTimer.current)
  }, [])

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBack])

  function showToast(text) {
    setToast(text)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2600)
  }

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function savePlatform() {
    setFormError('')
    try {
      const list = await window.worknest.search.addPlatform({
        name: newName,
        template: newTemplate
      })
      setPlatforms(list)
      const created = list.find((p) => p.custom && p.name === newName.trim())
      if (created) setSelected((prev) => new Set(prev).add(created.id))
      setAdding(false)
      setNewName('')
      setNewTemplate('')
    } catch (err) {
      setFormError(String(err?.message ?? err).split(': ').pop())
    }
  }

  async function removePlatform(id) {
    const list = await window.worknest.search.removePlatform(id)
    setPlatforms(list)
    setSelected((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  async function run() {
    const q = query.trim()
    if (!q) {
      showToast('先写一个要找的问题')
      inputRef.current?.focus()
      return
    }
    if (selected.size === 0 || busy) {
      if (selected.size === 0) showToast('至少选一个平台')
      return
    }
    setBusy(true)
    try {
      const opened = await window.worknest.search.open([...selected], q)
      const names = platforms.filter((p) => opened.includes(p.id)).map((p) => p.name)
      showToast(`已在浏览器打开 ${names.join('、')}`)
      // 让桌宠头顶的气泡记住「这次来找什么」
      window.worknest.search.announce(q)
    } catch (err) {
      showToast(`打开失败：${err.message}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#0b0d12]">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-1/4 h-[560px] w-[560px] rounded-full bg-sky-500/[0.07] blur-3xl" />
        <div className="absolute -right-40 bottom-0 h-[620px] w-[620px] rounded-full bg-indigo-500/[0.07] blur-3xl" />
      </div>

      <header className="relative flex items-center justify-between px-12 pt-8">
        <button
          onClick={onBack}
          className="text-xs text-white/35 transition hover:text-white/70"
        >
          ← 回到工作间
        </button>

        {work?.working && (
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              工作中 {formatElapsed(work.elapsedMs)}
            </span>
            <button
              onClick={() => {
                const elapsed = work.stop()
                if (elapsed != null) showToast(`这次工作了 ${formatElapsed(elapsed)}`)
              }}
              className="rounded-xl border border-white/15 bg-white/[0.06] px-4 py-1.5 text-xs text-white/70 transition hover:border-white/30 hover:text-white"
            >
              结束工作
            </button>
          </div>
        )}
      </header>

      <main className="relative flex flex-1 flex-col justify-center px-12 pb-16">
        <div className="mx-auto w-full max-w-3xl">
          <p className="text-xs uppercase tracking-[0.25em] text-white/30">出门走走</p>
          <h1 className="mt-3 text-3xl font-semibold text-white/90">这次要找什么？</h1>
          <p className="mt-2 text-sm text-white/35">
            选好平台，按回车——直接在浏览器里落到搜索结果页，不经过首页推荐流。
          </p>

          <div className="mt-8 flex items-center gap-3">
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) run()
              }}
              placeholder="写下一个问题，比如：怎么把 Vite 项目打包成 exe"
              className="h-14 flex-1 rounded-2xl border border-white/10 bg-white/[0.04] px-5 text-base text-white/90 outline-none transition placeholder:text-white/20 focus:border-emerald-400/40 focus:bg-white/[0.06]"
            />
            <button
              onClick={run}
              disabled={busy}
              className="h-14 rounded-2xl bg-emerald-400 px-7 text-sm font-medium text-black transition enabled:hover:bg-emerald-300 disabled:opacity-60"
            >
              {busy ? '正在打开…' : '搜索'}
            </button>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs text-white/30">平台</span>
            {platforms.map((p) => {
              const on = selected.has(p.id)
              return (
                <span key={p.id} className="group/platform relative">
                  <button
                    onClick={() => toggle(p.id)}
                    title={p.needLogin ? '网页版可能要求先登录' : ''}
                    className={`rounded-full border py-1.5 pl-4 text-sm transition ${
                      p.custom ? 'pr-7' : 'pr-4'
                    } ${
                      on
                        ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-300'
                        : 'border-white/10 text-white/45 hover:border-white/25 hover:text-white/80'
                    }`}
                  >
                    {p.name}
                    {p.needLogin && (
                      <span className="ml-1 text-[10px] text-white/25">需登录</span>
                    )}
                  </button>
                  {p.custom && (
                    <button
                      onClick={() => removePlatform(p.id)}
                      title="删除这个平台"
                      className="absolute right-1.5 top-1/2 hidden h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full text-[11px] text-white/30 hover:text-white group-hover/platform:flex"
                    >
                      ×
                    </button>
                  )}
                </span>
              )
            })}

            <button
              onClick={() => {
                setAdding((v) => !v)
                setFormError('')
              }}
              className="rounded-full border border-dashed border-white/15 px-3 py-1.5 text-xs text-white/35 transition hover:border-white/30 hover:text-white/70"
            >
              ＋ 添加平台
            </button>
          </div>

          {adding && (
            <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="平台名，如 掘金"
                  className="h-9 w-36 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs text-white/80 outline-none placeholder:text-white/20 focus:border-emerald-400/40"
                />
                <input
                  value={newTemplate}
                  onChange={(e) => setNewTemplate(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) savePlatform()
                  }}
                  placeholder="搜索地址，用 {q} 代表问题，如 https://juejin.cn/search?query={q}"
                  className="h-9 flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs text-white/80 outline-none placeholder:text-white/20 focus:border-emerald-400/40"
                />
                <button
                  onClick={savePlatform}
                  className="h-9 rounded-lg bg-emerald-400 px-4 text-xs font-medium text-black transition hover:bg-emerald-300"
                >
                  保存
                </button>
              </div>
              {formError ? (
                <p className="mt-2 text-[11px] text-amber-300/80">{formError}</p>
              ) : (
                <p className="mt-2 text-[11px] text-white/25">
                  在目标站点随便搜一次，把地址栏里的关键词换成 {'{q}'} 即可。
                </p>
              )}
            </div>
          )}

          <p className="mt-6 text-[11px] text-white/20">
            回车后会在系统默认浏览器打开。想看到登录后的内容，请先在浏览器里登录 B 站 / 知乎 / 抖音 / 小红书。
          </p>
        </div>
      </main>

      <div
        className={`pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-[#171a21]/95 px-4 py-2 text-xs text-white/70 shadow-xl transition duration-300 ${
          toast ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`}
      >
        {toast}
      </div>
    </div>
  )
}
