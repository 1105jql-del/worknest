import { BrowserWindow, screen } from 'electron'
import { join } from 'node:path'

export const PET_SIZE = 220

let petWindow = null

export function createPetWindow(position) {
  const area = screen.getPrimaryDisplay().workArea
  // 默认落在左下角：右下角是工作间的「工作模式」和搜索入口，别挡住
  const x = Number.isFinite(position?.x) ? position.x : area.x + 24
  const y = Number.isFinite(position?.y) ? position.y : area.y + area.height - PET_SIZE - 24

  petWindow = new BrowserWindow({
    width: PET_SIZE,
    height: PET_SIZE,
    x,
    y,
    transparent: true,
    frame: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  // 比普通置顶更高一层，切到别的全屏应用也尽量留在上面
  petWindow.setAlwaysOnTop(true, 'screen-saver')

  petWindow.once('ready-to-show', () => petWindow.show())

  // Windows 上透明无边框窗口在拖动时偶发尺寸漂移，锁回原始尺寸
  petWindow.on('resize', () => {
    if (!petWindow) return
    const [w, h] = petWindow.getSize()
    if (w !== PET_SIZE || h !== PET_SIZE) petWindow.setSize(PET_SIZE, PET_SIZE)
  })

  // 桌宠窗口不需要跟随主窗口的菜单/快捷键
  petWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  if (process.env.ELECTRON_RENDERER_URL) {
    petWindow.loadURL(`${process.env.ELECTRON_RENDERER_URL}#pet`)
  } else {
    petWindow.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'pet' })
  }

  return petWindow
}

export function getPetWindow() {
  return petWindow
}
