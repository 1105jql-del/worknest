import { app, BrowserWindow, ipcMain, dialog, shell, screen } from 'electron'
import { join, basename, extname } from 'node:path'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { scanApps, withIcons, launchApp } from './apps'
import { openSearch, listPlatforms, normalizePlatform } from './search'
import { listItems, addItem, removeItem, updateTags, openItem } from './library'
import {
  listResources,
  addFiles,
  addLibraryItems,
  removeResource,
  openResource
} from './roomres'
import { createPetWindow, getPetWindow, PET_SIZE } from './pet'
import { createBubbleWindow, showBubble, hideBubble } from './bubble'
import {
  createCheckinWindow,
  showCheckin,
  handleCheckinAnswer,
  hideCheckin
} from './checkin'

let mainWindow = null
let workActive = false

// 演示用：--demo 启动时，一小时互动缩短为 10 秒，方便现场展示
const DEMO_MODE = process.argv.includes('--demo')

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

  ipcMain.handle('search:platforms', () => listPlatforms(readConfig().searchPlatforms ?? []))

  ipcMain.handle('search:add-platform', (_event, input) => {
    const platform = normalizePlatform(input ?? {})
    const config = readConfig()
    const searchPlatforms = [...(config.searchPlatforms ?? []), platform]
    writeConfig({ ...config, searchPlatforms })
    return listPlatforms(searchPlatforms)
  })

  ipcMain.handle('search:remove-platform', (_event, id) => {
    const config = readConfig()
    const searchPlatforms = (config.searchPlatforms ?? []).filter((item) => item.id !== id)
    writeConfig({ ...config, searchPlatforms })
    return listPlatforms(searchPlatforms)
  })

  ipcMain.handle('search:open', async (_event, platformIds, query) => {
    if (!Array.isArray(platformIds) || platformIds.length === 0) {
      throw new Error('还没有选择平台')
    }
    return openSearch(platformIds, query, readConfig().searchPlatforms ?? [])
  })

  // 出门搜索时，让桌宠头顶的气泡复述一遍「这次要找什么」
  ipcMain.on('search:announce', (_event, query) => {
    showBubble(query)
  })

  /* ---------------- 一小时互动 ---------------- */

  ipcMain.on('checkin:show', () => showCheckin())
  ipcMain.on('checkin:answer', (_event, choice) => handleCheckinAnswer(choice))
  ipcMain.on('checkin:hide', () => hideCheckin())

  /* ---------------- 资料库 ---------------- */

  ipcMain.handle('library:list', () => listItems())
  ipcMain.handle('library:add', (_event, payload) => addItem(payload || {}))
  ipcMain.handle('library:remove', (_event, id) => removeItem(id))
  ipcMain.handle('library:update-tags', (_event, id, tags) => updateTags(id, tags))
  ipcMain.handle('library:open', (_event, url) => openItem(url))

  /* ---------------- 勿扰（只做设置页引导） ---------------- */

  // Windows 没有给普通应用的勿扰开关 API（FocusSessionManager 会抛 UnauthorizedAccessException），
  // 所以这里只负责把用户带到设置页，不尝试读写系统开关。
  ipcMain.handle('dnd:open-settings', async () => {
    await shell.openExternal('ms-settings:notifications')
    return true
  })

  /* ---------------- 本间资料（与资料库分开） ---------------- */

  ipcMain.handle('roomres:list', () => listResources())
  ipcMain.handle('roomres:add-files', () => addFiles(mainWindow))
  ipcMain.handle('roomres:add-library', (_event, ids) => addLibraryItems(ids))
  ipcMain.handle('roomres:remove', (_event, id) => removeResource(id))
  ipcMain.handle('roomres:open', (_event, item) => openResource(item))

  /* ---------------- 桌宠 ---------------- */

  // 拖动由主进程跟随真实光标完成。渲染层的 screenX 在窗口移动后会重算，
  // 形成「移动 → 坐标变化 → 再移动」的漂移循环，表现为按住不动也往右下角跑。
  let petDrag = null
  let petDragTimer = null

  ipcMain.on('pet:drag-start', () => {
    const pet = getPetWindow()
    if (!pet) return
    hideBubble()
    const cursor = screen.getCursorScreenPoint()
    const [x, y] = pet.getPosition()
    petDrag = { offsetX: cursor.x - x, offsetY: cursor.y - y }
    if (petDragTimer) clearInterval(petDragTimer)
    petDragTimer = setInterval(() => {
      const win = getPetWindow()
      if (!win || !petDrag) return
      const c = screen.getCursorScreenPoint()
      const nx = c.x - petDrag.offsetX
      const ny = c.y - petDrag.offsetY
      const [cx, cy] = win.getPosition()
      if (nx === cx && ny === cy) return
      // 同时锁住宽高，避免 Windows 透明窗口拖动时尺寸漂移
      win.setBounds({ x: nx, y: ny, width: PET_SIZE, height: PET_SIZE })
    }, 16)
  })

  ipcMain.on('pet:drag-end', () => {
    petDrag = null
    if (petDragTimer) {
      clearInterval(petDragTimer)
      petDragTimer = null
    }
  })

  // 双击桌宠：把工作间叫回前台
  ipcMain.on('pet:open-main', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
  })

  ipcMain.on('pet:save-position', () => {
    const pet = getPetWindow()
    if (!pet) return
    const [x, y] = pet.getPosition()
    writeConfig({ ...readConfig(), petPosition: { x, y } })
  })

  ipcMain.handle('app:flags', () => ({ demo: DEMO_MODE }))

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
  createBubbleWindow()
  createCheckinWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
