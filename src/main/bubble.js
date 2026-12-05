import { BrowserWindow, screen } from 'electron'
import { join } from 'node:path'
import { getPetWindow } from './pet'

const BUBBLE_W = 360
const BUBBLE_H = 118
const SHOW_MS = 10000

let bubbleWindow = null
let hideTimer = null

export function createBubbleWindow() {
  bubbleWindow = new BrowserWindow({
    width: BUBBLE_W,
    height: BUBBLE_H,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    focusable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  bubbleWindow.setAlwaysOnTop(true, 'screen-saver')
  // 纯提示，不挡鼠标
  bubbleWindow.setIgnoreMouseEvents(true)

  if (process.env.ELECTRON_RENDERER_URL) {
    bubbleWindow.loadURL(`${process.env.ELECTRON_RENDERER_URL}#bubble`)
  } else {
    bubbleWindow.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'bubble' })
  }

  return bubbleWindow
}

/** 在桌宠头顶显示「这次要找的是…」，10 秒后自己消失 */
export function showBubble(text) {
  if (!bubbleWindow || bubbleWindow.isDestroyed()) return
  const pet = getPetWindow()
  if (!pet || pet.isDestroyed()) return

  const [px, py] = pet.getPosition()
  const [pw, ph] = pet.getSize()
  const area = screen.getDisplayMatching({ x: px, y: py, width: pw, height: ph }).workArea

  let x = Math.round(px + pw / 2 - BUBBLE_W / 2)
  let y = Math.round(py - BUBBLE_H - 6)
  // 头顶放不下就放到脚下
  if (y < area.y) y = Math.round(py + ph + 6)
  x = Math.min(Math.max(x, area.x + 4), area.x + area.width - BUBBLE_W - 4)

  // 气泡被屏幕边缘挤偏时，让尾巴仍然指着桌宠
  const tailX = Math.min(Math.max(Math.round(px + pw / 2 - x), 18), BUBBLE_W - 18)

  bubbleWindow.setBounds({ x, y, width: BUBBLE_W, height: BUBBLE_H })
  bubbleWindow.webContents.send('bubble:show', { text: String(text ?? ''), tailX })
  bubbleWindow.showInactive()

  if (hideTimer) clearTimeout(hideTimer)
  hideTimer = setTimeout(() => hideBubble(), SHOW_MS)
}

export function hideBubble() {
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
  if (bubbleWindow && !bubbleWindow.isDestroyed()) bubbleWindow.hide()
}
