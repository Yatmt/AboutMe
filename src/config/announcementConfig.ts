import type { AnnouncementConfig } from "@/types/announcementConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

/**
 * 公告栏配置
 * 组件显示由 sidebarConfig 统一控制
 */
export const announcementConfig: AnnouncementConfig = withUserConfig(
	"announcement",
	{
		title: "",
		content: "欢迎来到 Yatmt 的个人博客。",
		closable: true,
		link: {
			enable: true,
			text: "GitHub",
			url: "https://github.com/Yatmt",
			external: true,
		},
	},
);
