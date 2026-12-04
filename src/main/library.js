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

function normalizeUrl(raw) {
  const value = String(raw ?? '').trim()
  if (!value) throw new Error('链接为空')
  if (/^https?:\/\//i.test(value)) return value
  return `https://${value}`
}

export function addItem({ url, title, tags }) {
  const items = readItems()
  const item = {
    id: randomUUID(),
    url: normalizeUrl(url),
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
  await shell.openExternal(normalizeUrl(url))
}
