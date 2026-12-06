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
    open: (platformIds, query) => ipcRenderer.invoke('search:open', platformIds, query),
    announce: (query) => ipcRenderer.send('search:announce', query),
    platforms: () => ipcRenderer.invoke('search:platforms'),
    addPlatform: (input) => ipcRenderer.invoke('search:add-platform', input),
    removePlatform: (id) => ipcRenderer.invoke('search:remove-platform', id)
  },
  bubble: {
    onShow: (callback) => {
      const handler = (_event, payload) => callback(payload)
      ipcRenderer.on('bubble:show', handler)
      return () => ipcRenderer.removeListener('bubble:show', handler)
    }
  },
  checkin: {
    show: () => ipcRenderer.send('checkin:show'),
    answer: (choice) => ipcRenderer.send('checkin:answer', choice),
    hide: () => ipcRenderer.send('checkin:hide'),
    onShow: (callback) => {
      const handler = (_event, payload) => callback(payload)
      ipcRenderer.on('checkin:show', handler)
      return () => ipcRenderer.removeListener('checkin:show', handler)
    },
    onClosing: (callback) => {
      const handler = () => callback()
      ipcRenderer.on('checkin:closing', handler)
      return () => ipcRenderer.removeListener('checkin:closing', handler)
    }
  },
  flags: () => ipcRenderer.invoke('app:flags'),
  dnd: {
    openSettings: () => ipcRenderer.invoke('dnd:open-settings')
  },
  roomres: {
    list: () => ipcRenderer.invoke('roomres:list'),
    addFiles: () => ipcRenderer.invoke('roomres:add-files'),
    addFromLibrary: (ids) => ipcRenderer.invoke('roomres:add-library', ids),
    remove: (id) => ipcRenderer.invoke('roomres:remove', id),
    open: (item) => ipcRenderer.invoke('roomres:open', item)
  },
  library: {
    list: () => ipcRenderer.invoke('library:list'),
    add: (payload) => ipcRenderer.invoke('library:add', payload),
    remove: (id) => ipcRenderer.invoke('library:remove', id),
    updateTags: (id, tags) => ipcRenderer.invoke('library:update-tags', id, tags),
    open: (url) => ipcRenderer.invoke('library:open', url)
  },
  pet: {
    dragStart: () => ipcRenderer.send('pet:drag-start'),
    dragEnd: () => ipcRenderer.send('pet:drag-end'),
    savePosition: () => ipcRenderer.send('pet:save-position'),
    openMain: () => ipcRenderer.send('pet:open-main'),
    onWork: (callback) => {
      const handler = (_event, active) => callback(active)
      ipcRenderer.on('pet:work', handler)
      return () => ipcRenderer.removeListener('pet:work', handler)
    }
  },
  work: {
    set: (active) => ipcRenderer.send('work:set', active),
    get: () => ipcRenderer.invoke('work:get')
  }
})
