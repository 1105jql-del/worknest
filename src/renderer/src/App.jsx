import { useCallback, useEffect, useState } from 'react'
import Room from './Room'
import Setup from './Setup'

export default function App() {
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

  if (!state.configured) {
    return <Setup onDone={refresh} />
  }

  return <Room apps={state.apps} onChanged={refresh} />
}
