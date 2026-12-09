import { getCollection, type CollectionEntry } from 'astro:content'
import { site } from '@/data/site'

export type BlogPost = CollectionEntry<'blog'>

export async function getPublishedPosts(): Promise<BlogPost[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft)
  return posts.sort((a, b) => {
    if (a.data.pinned !== b.data.pinned) return a.data.pinned ? -1 : 1
    return b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
  })
}

export function getAllCategories(posts: BlogPost[]): { category: string; count: number }[] {
  const map = new Map<string, number>()
  for (const post of posts) {
    const cat = post.data.category.trim()
    if (!cat) continue
    map.set(cat, (map.get(cat) ?? 0) + 1)
  }
  return [...map.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category, 'zh-CN'))
}

export function getAllTags(posts: BlogPost[]): { tag: string; count: number }[] {
  const map = new Map<string, number>()
  for (const post of posts) {
    for (const tag of post.data.tags) {
      map.set(tag, (map.get(tag) ?? 0) + 1)
    }
  }
  return [...map.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-CN'))
}

export function groupPostsByYear(posts: BlogPost[]): { year: number; posts: BlogPost[] }[] {
  const map = new Map<number, BlogPost[]>()
  for (const post of posts) {
    const year = post.data.pubDate.getFullYear()
    const list = map.get(year) ?? []
    list.push(post)
    map.set(year, list)
  }
  return [...map.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, items]) => ({ year, posts: items }))
}

export function countWords(body?: string): number {
  if (!body) return 0
  const cleaned = body.replace(/```[\s\S]*?```/g, ' ').replace(/[#>*_`[\]()!-]/g, ' ')
  const cjk = (cleaned.match(/[\u4e00-\u9fff]/g) ?? []).length
  const latin = (cleaned.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_]+/g) ?? []).length
  return cjk + latin
}

export function estimateReadingMinutes(body?: string): number {
  if (!body) return 1
  const cjk = (body.match(/[\u4e00-\u9fff]/g) ?? []).length
  const latin = (body.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_]+/g) ?? []).length
  return Math.max(1, Math.ceil(cjk / 350 + latin / 200))
}

export function getSiteStats(posts: BlogPost[]) {
  const categories = getAllCategories(posts)
  const tags = getAllTags(posts)
  const totalWords = posts.reduce((acc, post) => acc + countWords(post.body), 0)
  const start = new Date(site.startDate).getTime()
  const now = Date.now()
  const uptimeDays = Math.max(1, Math.floor((now - start) / 86_400_000) + 1)
  const lastUpdated = posts[0]?.data.updatedDate ?? posts[0]?.data.pubDate ?? null

  return {
    postCount: posts.length,
    categoryCount: categories.length,
    tagCount: tags.length,
    totalWords,
    uptimeDays,
    lastUpdated,
  }
}

export function formatDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function formatShortDate(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${m}-${d}`
}
