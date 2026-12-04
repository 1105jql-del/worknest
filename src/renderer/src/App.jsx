import { useCallback, useEffect, useState } from 'react'
import Room from './Room'
import Setup from './Setup'
import Search from './Search'
import Library from './Library'

export default function App() {
  const [view, setView] = useState('room')
  const [state, setState] = useState({ loading: true, configured: false, apps: [] })

  // 工作模式放在顶层：属于整个应用，不随页面切换而中断
  const [startedAt, setStartedAt] = useState(null)
  const [tick, setTick] = useState(Date.now())
  const working = startedAt !== null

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

  // 结束返回本次时长，开始返回 null
  function toggleWork() {
    if (startedAt) {
      const elapsed = Date.now() - startedAt
      setStartedAt(null)
      return elapsed
    }
    setStartedAt(Date.now())
    setTick(Date.now())
    return null
  }

  const work = {
    working,
    elapsedMs: working ? tick - startedAt : 0,
    onToggleWork: toggleWork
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
