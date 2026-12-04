import { app, dialog, shell } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, basename, extname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { listItems as listLibraryItems } from './library'

function storePath() {
  return join(app.getPath('userData'), 'room-resources.json')
}

function read() {
  try {
    const parsed = JSON.parse(readFileSync(storePath(), 'utf8'))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function write(items) {
  writeFileSync(storePath(), JSON.stringify(items, null, 2), 'utf8')
  return items
}

export function listResources() {
  return read()
}

/** 从电脑里选文件，放进本间资料 */
export async function addFiles(parentWindow) {
  const result = await dialog.showOpenDialog(parentWindow, {
    title: '选文件放进本间资料',
    properties: ['openFile', 'multiSelections']
  })
  if (result.canceled || result.filePaths.length === 0) return read()

  const items = read()
  const existing = new Set(items.map((item) => item.path).filter(Boolean))
  for (const filePath of result.filePaths) {
    if (existing.has(filePath)) continue
    items.unshift({
      id: randomUUID(),
      kind: 'file',
      path: filePath,
      title: basename(filePath),
      ext: extname(filePath).replace('.', '').toUpperCase(),
      addedAt: Date.now()
    })
  }
  return write(items)
}

/** 从资料库挑几条，复制成这里的条目（之后资料库里删掉也不影响） */
export function addLibraryItems(ids) {
  const wanted = new Set(Array.isArray(ids) ? ids : [])
  if (wanted.size === 0) return read()

  const items = read()
  const existingUrls = new Set(items.map((item) => item.url).filter(Boolean))
  const picked = listLibraryItems().filter((item) => wanted.has(item.id))

  for (const entry of picked) {
    if (existingUrls.has(entry.url)) continue
    items.unshift({
      id: randomUUID(),
      kind: 'link',
      url: entry.url,
      title: entry.title || entry.url,
      tags: entry.tags ?? [],
      addedAt: Date.now()
    })
    existingUrls.add(entry.url)
  }
  return write(items)
}

export function removeResource(id) {
  return write(read().filter((item) => item.id !== id))
}

export async function openResource(item) {
  if (item?.kind === 'file' && item.path) {
    const message = await shell.openPath(item.path)
    if (message) throw new Error(message)
    return true
  }
  if (item?.kind === 'link' && item.url) {
    await shell.openExternal(item.url)
    return true
  }
  throw new Error('这条资料打不开')
}
