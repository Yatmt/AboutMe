# ARCHIVE

个人档案站。Astro 静态生成，GSAP 驱动动效，无追踪、无后端。

```bash
npm install
npm run dev          # 开发
npm run build        # 构建到 dist/
npm run preview      # 预览构建产物
npm run check        # 类型检查（astro check）
npm run new:post "标题"   # 新建笔记（默认 draft: true）
npm run smoke:motion     # 冒烟测试动效层（先 npm run build）
npm run smoke:gate       # 冒烟测试解谜线（同上）
```

## 视觉约定

- **克莱因蓝 `#002FA7` 是基线色。** 其余全部是 `--bg` / `--ink` / `--line` 之间的灰度。唯一的例外是解谜线的渗血阶梯（见下），它只由读者的行为触发；没有进入档案时一像素都不变。
- 瑞士栅格：`.wrap` 限宽 + `.grid-12` 12 列。
- 蓝图语言：1px 线、`.measure` 标注、`.infobox` 图框、`GeometricFrame` 浮动几何。
- 明暗主题通过 `[data-theme]` 挂在 `<html>` 上。

## 内容集合（Astro 7）

站点从 Astro 4 升到了 Astro 7，内容层走 Content Layer API。加内容或改 schema 之前先看这三条：

- 配置在 `src/content.config.ts`（旧位置是 `src/content/config.ts`），每个集合都要写 `loader`。这里用 `glob()` 按目录取文件，条目 id 就是文件名去掉扩展名。
- 渲染用 `render(entry)`（`entry.render()` 已被移除），链接和路由参数一律用 `entry.id`（`entry.slug` 已被移除）。Markdown 标题的 `heading.slug` 是另一件事，仍然有效。
- `z` 从 `astro/zod` 引入。`astro:content` 的再导出还能用但已废弃，Astro 8 会删掉。

## 动效层（`src/scripts/motion/`）

动效不是写在组件里的，而是一组往注册表里登记的效果模块，由一个内核统一调度。

```
kernel.ts      注册表、断点分级、失败隔离、装卸
state.ts       单帧总线 + 速度/滚动共享状态
guards.ts      选择器安全检查
index.ts       入口，只负责事件接线
effects/       intro reveal hero gate velocity parallax ambient ghosts grid hud progress
               cursor interactions navline marquee scramble draw countup magnetic filtergrid
```

注册顺序有两个约束：`intro` → `reveal`（reveal 等 intro 的握手），`reveal` → `hero`（hero 打散的是 reveal 建出来的 `.char`）。`gate` 与顺序无关，但排在 `hero` 之后读起来最顺。

### 两条必须遵守的规则

**1. CSS 和 GSAP 不能同时写同一个元素的 `transform`。**

带 `fill-mode: both` 的 CSS 关键帧优先级高于内联样式，会静默吃掉 GSAP 写进去的一切。所以：

- CSS 只负责**由类或伪类驱动的状态**：`:hover`、`:focus-visible`、`[data-theme]`。
- GSAP 负责**由滚动、指针、时间轴驱动的一切**。
- 静态偏移（固定挪 5px、倾斜 0.5°）算**布局**，用 `position/top/left` 写，不用 `transform`。倾斜用独立的 `rotate` 属性（它和 `transform` 不冲突）。
- 伪元素永远归 CSS。GSAP 想动它就通过自定义属性间接驱动。

**2. 绝不把伪元素选择器交给 GSAP。**

`gsap.utils.toArray('a::before')` 会把它直接转给 `querySelectorAll`，而伪元素不是合法选择器，**抛 `SyntaxError`**。这个异常发生在动画初始化回调里，会连带干掉后面注册的所有效果。

这不是假设——本站的动效层曾经就是这样整体失效的：`Animations.astro` 第 80 行的一句 `.sec-no::before` 让之后约 30 个效果（包括全部视差）从未执行过，而构建完全看不出来。所有选择器先过 `guards.ts` 的 `qa()`。

### 失败隔离

每个效果有独立的 `gsap.matchMedia` 上下文和独立的 `try/catch`。一个效果抛错只会杀掉它自己的 ScrollTrigger 并回滚它自己的内联样式，其余照常运行，`<html>` 上会留下 `data-motion-failed-<id>` 供排查。

### 断点分级

| tier | 条件 | 表现 |
|---|---|---|
| 0 | `prefers-reduced-motion: reduce` | 全部关闭，内容完全可见 |
| 1 | `max-width: 960px` | 幅度减半，无 HUD、无光标准星 |
| 2 | `min-width: 961px` | 完整 |

961/960 是刻意的：样式表的移动端断点是 `max-width: 960px`，之前动画用的是 `min-width: 960px`，两者在 960px 重叠，且 960px 以下完全没有动画。

### 页面切换

`BaseLayout` 引入了 `astro:transitions` 的 `ClientRouter`（Astro 5 起 `ViewTransitions` 改名为 `ClientRouter`）。注意两点：

- 提升后的模块脚本**在一次会话里只执行一次**，导航后必须靠 `astro:page-load` 监听器重新初始化，不能靠重新执行文件。
- `swapRootAttributes` 会剥掉 `<html>` 上所有不以 `data-astro-` 开头的属性，所以 `data-theme` 和 `js-motion` 每次导航后都要重建——见 `index.ts` 的 `reassertRootState`。

## 冒烟测试

`scripts/smoke-motion.mjs` 用 jsdom 加载构建产物，检查**每个效果有没有抛错**——也就是构建永远发现不了的那一类问题。

jsdom 已经在 `devDependencies` 里，`npm install` 之后就装好了，不用单独安装。它读的是构建产物，所以顺序不能反：

```bash
npm run build
npm run smoke:motion
```

## 解谜（ARCHIVE G）

站点上有一条不在导航里的解谜线：六个页面加一个改造过的 404。

**攻略不在这里。** 三把钥匙、五段答案、每一层的走法、每一关的设计意图，全都写在 `.gate/archive-g.md` —— `.gate/` 是未入库目录，和明文、凭据放在一起。仓库里只保留维护说明和色阶表；任何密钥、答案、解密流程都不入库。

### 渗血阶梯

打开一段，就把站点的器械再交给血阶一个面（`global.css` 末尾的 `ARCHIVE G — 渗血阶梯` 段）。逐阶累积，全站生效，进度存在 localStorage。

| 阶 | 触发 | 接管 |
|---|---|---|
| 1 | G—01 | 器械的墨 `--mark`：刻度、节点、图框的角 |
| 2 | G—02 | 线与回声层 |
| 3 | G—03 | 计量与图形填充 `--accent` |
| 4 | G—04 | 文字强调 `--blue-ink` + `body::before` 血渍 |
| 5 | G—05 | 交互面 |
| 封存 | 解封成功 | 身份本身 `--blue`，噪点层转暖 |

两个文字用的血（亮 `#8C1D18` 7.31:1 / 暗 `#DC7A6B` 6.33:1）是量出来的，`smoke:gate` 会把对比度当成构建期不变量守住。阶梯不靠混色：sRGB 里把蓝往血色调会塌成灰紫（`#002FA7` 混 40% `#8C1D18` 得到 `#38286E`，几乎看不出变化），所以是一面一面接管。

### 维护

```bash
npm run gate:seal    # .gate/epilogue.md + .gate/keys.json -> src/data/sealed.json
npm run gate:open    # 把封存正文解回 stdout
npm run smoke:gate   # 结构 / 行为 / 封存 / 反剧透 / 色阶对比度
```

- 明文与凭据在 `.gate/`（被忽略）。里面没有不可再生的东西：`gate:open` 能把正文从密文解回，三把钥匙是设计常数。
- 改完正文要重新 `gate:seal`。AAD 与 KDF 参数写死在 `src/lib/gate-crypto.ts`，浏览器与 `scripts/seal.mjs` 共用同一份实现，参数不会漂。
- 玩家侧复位：控制台 `__archive.erase("CONFIRM")`（页内终端 `erase CONFIRM` 同理）。
- `/g/*` 全部 `noindex`，不进导航、不进 RSS。唯一的公开线索是页脚那两个数：`Entries — 06 / Indexed — 05`（封存后变 06）。

## 已知情况

- 博客目前只有一篇占位笔记（`markdown-syntax-reference.md`，用来检查 Markdown 渲染）。它是**已发布**状态，所以 `/blog` 列表、RSS 和构建产物里都有它；想收起来就把 frontmatter 的 `draft` 改成 `true`。
- `@astrojs/sitemap` 仍未安装。它当初是在 Astro 4.16 上崩掉的——那时它会读一个 4.x 不提供的内部字段（`_routes`）。站点现在跑 Astro 7，要加回来得先确认该集成有兼容版本。
