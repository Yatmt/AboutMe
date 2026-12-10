import type { PageMeta } from "./pageMeta.ts";

export type KnownMomentPlatform =
	| "site"
	| "github"
	| "bilibili"
	| "youtube"
	| "x";

export interface MomentSourceMeta {
	/** 平台标识："site" | "github" | "bilibili" | "youtube" | "x" 或任意自定义平台名 */
	platform: string;
	/** 可选自定义平台展示名（不填则自动映射为 站内 / GitHub / Bilibili / YouTube / X） */
	platformLabel?: string;
	/** 原平台动态/视频/Release 链接 */
	url?: string;
	/** 原平台标题（如视频标题、仓库/Release 名、推文标题等） */
	title?: string;
	/** 原平台正文摘要/原始文案 */
	summary?: string;
	/** 原平台封面缩略图 URL */
	cover?: string;
}

export interface RemoteMomentPayload {
	/** 唯一 ID（用于去重与 captionOverrides 文案覆盖） */
	id: string;
	/** 发布时间（ISO 字符串或毫秒/秒级时间戳） */
	published: string | number;
	/** 来源平台："site" | "github" | "bilibili" | "youtube" | "x" 等，默认 "site" */
	platform?: string;
	/** 可选自定义平台名称 */
	platformLabel?: string;
	/** 自定义展示文案（优先级高于 content/text；支持换行与自动识别链接） */
	caption?: string;
	/** 别名：自定义展示文案 */
	customText?: string;
	/** 别名：展示文案 */
	displayText?: string;
	/** 原文/正文内容（未设置 caption 时作为主文案显示） */
	content?: string;
	/** 别名：原文内容 */
	text?: string;
	/** 原平台链接 */
	url?: string;
	/** 别名：原平台链接 */
	sourceUrl?: string;
	/** 原平台标题（如视频标题、Release 标题） */
	title?: string;
	/** 别名：原平台标题 */
	sourceTitle?: string;
	/** 原平台摘要（当写了自定义 caption 时，原文可放在这里展示为引用卡片） */
	summary?: string;
	/** 别名：原平台摘要 */
	sourceSummary?: string;
	/** 原平台封面图 */
	cover?: string;
	/** 别名：原平台封面图 */
	sourceCover?: string;
	/** 附图列表（支持纯 URL 字符串数组或 { src, alt } 数组） */
	images?: Array<string | { src: string; alt?: string }>;
	/** 标签 */
	tags?: string[];
	/** 地点 */
	location?: string;
	/** 心情 Iconify 图标名 */
	mood?: string;
	/** 是否置顶 */
	pinned?: boolean;
}

export interface MomentsConfig extends PageMeta {
	/**
	 * 可选：自建服务器的多平台动态聚合 JSON 接口 URL（需开启 CORS）。
	 * 支持直接返回 RemoteMomentPayload[]，或返回 { items: RemoteMomentPayload[] } / { moments: [...] } / { data: [...] }。
	 */
	feedUrl?: string;
	/**
	 * 可选：按动态 id 覆写展示文案（优先级最高，会覆盖服务端返回的 caption/content）。
	 * 例如：{ "bili-123456": "今天顺手发了个新视频，欢迎来踩！" }
	 */
	captionOverrides?: Record<string, string>;
}
