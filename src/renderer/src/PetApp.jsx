import { useEffect, useRef, useState } from 'react'
import idleGif from '../../../assets/kanshan/idle.gif'
import helloGif from '../../../assets/kanshan/hello.gif'
import workGif from '../../../assets/kanshan/work.gif'

const HELLO_MS = 2500
const CLICK_SLOP = 4 // 移动小于这个像素数就算「点击」，不算拖动

export default function PetApp() {
  const [working, setWorking] = useState(false)
  const [saying, setSaying] = useState(false)
  const [dragging, setDragging] = useState(false)

  const drag = useRef(null)
  const helloTimer = useRef(null)
  const raf = useRef(0)

  useEffect(() => {
    let alive = true
    window.worknest.work.get().then((value) => {
      if (alive) setWorking(Boolean(value))
    })
    const off = window.worknest.pet.onWork((value) => {
      setWorking(Boolean(value))
      if (value) setSaying(false)
    })
    return () => {
      alive = false
      off?.()
    }
  }, [])

  useEffect(() => () => clearTimeout(helloTimer.current), [])

  function sayHello() {
    if (working) return
    setSaying(true)
    clearTimeout(helloTimer.current)
    helloTimer.current = setTimeout(() => setSaying(false), HELLO_MS)
  }

  async function onPointerDown(event) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const [wx, wy] = await window.worknest.pet.position()
    drag.current = {
      sx: event.screenX,
      sy: event.screenY,
      wx,
      wy,
      moved: 0,
      last: null
    }
    setDragging(true)
  }

  function onPointerMove(event) {
    const current = drag.current
    if (!current) return
    const sx = event.screenX
    const sy = event.screenY
    current.moved = Math.max(current.moved, Math.hypot(sx - current.sx, sy - current.sy))
    current.last = { sx, sy }

    if (raf.current) return
    raf.current = requestAnimationFrame(() => {
      raf.current = 0
      const state = drag.current
      if (!state || !state.last) return
      window.worknest.pet.move(
        state.wx + (state.last.sx - state.sx),
        state.wy + (state.last.sy - state.sy)
      )
    })
  }

  function endDrag() {
    const state = drag.current
    drag.current = null
    setDragging(false)
    if (!state) return
    if (state.moved < CLICK_SLOP) {
      sayHello()
    } else {
      window.worknest.pet.savePosition()
    }
  }

  const gif = working ? workGif : saying ? helloGif : idleGif

  return (
    <div className="flex h-full w-full items-center justify-center">
      <img
        src={gif}
        alt="桌宠"
        draggable={false}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onContextMenu={(event) => event.preventDefault()}
        className={`h-full w-full select-none object-contain ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{ WebkitUserDrag: 'none' }}
      />
    </div>
  )
}
