import { shell } from 'electron'

/**
 * 各平台的「搜索结果页」直链。
 * 直接落到结果页，绕过首页推荐流——这是这个产品存在的原因。
 */
const PLATFORMS = {
  bilibili: (q) => `https://search.bilibili.com/all?keyword=${encodeURIComponent(q)}`,
  zhihu: (q) => `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(q)}`,
  douyin: (q) => `https://www.douyin.com/search/${encodeURIComponent(q)}`,
  xiaohongshu: (q) => `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(q)}`
}

export function platforms() {
  return Object.keys(PLATFORMS)
}

/** 用系统默认浏览器打开所选平台的搜索结果页 */
export async function openSearch(platformIds, query) {
  const q = String(query ?? '').trim()
  if (!q) throw new Error('搜索内容为空')

  const opened = []
  for (const id of platformIds) {
    const build = PLATFORMS[id]
    if (!build) continue
    await shell.openExternal(build(q))
    opened.push(id)
  }
  return opened
}
