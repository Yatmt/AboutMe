import type { ProjectsConfig } from "@/types/projectsConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

export const projectsConfig: ProjectsConfig = withUserConfig("projects", {
	enable: true,
	title: "$t:projects",
	description: "$t:projectsBanner",
	categories: [
		{
			key: "app",
			label: "应用与工具",
			icon: "material-symbols:deployed-code-outline-rounded",
		},
		{
			key: "wiki",
			label: "维基与社区",
			icon: "material-symbols:menu-book-outline-rounded",
		},
		{
			key: "font",
			label: "字体与设计",
			icon: "material-symbols:font-download-outline-rounded",
		},
	],
});
