import type { GamesConfig } from "@/types/gamesConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

export const gamesConfig: GamesConfig = withUserConfig("games", {
	enable: true,
	title: "$t:games",
	description: "$t:gamesBanner",
	categories: [
		{
			key: "horror",
			label: "恐怖解谜",
			icon: "material-symbols:door-front-outline-rounded",
			description: "氛围感与机制拉满的恐怖冒险",
		},
		{
			key: "sandbox",
			label: "沙盒模组",
			icon: "material-symbols:widgets-rounded",
			description: "自由建造与模组折腾",
		},
		{
			key: "action",
			label: "动作冒险",
			icon: "material-symbols:swords-outline-rounded",
		},
		{
			key: "casual",
			label: "休闲派对",
			icon: "material-symbols:extension-outline-rounded",
		},
	],
});
