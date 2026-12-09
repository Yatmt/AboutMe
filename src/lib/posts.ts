import { getCollection, type CollectionEntry } from 'astro:content'

export type BlogPost = CollectionEntry<'blog'>

export async function getPublishedPosts(): Promise<BlogPost[]> {
  const posts = await getCollection('blog', ({ data }) => !data.draft)
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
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

export function estimateReadingMinutes(body?: string): number {
  if (!body) return 1
  const cjk = (body.match(/[\u4e00-\u9fff]/g) ?? []).length
  const latin = (body.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_]+/g) ?? []).length
  const minutes = Math.ceil(cjk / 350 + latin / 200)
  return Math.max(1, minutes)
}
