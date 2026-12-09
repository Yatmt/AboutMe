import type { ProjectItem } from "@/types/projectsConfig";

export const projectsData: ProjectItem[] = [
	{
		key: "loarchive",
		title: "LoArchive",
		summary:
			"基于 Python + Vue + Tauri 构建的桌面与网页归档工具，前端全面采用 Material Design 3 Expressive（@m3e/web）动态主题、自适应导航与波浪进度动效。",
		category: "app",
		phase: "shipped",
		technologies: ["Python", "Vue", "Tauri", "@m3e/web", "TypeScript"],
		icon: "material-symbols:inventory-2-outline-rounded",
		featured: true,
		repository: "https://github.com/Yatmt/LoArchive",
		year: "2025–2026",
	},
	{
		key: "zhongweiyuanfang",
		title: "中维圆方",
		summary:
			"开源的 DOORS 风格中文多边形削角字体（SIL OFL 1.1），基于思源黑体 Heavy 通过脚本化几何重构生成，收录 33,746 个字符并融合自定义 DOORS 图标字形。",
		category: "font",
		phase: "shipped",
		technologies: ["Python", "FontTools", "SVG", "OpenType"],
		icon: "material-symbols:font-download-outline-rounded",
		featured: true,
		website: "https://doorswiki.github.io/font",
		repository: "https://github.com/doorswiki/font",
		year: "2026",
	},
	{
		key: "doors-wiki-zh",
		title: "DOORS 中文维基",
		summary:
			"托管于 Miraheze 的 Roblox《DOORS》中文百科，深度定制 Citizen 皮肤、木纹磨砂玻璃主题、简繁界面本地化脚本与站内 Bilibili 播放器支持。",
		category: "wiki",
		phase: "building",
		technologies: ["MediaWiki", "Citizen", "CSS", "JavaScript", "Docker"],
		icon: "material-symbols:door-front-outline-rounded",
		featured: true,
		website: "https://zh.doorsgame.wiki",
		year: "2024–2026",
	},
	{
		key: "doors-translation-platform",
		title: "DOORS 翻译平台",
		summary:
			"自建的 DOORS 维基词条与趣闻协作翻译校对平台，采用 @m3e/web 界面，支持简繁双语切换与 Wikitext 语法校验。",
		category: "app",
		phase: "building",
		technologies: ["TypeScript", "@m3e/web", "Node.js", "Wikitext"],
		icon: "material-symbols:translate-rounded",
		website: "https://translate.yatmt.site",
		year: "2026",
	},
	{
		key: "tbs-wiki-zh",
		title: "The Broken Script 中文维基",
		summary:
			"搭建于灰机 Wiki 的 Minecraft 模组《The Broken Script》中文资料站，采用黑红极简风格、自定义 TabberNeue 与高性能 Lua 数据模块。",
		category: "wiki",
		phase: "building",
		technologies: ["MediaWiki", "Lua", "CSS", "HuijiWiki"],
		icon: "material-symbols:terminal-rounded",
		year: "2026",
	},
];

export function getProjectsList(): ProjectItem[] {
	return projectsData;
}
