#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'

const title = process.argv.slice(2).join(' ').trim()
if (!title) {
  console.error('用法: npm run new:post -- "文章标题"')
  process.exit(1)
}

const now = new Date()
const pad = (n) => String(n).padStart(2, '0')
const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

const slugBase = title
  .toLowerCase()
  .replace(/[^\p{L}\p{N}\s-]/gu, '')
  .trim()
  .replace(/\s+/g, '-')

const filename = `${date}-${slugBase || 'post'}.md`
const targetDir = path.resolve('src/content/blog')
const targetFile = path.join(targetDir, filename)

fs.mkdirSync(targetDir, { recursive: true })

if (fs.existsSync(targetFile)) {
  console.error(`文件已存在: ${targetFile}`)
  process.exit(1)
}

const template = `---
title: "${title.replace(/"/g, '\\"')}"
description: ""
pubDate: ${date}
category: ""
tags: []
pinned: false
draft: false
---

`

fs.writeFileSync(targetFile, template, 'utf8')
console.log(`已创建文章: src/content/blog/${filename}`)
