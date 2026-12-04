import { useEffect, useRef, useState } from 'react'
import { formatElapsed } from './time'

const SPRING = 'cubic-bezier(.3, 1.45, .5, 1)'
const MIN_RATIO = 0.24
const MAX_RATIO = 0.78
const MAGNET_RADIUS = 190

function greeting(hour) {
  if (hour < 6) return '夜深了'
  if (hour < 12) return '早上好'
  if (hour < 18) return '下午好'
  return '晚上好'
}

function hostOf(url) {
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return url
  }
}

function AppTile({ item, onClick, onRemove }) {
  return (
    <div className="group relative">
      <button
        onClick={() => onClick(item)}
        className="relative flex w-full flex-col items-center gap-3 overflow-hidden rounded-2xl border border-white/5 bg-white/[0.03] px-3 pb-3 pt-5 transition-colors hover:border-white/15 hover:bg-white/[0.07]"
        style={{
          boxShadow:
            '0 10px 28px rgba(0,0,0,.28), 0 0 calc(6px + var(--mg, 0) * 36px) rgba(110,231,183, calc(var(--mg, 0) * .32))'
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: 'calc(var(--mg, 0) * .95)',
            background:
              'radial-gradient(120px circle at 50% 35%, rgba(110,231,183,.20), transparent 70%)'
          }}
        />
        <div className="relative flex h-14 w-14 items-center justify-center">
          {item.icon ? (
            <img src={item.icon} alt="" className="h-12 w-12 object-contain" draggable={false} />
          ) : (
            <span className="text-2xl text-white/30">{item.name.slice(0, 1)}</span>
          )}
        </div>
        <span className="relative line-clamp-1 w-full text-center text-xs text-white/70">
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

function ResourceCard({ item, onOpen }) {
  return (
    <button
      onClick={() => onOpen(item)}
      className="group/card w-full rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4 text-left transition hover:border-emerald-300/25 hover:bg-white/[0.05]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm text-white/85">{item.title || item.url}</p>
          <p className="mt-1 truncate text-[11px] text-white/25">{hostOf(item.url)}</p>
        </div>
        <span className="shrink-0 text-[11px] text-white/15 transition group-hover/card:text-emerald-300/70">
          打开 →
        </span>
      </div>
      {item.tags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {item.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-white/40">
              {tag}
            </span>
          ))}
        </div>
      )}
    </button>
  )
}

export default function Room({
  apps,
  onChanged,
  onOpenPicker,
  onOpenSearch,
  onOpenLibrary,
  work
}) {
  const [toast, setToast] = useState(null)
  const [resources, setResources] = useState(null)
  const [ratio, setRatio] = useState(0.55)
  const [draggingDivider, setDraggingDivider] = useState(false)

  const toastTimer = useRef(null)
  const splitRef = useRef(null)
  const dividerDrag = useRef(null)
  const gridRef = useRef(null)
  const tileRefs = useRef(new Map())
  const magnetRaf = useRef(0)

  const now = new Date()
  const { working, elapsedMs, onToggleWork } = work

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  useEffect(() => {
    let alive = true
    window.worknest.library.list().then((list) => {
      if (alive) setResources(list)
    })
    return () => {
      alive = false
    }
  }, [])

  function showToast(text) {
    setToast(text)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2200)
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

  function handleWorkClick() {
    const elapsed = onToggleWork()
    if (elapsed != null) showToast(`这次工作了 ${formatElapsed(elapsed)}`)
    else showToast('进入工作模式')
  }

  /* ---------- 分隔条：拖动 + 越界回弹 ---------- */

  function onDividerDown(event) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dividerDrag.current = { rect: splitRef.current.getBoundingClientRect() }
    setDraggingDivider(true)
  }

  function onDividerMove(event) {
    const drag = dividerDrag.current
    if (!drag) return
    let next = (event.clientX - drag.rect.left) / drag.rect.width
    // 越界时加阻尼，松手后会弹回边界
    if (next < MIN_RATIO) next = MIN_RATIO - (MIN_RATIO - next) * 0.35
    if (next > MAX_RATIO) next = MAX_RATIO + (next - MAX_RATIO) * 0.35
    setRatio(next)
  }

  function onDividerUp() {
    if (!dividerDrag.current) return
    dividerDrag.current = null
    setDraggingDivider(false)
    setRatio((current) => Math.min(MAX_RATIO, Math.max(MIN_RATIO, current)))
  }

  /* ---------- 图标磁吸 ---------- */

  function resetTile(el) {
    el.style.setProperty('--mx', '0px')
    el.style.setProperty('--my', '0px')
    el.style.setProperty('--mg', '0')
  }

  function applyMagnet(clientX, clientY) {
    const grid = gridRef.current
    if (!grid) return
    const gridRect = grid.getBoundingClientRect()
    const px = clientX - gridRect.left
    const py = clientY - gridRect.top

    tileRefs.current.forEach((el) => {
      if (!el) return
      const rect = el.getBoundingClientRect()
      const cx = rect.left - gridRect.left + rect.width / 2
      const cy = rect.top - gridRect.top + rect.height / 2
      const dx = px - cx
      const dy = py - cy
      const dist = Math.hypot(dx, dy)
      if (dist >= MAGNET_RADIUS) {
        resetTile(el)
        return
      }
      const pull = 1 - dist / MAGNET_RADIUS
      const strength = pull * pull * 12
      el.style.setProperty('--mx', `${(dx / (dist || 1)) * strength}px`)
      el.style.setProperty('--my', `${(dy / (dist || 1)) * strength}px`)
      el.style.setProperty('--mg', pull.toFixed(3))
    })
  }

  function onGridMove(event) {
    const { clientX, clientY } = event
    if (magnetRaf.current) return
    magnetRaf.current = requestAnimationFrame(() => {
      magnetRaf.current = 0
      applyMagnet(clientX, clientY)
    })
  }

  function onGridLeave() {
    tileRefs.current.forEach((el) => el && resetTile(el))
  }

  function registerTile(key) {
    return (el) => {
      if (el) tileRefs.current.set(key, el)
      else tileRefs.current.delete(key)
    }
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

          <button
            onClick={onOpenLibrary}
            className="rounded-xl border border-white/10 px-4 py-2 text-xs text-white/50 transition hover:border-white/25 hover:text-white/90"
          >
            资料库
          </button>
        </div>
      </header>

      {/* 左右两栏 */}
      <div ref={splitRef} className="relative mt-8 flex min-h-0 flex-1">
        <section
          className="flex min-w-0 flex-col"
          style={{
            width: `${ratio * 100}%`,
            transition: draggingDivider ? 'none' : `width 450ms ${SPRING}`
          }}
        >
          <div
            ref={gridRef}
            onPointerMove={onGridMove}
            onPointerLeave={onGridLeave}
            className="min-h-0 flex-1 overflow-y-auto px-12 pb-6"
          >
            <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-4">
              {apps.map((item) => (
                <div
                  key={item.path}
                  ref={registerTile(item.path)}
                  style={{
                    transform: 'translate(var(--mx, 0px), var(--my, 0px))',
                    transition: `transform 450ms ${SPRING}`
                  }}
                >
                  <AppTile item={item} onClick={launch} onRemove={remove} />
                </div>
              ))}

              <div
                ref={registerTile('__add__')}
                style={{
                  transform: 'translate(var(--mx, 0px), var(--my, 0px))',
                  transition: `transform 450ms ${SPRING}`
                }}
              >
                <button
                  onClick={onOpenPicker}
                  className="flex min-h-[124px] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/10 text-white/25 transition hover:border-white/25 hover:text-white/60"
                >
                  <span className="text-2xl font-light">+</span>
                  <span className="text-[11px]">添加 App</span>
                </button>
              </div>
            </div>

            {apps.length === 0 && (
              <p className="mt-6 text-sm text-white/30">
                工作间还是空的，点「添加 App」放点东西进来。
              </p>
            )}
          </div>
        </section>

        {/* 分隔条 */}
        <div
          onPointerDown={onDividerDown}
          onPointerMove={onDividerMove}
          onPointerUp={onDividerUp}
          onPointerCancel={onDividerUp}
          className="group relative z-10 -mx-1.5 w-3 shrink-0 cursor-col-resize touch-none"
        >
          <span
            className={`absolute inset-y-3 left-1/2 w-px -translate-x-1/2 transition-colors ${
              draggingDivider ? 'bg-emerald-400/50' : 'bg-white/[0.06] group-hover:bg-white/25'
            }`}
          />
          <span
            className={`absolute left-1/2 top-1/2 flex h-11 w-3.5 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1 rounded-full border border-white/10 bg-[#12151b] transition-opacity ${
              draggingDivider ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <span className="h-[3px] w-[3px] rounded-full bg-white/50" />
            <span className="h-[3px] w-[3px] rounded-full bg-white/50" />
            <span className="h-[3px] w-[3px] rounded-full bg-white/50" />
          </span>
        </div>

        {/* 右栏：资料卡片 */}
        <aside className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center justify-between px-8">
            <div className="flex items-baseline gap-2">
              <h2 className="text-sm font-medium text-white/70">资料</h2>
              <span className="text-[11px] text-white/25">
                {resources ? `${resources.length} 条` : ''}
              </span>
            </div>
            <button
              onClick={onOpenLibrary}
              className="text-[11px] text-white/30 transition hover:text-white/70"
            >
              管理资料库 →
            </button>
          </div>

          <div className="mt-3 min-h-0 flex-1 space-y-2.5 overflow-y-auto px-8 pb-6">
            {resources === null ? null : resources.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center">
                <p className="text-xs text-white/30">这里会摆着你随手丢进来的链接</p>
                <button
                  onClick={onOpenLibrary}
                  className="mt-3 rounded-lg border border-white/10 px-3 py-1.5 text-[11px] text-white/50 transition hover:border-white/25 hover:text-white/80"
                >
                  去收一条进来
                </button>
              </div>
            ) : (
              resources.map((item) => (
                <ResourceCard
                  key={item.id}
                  item={item}
                  onOpen={(res) => window.worknest.library.open(res.url)}
                />
              ))
            )}
          </div>
        </aside>
      </div>

      <footer className="relative mt-4 flex items-center justify-between border-t border-white/[0.04] px-12 py-4">
        <span className="text-[11px] text-white/25">
          {apps.length} 个 App · {resources ? resources.length : 0} 条资料
        </span>

        <div className="flex items-center gap-3">
          <button
            onClick={onOpenSearch}
            title="出门搜索"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/45 transition hover:border-white/30 hover:text-white"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 12h13M13 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {working && (
            <span className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              工作中 {formatElapsed(elapsedMs)}
            </span>
          )}
          <button
            onClick={handleWorkClick}
            className={`rounded-xl px-5 py-2 text-sm font-medium transition ${
              working
                ? 'border border-white/15 bg-white/[0.06] text-white/80 hover:border-white/30 hover:text-white'
                : 'bg-emerald-400 text-black hover:bg-emerald-300'
            }`}
          >
            {working ? '结束工作' : '工作模式'}
          </button>
        </div>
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
