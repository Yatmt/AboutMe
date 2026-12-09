import type { SkillItem } from "@/types/skillsConfig";

export const skillsData: SkillItem[] = [
	{
		name: "TypeScript",
		description: "主力前端与工具链开发语言，用于桌面端、翻译平台与主题定制。",
		icon: "simple-icons:typescript",
		category: "frontend",
		level: "advanced",
	},
	{
		name: "Vue",
		description: "构建 LoArchive 等跨平台应用界面的核心框架。",
		icon: "simple-icons:vuedotjs",
		category: "frontend",
		level: "advanced",
	},
	{
		name: "Material 3 Expressive",
		description: "深度实践 @m3e/web 动态色彩、弹性曲线与富有表现力的交互组件。",
		icon: "material-symbols:palette-outline-rounded",
		category: "frontend",
		level: "advanced",
	},
	{
		name: "Tauri",
		description: "用轻量 Web 技术栈打包高性能跨平台桌面应用。",
		icon: "simple-icons:tauri",
		category: "frontend",
		level: "intermediate",
	},
	{
		name: "CSS / Stylus",
		description: "复杂维基皮肤魔改、毛玻璃质感、动态主题变量与响应式排版。",
		icon: "simple-icons:css3",
		category: "frontend",
		level: "expert",
	},
	{
		name: "Python",
		description: "应用后端、自动化脚本、数据处理与字形几何重构引擎。",
		icon: "simple-icons:python",
		category: "backend",
		level: "advanced",
	},
	{
		name: "Node.js",
		description: "全栈 Web 服务、前端工程构建与自动化发布流程。",
		icon: "simple-icons:nodedotjs",
		category: "backend",
		level: "intermediate",
	},
	{
		name: "Docker & WSL2",
		description: "本地容器化部署 MediaWiki 测试环境与 Linux 开发工作流。",
		icon: "simple-icons:docker",
		category: "backend",
		level: "intermediate",
	},
	{
		name: "MediaWiki & Citizen",
		description: "站务治理、Citizen 皮肤深度定制、简繁本地化脚本与模板体系搭建。",
		icon: "simple-icons:mediawiki",
		category: "wiki",
		level: "expert",
	},
	{
		name: "Lua (Scribunto)",
		description: "编写高性能维基数据模块，规避昂贵解析器函数开销。",
		icon: "simple-icons:lua",
		category: "wiki",
		level: "advanced",
	},
	{
		name: "FontTools 字体工程",
		description: "程序化处理 OpenType 轮廓、多边形削角、度量和多字库合并。",
		icon: "material-symbols:font-download-outline-rounded",
		category: "wiki",
		level: "advanced",
	},
	{
		name: "DaVinci Resolve",
		description: "视频剪辑、调色、字幕节奏同步与 PV 后期合成。",
		icon: "simple-icons:davinciresolve",
		category: "creative",
		level: "advanced",
	},
	{
		name: "GIMP",
		description: "矢量/位图图标制作、维基背景纹理加工与封面设计。",
		icon: "simple-icons:gimp",
		category: "creative",
		level: "intermediate",
	},
];

export function getSkillsList(): SkillItem[] {
	return skillsData;
}
