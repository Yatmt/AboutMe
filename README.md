# Yatmt Blog

基于 [Astro](https://astro.build/) 与 [@m3e/web](https://matraic.github.io/m3e/)（Material 3 Expressive Web Components）构建的个人博客。

## 本地开发

需要 Node.js 22+：

```bash
npm install
npm run dev
```

## 常用命令

- `npm run dev` — 启动本地开发服务器
- `npm run build` — 构建静态站点到 `dist/`
- `npm run preview` — 本地预览构建产物
- `npm run check` — 运行 Astro / TypeScript 类型检查
- `npm run new:post -- "文章标题"` — 在 `src/content/blog/` 生成新的 Markdown 文章模板

## 目录结构

- `src/content/blog/` — 博客文章（支持 `.md` 与 `.mdx`）
- `src/data/site.ts` — 站点信息、导航、主题种子色预设与社交链接
- `src/layouts/BaseLayout.astro` — M3E 主题壳、响应式导航栏与顶栏
- `src/scripts/m3e.ts` — `@m3e/web` 按需注册与明暗/种子色切换
- `src/styles/global.css` — Material 3 表面令牌与文章排版样式
