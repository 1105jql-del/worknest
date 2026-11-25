import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('worknest', {
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node
  },
  apps: {
    list: () => ipcRenderer.invoke('apps:list'),
    candidates: () => ipcRenderer.invoke('apps:candidates'),
    save: (paths) => ipcRenderer.invoke('apps:save', paths),
    add: () => ipcRenderer.invoke('apps:add'),
    launch: (path) => ipcRenderer.invoke('apps:launch', path)
  },
  search: {
    open: (platformIds, query) => ipcRenderer.invoke('search:open', platformIds, query)
  }
})
