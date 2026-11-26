import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron'
import { join, basename, extname } from 'node:path'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { scanApps, withIcons, launchApp } from './apps'
import { openSearch } from './search'
import { createPetWindow, getPetWindow } from './pet'

let mainWindow = null
let workActive = false

/* ---------------- 配置（白名单 App） ---------------- */

function configPath() {
  return join(app.getPath('userData'), 'worknest-config.json')
}

function readConfig() {
  try {
    return JSON.parse(readFileSync(configPath(), 'utf8'))
  } catch {
    return { apps: null }
  }
}

function writeConfig(config) {
  mkdirSync(app.getPath('userData'), { recursive: true })
  writeFileSync(configPath(), JSON.stringify(config, null, 2), 'utf8')
}

function pathsToApps(paths) {
  return paths.map((p) => ({ path: p, name: basename(p, extname(p)) }))
}

/* ---------------- 窗口 ---------------- */

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#0b0d12',
    title: '工作间',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.once('ready-to-show', () => mainWindow.show())

  // 主窗口关闭就整体退出，避免只留下一个桌宠、又没法从任何地方打开
  mainWindow.on('closed', () => {
    mainWindow = null
    app.quit()
  })

  // 未来所有「打开外部链接」都走系统浏览器，不在窗内开
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

/* ---------------- IPC ---------------- */

function registerIpc() {
  // 房间里的 App 列表：configured=false 表示还没挑过
  ipcMain.handle('apps:list', async () => {
    const config = readConfig()
    if (!Array.isArray(config.apps)) return { configured: false, apps: [] }
    return { configured: true, apps: await withIcons(pathsToApps(config.apps)) }
  })

  // 首次进入：给出开始菜单里扫到的候选
  ipcMain.handle('apps:candidates', async () => {
    const all = await scanApps()
    return withIcons(all.slice(0, 80))
  })

  ipcMain.handle('apps:save', async (_event, paths) => {
    if (!Array.isArray(paths)) throw new Error('apps:save 需要路径数组')
    writeConfig({ ...readConfig(), apps: paths })
    return true
  })

  // 手动添加：弹系统文件选择框
  ipcMain.handle('apps:add', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '选择要放进工作间的应用',
      properties: ['openFile'],
      filters: [{ name: '应用或快捷方式', extensions: ['exe', 'lnk'] }]
    })
    if (result.canceled || result.filePaths.length === 0) return null
    const [item] = await withIcons(pathsToApps([result.filePaths[0]]))
    return item
  })

  ipcMain.handle('apps:launch', async (_event, path) => {
    await launchApp(path)
    return true
  })

  ipcMain.handle('search:open', async (_event, platformIds, query) => {
    if (!Array.isArray(platformIds) || platformIds.length === 0) {
      throw new Error('还没有选择平台')
    }
    return openSearch(platformIds, query)
  })

  /* ---------------- 桌宠 ---------------- */

  ipcMain.on('pet:move', (_event, x, y) => {
    const pet = getPetWindow()
    if (pet) pet.setPosition(Math.round(x), Math.round(y))
  })

  ipcMain.handle('pet:position', () => {
    const pet = getPetWindow()
    return pet ? pet.getPosition() : [0, 0]
  })

  ipcMain.on('pet:save-position', () => {
    const pet = getPetWindow()
    if (!pet) return
    const [x, y] = pet.getPosition()
    writeConfig({ ...readConfig(), petPosition: { x, y } })
  })

  ipcMain.handle('work:get', () => workActive)

  ipcMain.on('work:set', (_event, active) => {
    workActive = Boolean(active)
    const pet = getPetWindow()
    if (pet && !pet.isDestroyed()) pet.webContents.send('pet:work', workActive)
  })
}

/* ---------------- 生命周期 ---------------- */

app.whenReady().then(() => {
  registerIpc()
  createWindow()
  createPetWindow(readConfig().petPosition)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
