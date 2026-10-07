import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

/*
 * Astro 6 removed legacy content collections, which is what this file used to
 * declare (a `type: 'content'` collection, from `src/content/config.ts`).
 * Two consequences:
 *
 *   - the file moves up one level, to `src/content.config.ts`
 *   - every collection declares a `loader`. `glob` reproduces exactly what the
 *     legacy collections did: one entry per matched file, the entry id being the
 *     path relative to `base` with the extension dropped. `base` resolves from
 *     the project root, not from this file.
 *
 * `z` comes from `astro/zod` now; the re-export from `astro:content` still works
 * but is deprecated and goes away in Astro 8.
 *
 * Entry ids replaced entry slugs: everything that read `entry.slug` now reads
 * `entry.id`. Markdown *heading* slugs (`heading.slug` in a RenderResult) are a
 * different thing and are unchanged.
 */

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
})

/**
 * Experiments — 做了一半的东西。
 *
 * 这个集合记录的是「没做完」而不是「做完了」：所以它比 blog 多出来的字段全部
 * 指向未完成状态：status 说明它现在是什么状态，progress 是粗到不能再粗的完成
 * 度，works / blocked 分开写「还能跑的部分」和「卡住的地方」。
 *
 * works 和 blocked 拆成两个数组，是因为一段自由文本很容易写成一段含糊的辩解；
 * 拆成条目之后，写不出来就说明这个实验没什么可记的。
 */
const experiments = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/experiments' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    /** 起手时间 */
    date: z.coerce.date(),
    /** 最后一次真的动它 */
    updated: z.coerce.date().optional(),
    status: z.enum(['active', 'paused', 'dormant', 'seed', 'abandoned']).default('seed'),
    /** 0–100，粗估 */
    progress: z.number().min(0).max(100).default(0),
    tags: z.array(z.string()).default([]),
    stack: z.array(z.string()).default([]),
    /** 现在还能跑起来的部分 */
    works: z.array(z.string()).default([]),
    /** 卡住的地方。这一项为空，说明它不该停在这 */
    blocked: z.array(z.string()).default([]),
    /** 下一步打算做什么。可以不写，但写了就得是真的下一步 */
    next: z.string().optional(),
    links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
    draft: z.boolean().default(false),
  }),
})

export const collections = { blog, experiments }