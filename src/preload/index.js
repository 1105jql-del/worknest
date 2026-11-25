import { contextBridge } from 'electron'

// 渲染进程能拿到的最小 API。之后要加什么（启动 App、开浏览器、桌宠窗口）都在这里挂
contextBridge.exposeInMainWorld('worknest', {
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node
  }
})
