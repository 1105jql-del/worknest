import { app, shell } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'

function libraryPath() {
  return join(app.getPath('userData'), 'library.json')
}

function readItems() {
  try {
    const parsed = JSON.parse(readFileSync(libraryPath(), 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeItems(items) {
  writeFileSync(libraryPath(), JSON.stringify(items, null, 2), 'utf8')
  return items
}

export function listItems() {
  return readItems()
}

const TRAILING = /[)\]}>，。、；：！？"'”’》】」]+$/

function isUsableUrl(value) {
  try {
    const url = new URL(value)
    if (!/^https?:$/.test(url.protocol)) return false
    // 真正的网站域名至少有一个点；中文标题被当成域名的情况会被这条挡掉
    if (!url.hostname.includes('.')) return false
    if (/[一-鿿\s]/.test(url.hostname)) return false
    return true
  } catch {
    return false
  }
}

/**
 * 从粘贴内容里找出真正的链接。
 * 分享按钮复制出来的往往是一大段文案（标题 + 链接 + 编码字符），
 * 直接整段当 URL 是打不开的。
 */
export function extractUrl(raw) {
  const text = String(raw ?? '').trim()
  if (!text) throw new Error('没有粘贴任何内容')

  // 1) 带 http(s):// 的片段，逐个验证，跳过「https://标题…」这种假链接
  const withScheme = text.match(/https?:\/\/[^\s]+/gi) ?? []
  for (const piece of withScheme) {
    const candidate = piece.replace(TRAILING, '')
    if (isUsableUrl(candidate)) return candidate
  }

  // 2) 没带协议头的裸域名，比如 zhuanlan.zhihu.com/p/2063…
  const bare = text.match(/(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s]*)?/i)
  if (bare) {
    const candidate = `https://${bare[0].replace(TRAILING, '')}`
    if (isUsableUrl(candidate)) return candidate
  }

  throw new Error('没认出链接。分享文案里一般有一段完整的 https://…，只粘贴那一段就行')
}

export function addItem({ url, title, tags }) {
  const items = readItems()
  const item = {
    id: randomUUID(),
    url: extractUrl(url),
    title: String(title ?? '').trim(),
    tags: Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [],
    createdAt: Date.now()
  }
  items.unshift(item)
  return writeItems(items)
}

export function removeItem(id) {
  return writeItems(readItems().filter((item) => item.id !== id))
}

export function updateTags(id, tags) {
  return writeItems(
    readItems().map((item) =>
      item.id === id
        ? { ...item, tags: Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [] }
        : item
    )
  )
}

export async function openItem(url) {
  await shell.openExternal(extractUrl(url))
}
