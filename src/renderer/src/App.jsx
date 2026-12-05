import { useCallback, useEffect, useRef, useState } from 'react'
import Room from './Room'
import Setup from './Setup'
import Search from './Search'
import Library from './Library'

const CHECKIN_AFTER_MS = 60 * 60 * 1000

export default function App() {
  const [view, setView] = useState('room')
  const [state, setState] = useState({ loading: true, configured: false, apps: [] })

  // 工作模式放在顶层：属于整个应用，不随页面切换而中断
  const [startedAt, setStartedAt] = useState(null)
  const [dndRequested, setDndRequested] = useState(false)
  const [tick, setTick] = useState(Date.now())
  const working = startedAt !== null
  const checkinShownRef = useRef(false)

  // 工作满一小时，桌宠旁边弹出一次互动气泡（每个会话只弹一次）
  useEffect(() => {
    if (!working) return
    if (tick - startedAt < CHECKIN_AFTER_MS) return
    if (checkinShownRef.current) return
    checkinShownRef.current = true
    window.worknest?.checkin?.show()
  }, [working, tick, startedAt])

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
    <Room
      apps={state.apps}
      onChanged={refresh}
      onOpenPicker={() => setView('picker')}
      onOpenSearch={() => setView('search')}
      onOpenLibrary={() => setView('library')}
      work={work}
    />
  )
}
