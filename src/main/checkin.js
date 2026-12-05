import { BrowserWindow, screen } from 'electron'
import { join } from 'node:path'
import { getPetWindow } from './pet'

const CHECKIN_W = 300
const CHECKIN_H = 210
const AUTO_CLOSE_MS = 15000
const AFTER_ANSWER_MS = 2500

const OPTIONS = [
  { id: 'almost', label: '快做完了！', reply: '加油呀！！！' },
  { id: 'half', label: '一大半了！', reply: '加油加油...Ovo！' },
  { id: 'going', label: '仍在努力！', reply: '我会陪你一起努力的！' }
]

let checkinWindow = null
let closeTimer = null
let lastAnswer = null

export function createCheckinWindow() {
  checkinWindow = new BrowserWindow({
    width: CHECKIN_W,
    height: CHECKIN_H,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    focusable: true,
    hasShadow: false,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  checkinWindow.setAlwaysOnTop(true, 'screen-saver')
  // 注意：这里不做 setIgnoreMouseEvents —— 选项要能点

  if (process.env.ELECTRON_RENDERER_URL) {
    checkinWindow.loadURL(`${process.env.ELECTRON_RENDERER_URL}#checkin`)
  } else {
    checkinWindow.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'checkin' })
  }

  return checkinWindow
}

function clearTimer() {
  if (closeTimer) {
    clearTimeout(closeTimer)
    closeTimer = null
  }
}

/** 在桌宠旁边弹出选择题，15 秒不选就自己关掉 */
export function showCheckin() {
  if (!checkinWindow || checkinWindow.isDestroyed()) return
  const pet = getPetWindow()
  if (!pet || pet.isDestroyed()) return

  const [px, py] = pet.getPosition()
  const [pw, ph] = pet.getSize()
  const area = screen.getDisplayMatching({ x: px, y: py, width: pw, height: ph }).workArea

  let x = px + pw + 12
  if (x + CHECKIN_W > area.x + area.width - 4) x = px - CHECKIN_W - 12
  x = Math.min(Math.max(x, area.x + 4), area.x + area.width - CHECKIN_W - 4)

  let y = Math.round(py + ph / 2 - CHECKIN_H / 2)
  y = Math.min(Math.max(y, area.y + 4), area.y + area.height - CHECKIN_H - 4)

  checkinWindow.setBounds({ x, y, width: CHECKIN_W, height: CHECKIN_H })
  checkinWindow.webContents.send('checkin:show', {
    question: '任务进行得怎么样了…',
    options: OPTIONS,
    timeoutMs: AUTO_CLOSE_MS
  })
  checkinWindow.showInactive()

  clearTimer()
  closeTimer = setTimeout(() => closeCheckin(), AUTO_CLOSE_MS)
}

export function handleCheckinAnswer(choice) {
  lastAnswer = choice
  clearTimer()
  closeTimer = setTimeout(() => closeCheckin(), AFTER_ANSWER_MS)
}

export function closeCheckin() {
  clearTimer()
  if (!checkinWindow || checkinWindow.isDestroyed()) return
  checkinWindow.webContents.send('checkin:closing')
  setTimeout(() => {
    if (checkinWindow && !checkinWindow.isDestroyed()) checkinWindow.hide()
  }, 180)
}

export function hideCheckin() {
  clearTimer()
  if (checkinWindow && !checkinWindow.isDestroyed()) checkinWindow.hide()
}

export function getLastCheckinAnswer() {
  return lastAnswer
}
