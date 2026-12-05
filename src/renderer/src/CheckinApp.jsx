import { useEffect, useState } from 'react'

export default function CheckinApp() {
  const [payload, setPayload] = useState(null)
  const [answer, setAnswer] = useState(null)
  const [closing, setClosing] = useState(false)
  const [animKey, setAnimKey] = useState(0)

  useEffect(() => {
    const offShow = window.worknest.checkin.onShow((data) => {
      setPayload(data)
      setAnswer(null)
      setClosing(false)
      setAnimKey((key) => key + 1)
    })
    const offClosing = window.worknest.checkin.onClosing(() => setClosing(true))
    return () => {
      offShow?.()
      offClosing?.()
    }
  }, [])

  function choose(option) {
    if (answer) return
    setAnswer(option)
    window.worknest.checkin.answer(option.id)
  }

  if (!payload) return null

  return (
    <div
      className={`flex h-full w-full items-center justify-center px-2 transition-opacity duration-150 ${
        closing ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        key={animKey}
        className="w-[284px] rounded-[22px] border border-black/[0.06] bg-white/97 px-4 py-3.5 shadow-xl shadow-black/25"
        style={{ animation: 'checkin-in 180ms ease-out' }}
      >
        {answer ? (
          <div className="py-2 text-center">
            <p className="text-[15px] font-medium text-slate-800">{answer.reply}</p>
            <p className="mt-1.5 text-[10px] text-slate-400">记下来了，接着来</p>
          </div>
        ) : (
          <>
            <p className="text-[13px] font-medium text-slate-700">{payload.question}</p>

            <div className="mt-2.5 flex flex-col gap-1.5">
              {payload.options.map((option) => (
                <button
                  key={option.id}
                  onClick={() => choose(option)}
                  className="rounded-xl bg-slate-100 px-3 py-2 text-left text-[12px] text-slate-700 transition hover:bg-slate-200 active:scale-[0.98]"
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-black/10">
              <div
                key={animKey}
                className="h-full rounded-full bg-emerald-400"
                style={{ animation: 'checkin-countdown 15s linear forwards' }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
