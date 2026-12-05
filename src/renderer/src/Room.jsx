import { useEffect, useRef, useState } from 'react'
import { Rnd } from 'react-rnd'
import { formatElapsed } from './time'

const SPRING = 'cubic-bezier(.3, 1.45, .5, 1)'
const MIN_RATIO = 0.24
const MAX_RATIO = 0.78
const MAGNET_RADIUS = 190

// 卡片墙
const CARD_W = 226
const CARD_H = 104
const CARD_GAP = 12
const CARD_PAD = 10
const POSITIONS_KEY = 'worknest:cardPositions'

function loadPositions() {
  try {
    const parsed = JSON.parse(localStorage.getItem(POSITIONS_KEY))
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function persistPositions(map) {
  localStorage.setItem(POSITIONS_KEY, JSON.stringify(map))
}

function defaultCardPosition(index) {
  return {
    x: CARD_PAD + (index % 2) * (CARD_W + CARD_GAP),
    y: CARD_PAD + Math.floor(index / 2) * (CARD_H + CARD_GAP)
  }
}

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

function WallCard({ item, onOpen, onRemove }) {
  const isFile = item.kind === 'file'
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-[#12151b] shadow-lg shadow-black/30">
      <div className="card-handle flex cursor-grab items-center gap-1.5 border-b border-white/[0.05] px-3 py-1.5 active:cursor-grabbing">
        <span
          className={`shrink-0 text-[9px] font-semibold tracking-wide ${
            isFile ? 'text-emerald-300/70' : 'text-sky-300/70'
          }`}
        >
          {isFile ? item.ext || '文件' : '↗'}
        </span>
        <span className="truncate text-[10px] text-white/30">
          {isFile ? '本地文件' : hostOf(item.url)}
        </span>
        <button
          onMouseDown={(event) => event.stopPropagation()}
          onClick={() => onRemove(item)}
          title="从本间资料移除"
          className="ml-auto flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[11px] leading-none text-white/25 hover:text-white"
        >
          ×
        </button>
      </div>

      <button onClick={() => onOpen(item)} className="flex-1 px-3 py-2 text-left">
        <span className="line-clamp-2 text-[13px] leading-snug text-white/85">{item.title}</span>
        {!isFile && item.tags?.length > 0 && (
          <span className="mt-1.5 block truncate text-[10px] text-white/25">
            {item.tags.join(' · ')}
          </span>
        )}
      </button>
    </div>
  )
}

function LibraryPicker({ existingUrls, onPick, onClose }) {
  const [items, setItems] = useState(null)
  const [added, setAdded] = useState(() => new Set())

  useEffect(() => {
    let alive = true
    window.worknest.library.list().then((list) => {
      if (alive) setItems(list)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function pick(item) {
    await onPick(item.id)
    setAdded((prev) => new Set(prev).add(item.id))
  }

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 px-8">
      <div className="flex max-h-[70%] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#12151b] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3">
          <span className="text-sm text-white/80">从资料库拿几条过来</span>
          <button onClick={onClose} className="text-xs text-white/40 hover:text-white">
            关闭
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {!items ? (
            <p className="px-3 py-6 text-xs text-white/30">读取中…</p>
          ) : items.length === 0 ? (
            <p className="px-3 py-6 text-xs text-white/30">
              资料库还是空的，先去「资料库」收几条链接。
            </p>
          ) : (
            items.map((item) => {
              const inRoom = existingUrls.has(item.url) || added.has(item.id)
              return (
                <button
                  key={item.id}
                  disabled={inRoom}
                  onClick={() => pick(item)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition enabled:hover:bg-white/[0.06] disabled:opacity-45"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-white/80">
                      {item.title || item.url}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-white/25">
                      {hostOf(item.url)}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] text-emerald-300/70">
                    {inRoom ? '已在' : '加入'}
                  </span>
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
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
  const [startDialog, setStartDialog] = useState(false)
  const [dndChoice, setDndChoice] = useState(
    () => localStorage.getItem('worknest:dndDefault') !== '0'
  )
  const [dndHint, setDndHint] = useState(null)
  const [resources, setResources] = useState(null)
  const [cardPositions, setCardPositions] = useState(loadPositions)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [ratio, setRatio] = useState(0.55)
  const [draggingDivider, setDraggingDivider] = useState(false)

  const toastTimer = useRef(null)
  const hintTimer = useRef(null)
  const splitRef = useRef(null)
  const dividerDrag = useRef(null)
  const gridRef = useRef(null)
  const tileRefs = useRef(new Map())
  const magnetRaf = useRef(0)

  const now = new Date()
  const { working, elapsedMs, dndRequested, start, stop } = work

  useEffect(
    () => () => {
      clearTimeout(toastTimer.current)
      clearTimeout(hintTimer.current)
    },
    []
  )

  useEffect(() => {
    let alive = true
    window.worknest.roomres.list().then((list) => {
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

  function showDndHint(kind, ms) {
    setDndHint(kind)
    clearTimeout(hintTimer.current)
    hintTimer.current = setTimeout(() => setDndHint(null), ms)
  }

  function handleWorkClick() {
    if (!working) {
      setStartDialog(true)
      return
    }
    const elapsed = stop()
    if (elapsed != null) showToast(`这次工作了 ${formatElapsed(elapsed)}`)
    if (dndRequested) showDndHint('end', 15000)
  }

  async function startNow() {
    localStorage.setItem('worknest:dndDefault', dndChoice ? '1' : '0')
    setStartDialog(false)
    start(dndChoice)
    if (dndChoice) {
      showDndHint('start', 12000)
      try {
        await window.worknest.dnd.openSettings()
      } catch {
        // 设置页打不开也不影响开始工作
      }
    }
  }

  async function pickFiles() {
    const next = await window.worknest.roomres.addFiles()
    setResources(next)
  }

  async function openResource(item) {
    try {
      await window.worknest.roomres.open(item)
    } catch (err) {
      showToast(`打不开：${err.message}`)
    }
  }

  async function removeResource(item) {
    const next = await window.worknest.roomres.remove(item.id)
    setResources(next)
    setCardPositions((prev) => {
      if (!(item.id in prev)) return prev
      const map = { ...prev }
      delete map[item.id]
      persistPositions(map)
      return map
    })
  }

  function handleCardDragStop(item, data) {
    setCardPositions((prev) => {
      const next = { ...prev, [item.id]: { x: data.x, y: data.y } }
      persistPositions(next)
      return next
    })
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

  const files = resources?.filter((item) => item.kind === 'file').length ?? 0
  const links = resources?.filter((item) => item.kind === 'link').length ?? 0

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#0b0d12]">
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

        <aside className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center justify-between gap-3 px-8">
            <div className="flex items-baseline gap-2">
              <h2 className="text-sm font-medium text-white/70">本间资料</h2>
              <span className="text-[11px] text-white/25">
                {resources ? `${files} 个文件 · ${links} 条链接` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={pickFiles}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-[11px] text-white/55 transition hover:border-white/25 hover:text-white/90"
              >
                选文件
              </button>
              <button
                onClick={() => setPickerOpen(true)}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-[11px] text-white/55 transition hover:border-white/25 hover:text-white/90"
              >
                从资料库
              </button>
            </div>
          </div>

          <div className="relative mt-3 min-h-0 flex-1 overflow-hidden">
            {resources === null ? null : resources.length === 0 ? (
              <div className="mx-8 mt-1 rounded-2xl border border-dashed border-white/10 p-6 text-center">
                <p className="text-xs leading-relaxed text-white/30">
                  这次要用的文件、参考链接，放这里
                  <br />
                  从电脑选，或者从资料库里拿
                </p>
                <div className="mt-3 flex justify-center gap-2">
                  <button
                    onClick={pickFiles}
                    className="rounded-lg border border-white/10 px-3 py-1.5 text-[11px] text-white/50 transition hover:border-white/25 hover:text-white/80"
                  >
                    选文件
                  </button>
                  <button
                    onClick={() => setPickerOpen(true)}
                    className="rounded-lg border border-white/10 px-3 py-1.5 text-[11px] text-white/50 transition hover:border-white/25 hover:text-white/80"
                  >
                    从资料库
                  </button>
                </div>
              </div>
            ) : (
              resources.map((item, index) => {
                const pos = cardPositions[item.id] ?? defaultCardPosition(index)
                return (
                  <Rnd
                    key={item.id}
                    default={{ x: pos.x, y: pos.y, width: CARD_W, height: CARD_H }}
                    bounds="parent"
                    dragHandleClassName="card-handle"
                    enableResizing={false}
                    onDragStop={(_event, data) => handleCardDragStop(item, data)}
                    className="z-10"
                  >
                    <WallCard item={item} onOpen={openResource} onRemove={removeResource} />
                  </Rnd>
                )
              })
            )}
          </div>
        </aside>
      </div>

      <footer className="relative mt-4 flex items-center justify-between border-t border-white/[0.04] px-12 py-4">
        <span className="text-[11px] text-white/25">
          {apps.length} 个 App · {resources ? resources.length : 0} 份本间资料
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
            <button
              onClick={() => window.worknest.dnd.openSettings()}
              title="点击打开系统通知设置。应用无法读取系统勿扰状态，这里显示的是本次工作是否引导开启。"
              className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-white/45 transition hover:border-white/30 hover:text-white/80"
            >
              {dndRequested ? '🌙 勿扰中' : '未开启'}
            </button>
          )}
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

      {startDialog && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 px-8">
          <div className="w-[380px] rounded-2xl border border-white/10 bg-[#12151b] p-5 shadow-2xl">
            <h3 className="text-sm font-medium text-white/85">开始工作</h3>
            <p className="mt-1 text-[11px] text-white/35">专注这段时间，把外面的声音关掉</p>

            <button
              onClick={() => setDndChoice((v) => !v)}
              className="mt-4 flex w-full items-center justify-between rounded-xl border border-white/[0.08] px-3 py-2.5 transition hover:border-white/20"
            >
              <span className="text-xs text-white/75">开启勿扰通知</span>
              <span
                className={`h-5 w-9 rounded-full p-0.5 transition ${
                  dndChoice ? 'bg-emerald-400' : 'bg-white/15'
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white transition ${
                    dndChoice ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>

            <p className="mt-2.5 text-[10px] leading-relaxed text-white/25">
              开启后会打开系统通知设置，需要你手动打开页面顶部的「勿扰」开关。
              微信的提示音不在系统设置里，要在微信自己的设置中单独关闭。
            </p>

            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setStartDialog(false)}
                className="rounded-lg border border-white/10 px-4 py-1.5 text-xs text-white/50 transition hover:border-white/25 hover:text-white/80"
              >
                取消
              </button>
              <button
                onClick={startNow}
                className="rounded-lg bg-emerald-400 px-4 py-1.5 text-xs font-medium text-black transition hover:bg-emerald-300"
              >
                开始
              </button>
            </div>
          </div>
        </div>
      )}

      {dndHint && (
        <div className="absolute bottom-28 left-1/2 z-20 w-[420px] -translate-x-1/2 rounded-2xl border border-emerald-400/20 bg-[#12151b]/95 p-4 shadow-2xl">
          {dndHint === 'start' ? (
            <>
              <p className="text-xs text-white/85">系统通知设置已打开</p>
              <ol className="mt-2 space-y-1 text-[11px] leading-relaxed text-white/45">
                <li>1. 打开页面顶部的「勿扰」开关</li>
                <li>2. 微信的提示音要在微信设置里单独关闭</li>
              </ol>
            </>
          ) : (
            <>
              <p className="text-xs text-white/85">这次工作结束了</p>
              <p className="mt-1 text-[11px] leading-relaxed text-white/45">
                如果刚才是跟着这次工作打开的勿扰，记得关掉。应用只能把你带到设置页，不会替你改系统开关。
              </p>
            </>
          )}
          <div className="mt-3 flex justify-end gap-2">
            {dndHint === 'end' && (
              <button
                onClick={() => window.worknest.dnd.openSettings()}
                className="rounded-lg border border-white/10 px-3 py-1.5 text-[11px] text-white/55 transition hover:border-white/25 hover:text-white"
              >
                打开设置
              </button>
            )}
            <button
              onClick={() => setDndHint(null)}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-[11px] text-white/55 transition hover:border-white/25 hover:text-white"
            >
              知道了
            </button>
          </div>
        </div>
      )}

      {pickerOpen && (
        <LibraryPicker
          existingUrls={new Set((resources ?? []).map((item) => item.url).filter(Boolean))}
          onClose={() => setPickerOpen(false)}
          onPick={async (id) => {
            const next = await window.worknest.roomres.addFromLibrary([id])
            setResources(next)
          }}
        />
      )}
    </div>
  )
}
