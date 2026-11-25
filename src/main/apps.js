import { app, shell } from 'electron'
import { promises as fs } from 'node:fs'
import { spawn } from 'node:child_process'
import { join, basename, extname } from 'node:path'

// 这些快捷方式不是「要用的 App」，扫描时跳过
const IGNORE = [
  /uninstall/i,
  /卸载/,
  /readme/i,
  /帮助/,
  /documentation/i,
  /changelog/i,
  /更新$/,
  /update$/i,
  // Windows 自带的工具 / 控制台项，别混进「要用的 App」
  /administrative tools/i,
  /command prompt/i,
  /component services/i,
  /computer management/i,
  /control panel/i,
  /event viewer/i,
  /disk cleanup/i,
  /character map/i,
  /registry editor/i,
  /system information/i,
  /task scheduler/i,
  /windows 工具/,
  /windows 管理工具/,
  /^个人中心$/,
  /^控制台$/,
  /^最新版本/,
  /^dfrgui$/i
]

function startMenuDirs() {
  return [
    join(
      process.env.ProgramData || 'C:\\ProgramData',
      'Microsoft',
      'Windows',
      'Start Menu',
      'Programs'
    ),
    join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs')
  ]
}

async function walk(dir, out, depth = 0) {
  if (depth > 5) return out
  let entries
  try {
    entries = await fs.readdir(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      await walk(full, out, depth + 1)
    } else if (extname(entry.name).toLowerCase() === '.lnk') {
      const name = basename(entry.name, extname(entry.name))
      if (IGNORE.some((re) => re.test(name))) continue
      out.push({ name, path: full })
    }
  }
  return out
}

/** 扫描开始菜单里的快捷方式（.lnk），按名字去重排序 */
export async function scanApps() {
  const all = []
  for (const dir of startMenuDirs()) await walk(dir, all)

  // 指向 C:\Windows 的基本是系统自带工具（任务管理器、事件查看器…），不算「要用的 App」
  const targets = await resolveTargets(all.map((item) => item.path))
  const windowsDir = (process.env.SystemRoot || 'C:\\Windows').toLowerCase() + '\\'

  const seen = new Set()
  return all
    .filter((item, index) => {
      const target = (targets[index] || '').toLowerCase()
      if (target.startsWith(windowsDir)) return false

      const key = item.name.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
}

/* ---------- 快捷方式 → 真实 exe ---------- */

const targetCache = new Map()

function runPowerShell(script) {
  return new Promise((resolve) => {
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', script],
      { windowsHide: true }
    )
    let err = ''
    child.stdout.on('data', () => {})
    child.stderr.on('data', (d) => (err += d))
    child.on('error', () => resolve(false))
    child.on('close', () => resolve(!err))
  })
}

/**
 * .lnk 直接取图标只能拿到「快捷方式」通用图标，
 * 所以先用 WScript.Shell 解析出它指向的 exe，再取 exe 的图标。
 */
async function resolveTargets(paths) {
  const need = paths.filter((p) => !targetCache.has(p))
  if (need.length > 0) {
    // 通过临时文件传参：直接走 stdin 会被 PowerShell 的编码/引号处理弄坏
    const inFile = join(app.getPath('temp'), 'worknest-shortcuts-in.json')
    const outFile = join(app.getPath('temp'), 'worknest-shortcuts-out.json')
    await fs.writeFile(inFile, JSON.stringify(need), 'utf8')
    await fs.rm(outFile, { force: true })

    const script = [
      '$ErrorActionPreference = "SilentlyContinue"',
      '$sh = New-Object -ComObject WScript.Shell',
      `$in = Get-Content -Raw -Encoding UTF8 '${inFile}' | ConvertFrom-Json`,
      '$out = @()',
      'foreach ($p in $in) {',
      '  $s = $sh.CreateShortcut($p)',
      '  $out += [pscustomobject]@{ p = $p; t = $s.TargetPath }',
      '}',
      `$enc = New-Object System.Text.UTF8Encoding($false)`,
      `[System.IO.File]::WriteAllText('${outFile}', ($out | ConvertTo-Json -Compress), $enc)`
    ].join('\n')

    const ok = await runPowerShell(script)
    if (ok) {
      try {
        const raw = await fs.readFile(outFile, 'utf8')
        const parsed = JSON.parse(raw.replace(/^﻿/, ''))
        for (const item of Array.isArray(parsed) ? parsed : [parsed]) {
          targetCache.set(item.p, item.t || '')
        }
      } catch {
        // 解析失败就退回用 .lnk 本身取图标
      }
    }
  }
  return paths.map((p) => targetCache.get(p) || '')
}

/** 给列表补上系统图标（data URL） */
export async function withIcons(items) {
  const targets = await resolveTargets(items.map((item) => item.path))

  return Promise.all(
    items.map(async (item, index) => {
      let icon = ''
      const source = targets[index] || item.path
      try {
        const image = await app.getFileIcon(source, { size: 'large' })
        if (!image.isEmpty()) icon = image.toDataURL()
      } catch {
        // 拿不到图标就留空，界面会显示首字占位
      }
      return { ...item, icon }
    })
  )
}

/** 交给 Windows 启动；失败时返回的错误字符串会抛出来 */
export async function launchApp(path) {
  const message = await shell.openPath(path)
  if (message) throw new Error(message)
}
