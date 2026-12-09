export interface CompassEntry {
	label: string;
	href: string;
	note?: string;
	icon?: string;
	image?: string;
}

export interface CompassShelf {
	key: string;
	name: string;
	icon?: string;
	blurb?: string;
	entries: CompassEntry[];
}

export const compassData: CompassShelf[] = [
	{
		key: "sites",
		name: "自建站点与项目",
		icon: "material-symbols:rocket-launch-outline-rounded",
		blurb: "我平时在维护的维基、工具与开源项目",
		entries: [
			{
				label: "DOORS 中文维基",
				href: "https://zh.doorsgame.wiki",
				note: "Roblox《DOORS》中文百科",
				image: "/assets/projects/doors-wiki-zh.webp",
			},
			{
				label: "DOORS 中文创意维基",
				href: "https://doors.yatmt.site",
				note: "DOORS 同人创作与二创设定维基",
				image: "https://static.wikitide.net/doorscnfansfanonhubwiki/6/6f/Logo.svg",
			},
			{
				label: "中维圆方字体预览",
				href: "https://doorswiki.github.io/font",
				note: "开源 DOORS 风格中文字体在线试打",
				image: "/assets/projects/zhongweiyuanfang.svg",
			},
			{
				label: "DOORS 翻译平台",
				href: "https://translate.yatmt.site",
				note: "维基词条与趣闻协作翻译站",
				image: "/assets/projects/doors-translate.png",
			},
			{
				label: "LoArchive",
				href: "https://github.com/Yatmt/LoArchive",
				note: "Python + Vue + Tauri + M3E 归档工具",
				image: "/assets/projects/loarchive.png",
			},
			{
				label: "中维圆方仓库",
				href: "https://github.com/doorswiki/font",
				note: "字体源码与构建脚本",
				icon: "fa7-brands:github",
			},
		],
	},
	{
		key: "social",
		name: "社交与频道",
		icon: "material-symbols:alternate-email-rounded",
		blurb: "在其他平台找到 Yatmt",
		entries: [
			{
				label: "GitHub",
				href: "https://github.com/Yatmt",
				note: "@Yatmt 开源代码与项目",
				icon: "fa7-brands:github",
			},
			{
				label: "Bilibili",
				href: "https://space.bilibili.com/517013017",
				note: "视频、PV 与日常整活",
				icon: "fa7-brands:bilibili",
			},
			{
				label: "YouTube",
				href: "https://www.youtube.com/yatmt",
				note: "视频归档与频道",
				icon: "fa7-brands:youtube",
			},
			{
				label: "X (Twitter)",
				href: "https://x.com/yar_1991_0628",
				note: "@yar_1991_0628",
				icon: "fa7-brands:x-twitter",
			},
		],
	},
	{
		key: "dev",
		name: "常用开发与设计参考",
		icon: "material-symbols:code-rounded",
		blurb: "写代码、做主题和调动效时常开的工具",
		entries: [
			{
				label: "Material Design 3",
				href: "https://m3.material.io",
				note: "M3 / M3E 设计规范与色彩系统",
				icon: "material-symbols:palette-outline-rounded",
			},
			{
				label: "Iconify",
				href: "https://icon-sets.iconify.design",
				note: "开源矢量图标检索",
				icon: "material-symbols:star-outline-rounded",
			},
			{
				label: "MDN Web Docs",
				href: "https://developer.mozilla.org",
				note: "Web 标准权威文档",
				icon: "material-symbols:menu-book-rounded",
			},
			{
				label: "Astro Docs",
				href: "https://docs.astro.build",
				note: "本站底层框架文档",
				icon: "simple-icons:astro",
			},
		],
	},
];
