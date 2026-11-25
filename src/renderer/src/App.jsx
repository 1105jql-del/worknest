import { useCallback, useEffect, useState } from 'react'
import Room from './Room'
import Setup from './Setup'
import Search from './Search'

export default function App() {
  const [view, setView] = useState('room')
  const [state, setState] = useState({ loading: true, configured: false, apps: [] })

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
    return <Search onBack={() => setView('room')} />
  }

  return (
    <Room
      apps={state.apps}
      onChanged={refresh}
      onOpenPicker={() => setView('picker')}
      onOpenSearch={() => setView('search')}
    />
  )
}
