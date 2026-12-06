import { useEffect, useMemo, useState } from 'react'

function splitTags(value) {
  return String(value)
    .split(/[,，、\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)
}

function hostOf(url) {
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return url
  }
}

function Tag({ children, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
        active
          ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-300'
          : 'border-white/10 text-white/40 hover:border-white/25 hover:text-white/70'
      }`}
    >
      {children}
    </button>
  )
}

export default function Library({ onBack }) {
  const [items, setItems] = useState(null)
  const [filter, setFilter] = useState(null)
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [tags, setTags] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editValue, setEditValue] = useState('')

  useEffect(() => {
    let alive = true
    window.worknest.library.list().then((list) => {
      if (alive) setItems(list)
    })
    return () => {
      alive = false
    }
  }, [])

  const allTags = useMemo(() => {
    if (!items) return []
    return [...new Set(items.flatMap((item) => item.tags))]
  }, [items])

  const shown = useMemo(() => {
    if (!items) return []
    return filter ? items.filter((item) => item.tags.includes(filter)) : items
  }, [items, filter])

  async function add(event) {
    event.preventDefault()
    if (!url.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      const next = await window.worknest.library.add({ url, title, tags: splitTags(tags) })
      setItems(next)
      setUrl('')
      setTitle('')
      setTags('')
    } catch (err) {
      // Electron 会给错误加一长串前缀，只留最后一句话
      const message = String(err?.message ?? err)
      setError(message.split(': ').pop() || '没认出链接，换一段试试')
    } finally {
      setBusy(false)
    }
  }

  async function remove(item) {
    const next = await window.worknest.library.remove(item.id)
    setItems(next)
  }

  async function startEdit(item) {
    setEditingId(item.id)
    setEditValue(item.tags.join(', '))
  }

  async function saveEdit(item) {
    const next = await window.worknest.library.updateTags(item.id, splitTags(editValue))
    setItems(next)
    setEditingId(null)
  }

  return (
    <div className="flex h-full flex-col bg-[#0b0d12]">
      <header className="px-12 pt-8">
        <button onClick={onBack} className="text-xs text-white/35 transition hover:text-white/70">
          ← 回到工作间
        </button>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <h1 className="text-xl font-semibold text-white/90">资料库</h1>
            <p className="mt-1 text-sm text-white/40">
              平时顺手丢进来的链接，都在这儿。要用的时候按标签找。
            </p>
          </div>
          <span className="text-xs text-white/30">{items ? `${items.length} 条` : '读取中…'}</span>
        </div>
      </header>

      <form onSubmit={add} className="mt-6 flex items-center gap-2 px-12">
        <textarea
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            // 回车直接保存；Shift+回车留给换行
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              add(e)
            }
          }}
          rows={1}
          placeholder="粘贴链接，或整段分享文案"
          className="h-10 flex-1 resize-none overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm leading-5 text-white/85 outline-none placeholder:text-white/20 focus:border-emerald-400/40"
        />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="标题（可留空）"
          className="h-10 w-52 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white/85 outline-none placeholder:text-white/20 focus:border-emerald-400/40"
        />
        <input
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="标签，逗号分隔"
          className="h-10 w-44 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white/85 outline-none placeholder:text-white/20 focus:border-emerald-400/40"
        />
        <button
          type="submit"
          disabled={!url.trim() || busy}
          className="h-10 rounded-xl bg-emerald-400 px-5 text-sm font-medium text-black transition enabled:hover:bg-emerald-300 disabled:bg-white/10 disabled:text-white/30"
        >
          {busy ? '保存中…' : '收进资料库'}
        </button>
      </form>

      {error && (
        <p className="mt-2 px-12 text-[11px] leading-relaxed text-amber-300/80">{error}</p>
      )}

      {allTags.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 px-12">
          <span className="mr-1 text-[11px] text-white/25">标签</span>
          <Tag active={filter === null} onClick={() => setFilter(null)}>
            全部
          </Tag>
          {allTags.map((tag) => (
            <Tag key={tag} active={filter === tag} onClick={() => setFilter(filter === tag ? null : tag)}>
              {tag}
            </Tag>
          ))}
        </div>
      )}

      <main className="mt-4 flex-1 overflow-y-auto px-12 pb-8">
        {!items ? null : shown.length === 0 ? (
          <p className="mt-10 text-sm text-white/30">
            {items.length === 0 ? '还没有东西。粘一个链接上去试试。' : '这个标签下还没有内容。'}
          </p>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {shown.map((item) => (
              <li key={item.id} className="group flex items-center gap-4 py-3">
                <div className="min-w-0 flex-1">
                  <button
                    onClick={() => window.worknest.library.open(item.url)}
                    className="block max-w-full truncate text-left text-sm text-white/85 transition hover:text-emerald-300"
                    title={item.url}
                  >
                    {item.title || item.url}
                  </button>
                  <div className="mt-1 flex items-center gap-3 text-[11px] text-white/25">
                    <span className="truncate">{hostOf(item.url)}</span>
                    {editingId === item.id ? (
                      <input
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEdit(item)
                          if (e.key === 'Escape') setEditingId(null)
                        }}
                        onBlur={() => saveEdit(item)}
                        placeholder="标签，逗号分隔"
                        className="h-6 w-52 rounded-md border border-white/15 bg-white/[0.06] px-2 text-[11px] text-white/80 outline-none focus:border-emerald-400/40"
                      />
                    ) : (
                      item.tags.length > 0 && (
                        <span className="flex gap-1.5">
                          {item.tags.map((tag) => (
                            <span key={tag} className="rounded-full bg-white/[0.06] px-2 py-0.5 text-white/40">
                              {tag}
                            </span>
                          ))}
                        </span>
                      )
                    )}
                  </div>
                </div>

                <button
                  onClick={() => startEdit(item)}
                  className="shrink-0 text-[11px] text-white/25 transition hover:text-white/70"
                >
                  改标签
                </button>
                <button
                  onClick={() => remove(item)}
                  className="shrink-0 text-[11px] text-white/25 transition hover:text-red-300"
                >
                  删除
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
