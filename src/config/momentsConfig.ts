import type { MomentsConfig } from "../types/momentsConfig.ts";
import { withUserConfig } from "../utils/config-overlay.ts";

/**
 * 动态页配置：
 * - 站内独立动态：直接在 `src/content/moments/*.md` 新建 Markdown 文件即可（也支持在 frontmatter 里挂载外链平台卡片与自定义文案）。
 * - 多平台整合：将你自建服务器提供的 JSON 聚合接口填入下方 `feedUrl`（需允许跨域 CORS），前端会自动拉取并与站内动态按时间合并展示。
 * - 自定义文案：既可以在服务器返回的每条数据里直接填 `caption` 字段，也可以在下方 `captionOverrides` 里按动态 `id` 覆写显示文案。
 */
export const momentsConfig: MomentsConfig = withUserConfig("moments", {
	enable: true,
	title: "$t:moments",
	description: "$t:momentsBanner",
	feedUrl: "https://moments.189-24-78-35.sslip.io/api/moments.json",
	captionOverrides: {},
});
