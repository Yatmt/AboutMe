import type { AnnouncementConfig } from "@/types/announcementConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

export const announcementConfig: AnnouncementConfig = withUserConfig(
	"announcement",
	{
		title: "店内告示",
		content:
			"欢迎光临刘诗琪餐厅！这里存放着 Yatmt 的开发项目、维基折腾笔记与日常碎片，欢迎去项目墙和罗盘逛逛。",
		closable: true,
		link: {
			enable: true,
			text: "去看看项目墙",
			url: "/projects/",
			external: false,
		},
	},
);
