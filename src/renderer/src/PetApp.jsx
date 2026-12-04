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

  useEffect(() => {
    // 兜底：拖动途中失去焦点 / 没收到 pointerup 时，主动停止跟随
    const stopDrag = () => {
      if (!drag.current) return
      drag.current = null
      setDragging(false)
      window.worknest.pet.dragEnd()
    }
    window.addEventListener('blur', stopDrag)
    return () => {
      clearTimeout(helloTimer.current)
      window.removeEventListener('blur', stopDrag)
    }
  }, [])

  function sayHello() {
    if (working) return
    setSaying(true)
    clearTimeout(helloTimer.current)
    helloTimer.current = setTimeout(() => setSaying(false), HELLO_MS)
  }

  function onPointerDown(event) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      sx: event.screenX,
      sy: event.screenY,
      moved: 0
    }
    setDragging(true)
    // 移动交给主进程跟随系统光标，渲染层只记录位移用于区分「点击」和「拖动」
    window.worknest.pet.dragStart()
  }

  function onPointerMove(event) {
    const current = drag.current
    if (!current) return
    current.moved = Math.max(
      current.moved,
      Math.hypot(event.screenX - current.sx, event.screenY - current.sy)
    )
  }

  function endDrag() {
    const state = drag.current
    drag.current = null
    setDragging(false)
    if (!state) return
    window.worknest.pet.dragEnd()
    if (state.moved < CLICK_SLOP) {
      sayHello()
    } else {
      window.worknest.pet.savePosition()
    }
  }

  const gif = working ? workGif : saying ? helloGif : idleGif

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden">
      <img
        src={gif}
        alt="桌宠"
        draggable={false}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onContextMenu={(event) => event.preventDefault()}
        className={`h-[220px] w-[220px] shrink-0 select-none object-contain ${
          dragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{ WebkitUserDrag: 'none' }}
      />
    </div>
  )
}
