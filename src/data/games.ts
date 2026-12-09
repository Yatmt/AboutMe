import type { GameItem } from "@/types/gamesConfig";

export const gamesData: GameItem[] = [
	{
		id: "roblox-doors",
		name: "DOORS",
		developer: "LSPLASH",
		category: "horror",
		status: "playing",
		icon: "material-symbols:door-front-outline-rounded",
		rating: 5,
		platform: "PC / Roblox",
		year: "2022",
		tags: ["Horror", "Co-op", "Wiki Admin"],
		description:
			"推开一扇又一扇门，在酒店、矿井与各路实体的追逐中摸索机制。深度入坑并维护着 DOORS 中文维基、中维圆方字体与翻译平台。",
		link: "https://zh.doorsgame.wiki",
		featured: true,
	},
	{
		id: "minecraft-tbs",
		name: "Minecraft（含 The Broken Script）",
		developer: "Mojang Studios",
		category: "sandbox",
		status: "playing",
		icon: "material-symbols:widgets-rounded",
		rating: 5,
		platform: "PC",
		year: "2011",
		tags: ["Sandbox", "Modded", "The Broken Script"],
		description:
			"无限可能的方块沙盒，常年折腾各种玩法与氛围向恐怖模组，也在灰机 Wiki 维护着《The Broken Script》中文资料站。",
		link: "https://www.minecraft.net/",
		featured: true,
	},
];
