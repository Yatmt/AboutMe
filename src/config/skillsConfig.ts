import type { SkillsConfig } from "@/types/skillsConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

export const skillsConfig: SkillsConfig = withUserConfig("skills", {
	enable: true,
	title: "$t:skills",
	description: "$t:skillsBanner",
	categories: [
		{
			key: "frontend",
			label: "前端与设计系统",
			icon: "material-symbols:web-rounded",
		},
		{
			key: "backend",
			label: "后端与工程",
			icon: "material-symbols:dns-rounded",
		},
		{
			key: "wiki",
			label: "维基与字形工程",
			icon: "material-symbols:menu-book-outline-rounded",
		},
		{
			key: "creative",
			label: "视频与视觉创作",
			icon: "material-symbols:movie-edit-outline-rounded",
		},
	],
});
