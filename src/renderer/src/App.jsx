import { useCallback, useEffect, useRef, useState } from 'react'
import Room from './Room'
import Setup from './Setup'
import Search from './Search'
import Library from './Library'

const ONE_HOUR = 60 * 60 * 1000

export default function App() {
  const [view, setView] = useState('room')
  const [state, setState] = useState({ loading: true, configured: false, apps: [] })

  // 工作模式放在顶层：属于整个应用，不随页面切换而中断
  const [startedAt, setStartedAt] = useState(null)
  const [dndRequested, setDndRequested] = useState(false)
  const [tick, setTick] = useState(Date.now())
  const working = startedAt !== null
  const checkinShownRef = useRef(false)
  // 演示模式下 10 秒就触发，正式版一小时
  const [checkinAfterMs, setCheckinAfterMs] = useState(ONE_HOUR)

  useEffect(() => {
    window.worknest?.flags?.().then((flags) => {
      if (flags?.demo) setCheckinAfterMs(10000)
    })
  }, [])

  // 工作满一小时，桌宠旁边弹出一次互动气泡（每个会话只弹一次）
  useEffect(() => {
    if (!working) return
    if (tick - startedAt < checkinAfterMs) return
    if (checkinShownRef.current) return
    checkinShownRef.current = true
    window.worknest?.checkin?.show()
  }, [working, tick, startedAt, checkinAfterMs])

  useEffect(() => {
    if (!working) return
    setTick(Date.now())
    const id = setInterval(() => setTick(Date.now()), 1000)
    return () => clearInterval(id)
  }, [working])

  // 通知主进程（进而通知桌宠窗口）当前是否在工作
  useEffect(() => {
    window.worknest?.work?.set(working)
  }, [working])

  // 开始：withDnd 表示本次是否引导用户打开系统勿扰
  function startWork(withDnd) {
    checkinShownRef.current = false
    setStartedAt(Date.now())
    setTick(Date.now())
    setDndRequested(Boolean(withDnd))
  }

  // 结束：返回本次时长
  function stopWork() {
    if (!startedAt) return null
    const elapsed = Date.now() - startedAt
    checkinShownRef.current = false
    window.worknest?.checkin?.hide()
    setStartedAt(null)
    setDndRequested(false)
    return elapsed
  }

  const work = {
    working,
    elapsedMs: working ? tick - startedAt : 0,
    dndRequested,
    start: startWork,
    stop: stopWork
  }

  const refresh = useCallback(async () => {
    const result = await window.worknest.apps.list()
    setState({ loading: false, ...result })
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  if (state.loading) {
    return <div className="h-full bg-[#0b0d12]" />
  }

  if (view === 'picker') {
    return (
      <Setup
        initialPaths={state.apps.map((item) => item.path)}
        onDone={async () => {
          await refresh()
          setView('room')
        }}
        onCancel={() => setView('room')}
      />
    )
  }

  if (view === 'search') {
    return <Search onBack={() => setView('room')} work={work} />
  }

  if (view === 'library') {
    return <Library onBack={() => setView('room')} />
  }

  return (
    <>
      <Room
        apps={state.apps}
        onChanged={refresh}
        onOpenPicker={() => setView('picker')}
        onOpenSearch={() => setView('search')}
        onOpenLibrary={() => setView('library')}
        work={work}
      />
      {window.worknest?.isPreview && (
        <div className="fixed left-1/2 top-1.5 z-50 -translate-x-1/2 rounded-full bg-white/5 px-2.5 py-0.5 text-[10px] text-white/35">
          网页预览版 ·
          <a
            href="https://github.com/1105jql-del/worknest/releases/tag/v0.1.0"
            target="_blank"
            rel="noreferrer"
            className="ml-1 text-emerald-300/80 hover:text-emerald-200"
          >
            下载 Windows 桌面版
          </a>
        </div>
      )}
    </>
  )
}
