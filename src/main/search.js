import { shell } from 'electron'

/**
 * 内置平台的「搜索结果页」直链。
 * 直接落到结果页，绕过首页推荐流——这是这个产品存在的原因。
 */
const BUILTIN = [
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

function customToEntry(platform) {
  return {
    id: platform.id,
    name: platform.name,
    needLogin: false,
    custom: true,
    build: (q) => platform.template.split('{q}').join(encodeURIComponent(q))
  }
}

/** 内置 + 自定义平台，交给渲染层渲染 */
export function listPlatforms(custom = []) {
  return [
    ...BUILTIN.map(({ id, name, needLogin }) => ({ id, name, needLogin, custom: false })),
    ...custom.map(({ id, name }) => ({ id, name, needLogin: false, custom: true }))
  ]
}

export function normalizePlatform({ name, template }) {
  const cleanName = String(name ?? '').trim()
  const cleanTemplate = String(template ?? '').trim()
  if (!cleanName) throw new Error('平台名字不能为空')
  if (!/^https?:\/\//i.test(cleanTemplate)) throw new Error('搜索地址要以 http:// 或 https:// 开头')
  if (!cleanTemplate.includes('{q}')) throw new Error('地址里要有一个 {q}，用来放要搜的问题')
  return {
    id: `custom-${Date.now()}`,
    name: cleanName.slice(0, 20),
    template: cleanTemplate
  }
}

/** 用系统默认浏览器打开所选平台的搜索结果页 */
export async function openSearch(platformIds, query, custom = []) {
  const q = String(query ?? '').trim()
  if (!q) throw new Error('搜索内容为空')

  const all = [...BUILTIN, ...custom.map(customToEntry)]
  const opened = []
  for (const id of platformIds) {
    const platform = all.find((item) => item.id === id)
    if (!platform) continue
    await shell.openExternal(platform.build(q))
    opened.push(id)
  }
  return opened
}
