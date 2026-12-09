import type { AnnouncementConfig } from "@/types/announcementConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

export const announcementConfig: AnnouncementConfig = withUserConfig(
	"announcement",
	{
		title: "店内告示",
		content:
			"【紧急通告】本店后厨仅由一台冒烟的 WSL2 与三位不愿透露姓名的讲解员维持运转。入店请务必把每一口代码与每一帧动效吃干抹净——凡试图空腹逃单或对配菜提出异议者，将由大厅讲解员当场把你配了，且不予退还浏览器缓存。",
		closable: true,
		link: {
			enable: true,
			text: "立刻进后厨验菜",
			url: "/projects/",
			external: false,
		},
	},
);
