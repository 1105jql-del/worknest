import { useEffect, useState } from 'react'

export default function BubbleApp() {
  const [text, setText] = useState('')
  const [tailX, setTailX] = useState('50%')

  useEffect(() => {
    const off = window.worknest.bubble.onShow((payload) => {
      if (!payload) return
      setText(payload.text ?? '')
      setTailX(payload.tailX ? `${payload.tailX}px` : '50%')
    })
    return () => off?.()
  }, [])

  return (
    <div className="flex h-full w-full items-end justify-center pb-3">
      <div className="relative max-w-[330px] rounded-[22px] border border-black/[0.06] bg-white/95 px-4 py-2.5 text-center shadow-xl shadow-black/25">
        <p className="text-[10px] text-slate-400">这次要找的是</p>
        <p className="mt-0.5 line-clamp-2 text-[13px] font-medium leading-snug text-slate-800">
          {text}
        </p>
        <span
          aria-hidden="true"
          className="absolute -bottom-1.5 h-3 w-3 -translate-x-1/2 rotate-45 rounded-[2px] border-b border-r border-black/[0.06] bg-white/95"
          style={{ left: tailX }}
        />
      </div>
    </div>
  )
}
