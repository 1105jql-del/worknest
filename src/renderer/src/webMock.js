/**
 * 网页预览版用的桥接层。
 * 桌面版由 preload 提供 window.worknest；浏览器里没有，就用这层模拟，
 * 数据存 localStorage，搜索真的会打开对应平台的搜索结果页。
 */

const SAMPLE_APPS = [
  { id: 'wx', name: '微信', emoji: '💬', color: '#07c160' },
  { id: 'bili', name: '哔哩哔哩', emoji: '📺', color: '#fb7299' },
  { id: 'zhihu', name: '知乎', emoji: '知', color: '#0084ff' },
  { id: 'music', name: '网易云音乐', emoji: '♫', color: '#e60026' },
  { id: 'vscode', name: 'VS Code', emoji: '⌨', color: '#007acc' },
  { id: 'figma', name: 'Figma', emoji: '✦', color: '#a259ff' },
  { id: 'notion', name: 'Notion', emoji: 'N', color: '#2f3437' },
  { id: 'xhs', name: '小红书', emoji: '书', color: '#ff2e4d' },
  { id: 'feishu', name: '飞书', emoji: '✈', color: '#3370ff' },
  { id: 'obs', name: 'OBS', emoji: '●', color: '#302e31' }
]

const BUILTIN_PLATFORMS = [
  {
    id: 'bilibili',
    name: 'B 站',
    needLogin: false,
    build: (q) => `https://search.bilibili.com/all?keyword=${encodeURIComponent(q)}`
  },
  {
    id: 'zhihu',
    name: '知乎',
    needLogin: false,
    build: (q) => `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(q)}`
  },
  {
    id: 'douyin',
    name: '抖音',
    needLogin: true,
    build: (q) => `https://www.douyin.com/search/${encodeURIComponent(q)}`
  },
  {
    id: 'xiaohongshu',
    name: '小红书',
    needLogin: true,
    build: (q) => `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(q)}`
  }
]

const DEFAULT_LIBRARY = [
  {
    id: 'demo-1',
    url: 'https://zhuanlan.zhihu.com/p/2063023595866132681',
    title: '我用豆包做了一个可爱的 AI 桌宠（附具体操作步骤）',
    tags: ['阅读', 'AI'],
    createdAt: Date.now() - 86400000
  },
  {
    id: 'demo-2',
    url: 'https://www.bilibili.com/video/BV1xx411c7mD',
    title: 'Electron 打包踩坑记录',
    tags: ['视频', 'Electron'],
    createdAt: Date.now() - 172800000
  },
  {
    id: 'demo-3',
    url: 'https://sspai.com/post/12345',
    title: '怎么给桌面应用做透明窗口',
    tags: ['阅读', '设计'],
    createdAt: Date.now() - 259200000
  }
]

const DEFAULT_ROOM_RESOURCES = [
  {
    id: 'r-demo-1',
    kind: 'file',
    path: 'C:\\Users\\demo\\Desktop\\选题草稿.txt',
    title: '选题草稿.txt',
    ext: 'TXT',
    addedAt: Date.now() - 3600000
  },
  {
    id: 'r-demo-2',
    kind: 'link',
    url: 'https://www.zhihu.com/question/123456',
    title: '专注类工具为什么难坚持',
    tags: ['阅读'],
    addedAt: Date.now() - 7200000
  }
]

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
  return value
}

function iconFor(sample) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="22" fill="${sample.color}"/><text x="50%" y="54%" font-size="46" font-family="Segoe UI, sans-serif" font-weight="600" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${sample.emoji}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function toApp(sample) {
  return { path: `preview://${sample.id}`, name: sample.name, icon: iconFor(sample) }
}

function sampleById(id) {
  return SAMPLE_APPS.find((item) => item.id === id)
}

function savedAppIds() {
  return read('preview:apps', null)
}

function customPlatforms() {
  return read('preview:platforms', [])
}

function saveCustomPlatforms(list) {
  return write('preview:platforms', list)
}

function platformList() {
  return [
    ...BUILTIN_PLATFORMS.map(({ id, name, needLogin }) => ({ id, name, needLogin, custom: false })),
    ...customPlatforms().map(({ id, name }) => ({ id, name, needLogin: false, custom: true }))
  ]
}

function openUrl(url) {
  const win = window.open(url, '_blank', 'noopener')
  if (!win) throw new Error('浏览器拦截了新标签页，请允许弹出窗口')
}

export function installWebPreview() {
  const libraryKey = 'preview:library'
  const roomKey = 'preview:roomres'
  if (!localStorage.getItem(libraryKey)) write(libraryKey, DEFAULT_LIBRARY)
  if (!localStorage.getItem(roomKey)) write(roomKey, DEFAULT_ROOM_RESOURCES)
  // 预置几个示例 App，房间一打开就是满的；点「添加 App」仍可模拟挑选过程
  if (!localStorage.getItem('preview:apps')) write('preview:apps', ['wx', 'bili', 'zhihu', 'music'])

  window.worknest = {
    isPreview: true,
    versions: {
      electron: '网页预览',
      chrome: (navigator.userAgent.match(/Chrome\/[\d.]+/) || [''])[0],
      node: '—'
    },

    flags: async () => ({ demo: false }),

    apps: {
      list: async () => {
        const ids = savedAppIds()
        if (!ids) return { configured: false, apps: [] }
        const apps = ids.map(sampleById).filter(Boolean).map(toApp)
        return { configured: true, apps }
      },
      candidates: async () => SAMPLE_APPS.map(toApp),
      save: async (paths) => {
        const ids = (paths || []).map((p) => String(p).replace('preview://', ''))
        write('preview:apps', ids)
        return true
      },
      add: async () => null,
      launch: async () => {
        throw new Error('网页预览不能真的启动应用，下载桌面版试试')
      }
    },

    search: {
      platforms: async () => platformList(),
      addPlatform: async (input) => {
        const name = String(input?.name ?? '').trim()
        const template = String(input?.template ?? '').trim()
        if (!name) throw new Error('平台名字不能为空')
        if (!/^https?:\/\//i.test(template)) throw new Error('搜索地址要以 http:// 或 https:// 开头')
        if (!template.includes('{q}')) throw new Error('地址里要有一个 {q}，用来放要搜的问题')
        const list = customPlatforms()
        list.push({ id: `custom-${Date.now()}`, name: name.slice(0, 20), template })
        saveCustomPlatforms(list)
        return platformList()
      },
      removePlatform: async (id) => {
        saveCustomPlatforms(customPlatforms().filter((item) => item.id !== id))
        return platformList()
      },
      open: async (ids, query) => {
        const q = String(query ?? '').trim()
        if (!q) throw new Error('搜索内容为空')
        const all = [...BUILTIN_PLATFORMS, ...customPlatforms().map((item) => ({
          id: item.id,
          name: item.name,
          build: (value) => item.template.split('{q}').join(encodeURIComponent(value))
        }))]
        const opened = []
        for (const id of ids) {
          const platform = all.find((item) => item.id === id)
          if (!platform) continue
          openUrl(platform.build(q))
          opened.push(id)
        }
        return opened
      },
      announce: () => {}
    },

    library: {
      list: async () => read(libraryKey, []),
      add: async ({ url, title, tags }) => {
        const items = read(libraryKey, [])
        const clean = String(url ?? '').trim()
        if (!clean) throw new Error('没有粘贴任何内容')
        items.unshift({
          id: `lib-${Date.now()}`,
          url: /^https?:\/\//i.test(clean) ? clean : `https://${clean}`,
          title: String(title ?? '').trim(),
          tags: Array.isArray(tags) ? tags : [],
          createdAt: Date.now()
        })
        return write(libraryKey, items)
      },
      remove: async (id) => write(libraryKey, read(libraryKey, []).filter((item) => item.id !== id)),
      updateTags: async (id, tags) =>
        write(
          libraryKey,
          read(libraryKey, []).map((item) => (item.id === id ? { ...item, tags } : item))
        ),
      open: async (url) => openUrl(url)
    },

    roomres: {
      list: async () => read(roomKey, []),
      addFiles: async () => {
        const items = read(roomKey, [])
        items.unshift({
          id: `file-${Date.now()}`,
          kind: 'file',
          path: 'C:\\Users\\demo\\Desktop\\参考图.png',
          title: '参考图.png',
          ext: 'PNG',
          addedAt: Date.now()
        })
        return write(roomKey, items)
      },
      addFromLibrary: async (ids) => {
        const wanted = new Set(ids || [])
        const items = read(roomKey, [])
        const picked = read(libraryKey, []).filter((item) => wanted.has(item.id))
        for (const entry of picked) {
          items.unshift({
            id: `room-${Date.now()}-${entry.id}`,
            kind: 'link',
            url: entry.url,
            title: entry.title || entry.url,
            tags: entry.tags ?? [],
            addedAt: Date.now()
          })
        }
        return write(roomKey, items)
      },
      remove: async (id) => write(roomKey, read(roomKey, []).filter((item) => item.id !== id)),
      open: async (item) => {
        if (item?.kind === 'file') throw new Error('网页预览不能打开本地文件，下载桌面版试试')
        openUrl(item.url)
      }
    },

    dnd: {
      openSettings: async () => {
        window.alert('网页预览无法打开系统设置。桌面版会跳到「通知」设置页，引导你打开勿扰。')
      }
    },

    work: { set: () => {}, get: async () => false },
    pet: {
      dragStart: () => {},
      dragEnd: () => {},
      savePosition: () => {},
      openMain: () => {},
      onWork: () => () => {}
    },
    bubble: { onShow: () => () => {} },
    checkin: {
      show: async () => {
        window.alert('网页预览没有桌宠窗口，「一小时互动」请在桌面版体验。')
      },
      answer: () => {},
      hide: () => {},
      onShow: () => () => {},
      onClosing: () => () => {}
    }
  }
}
