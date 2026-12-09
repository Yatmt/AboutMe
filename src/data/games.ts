import type { GameItem } from "@/types/gamesConfig";

export const gamesData: GameItem[] = [
	{
		id: "roblox-doors",
		name: "DOORS",
		developer: "LSPLASH",
		category: "horror",
		status: "playing",
		cover: "https://static.wikitide.net/doorswiki/2/22/Main_page_carousel_landing.webp",
		icon: "material-symbols:door-front-outline-rounded",
		rating: 5,
		platform: "PC / Roblox",
		year: "2022",
		tags: ["Horror", "Co-op", "Wiki Admin"],
		description:
			"推开一扇又一扇门，在酒店、矿井与各路实体的追逐中摸索机制。深度入坑并维护着 DOORS 中文维基、中文创意维基、中维圆方字体与翻译平台。",
		link: "https://zh.doorsgame.wiki",
		featured: true,
	},
	{
		id: "minecraft",
		name: "Minecraft",
		developer: "Mojang Studios",
		category: "sandbox",
		status: "playing",
		cover: "assets/games/minecraft-hero.jpg",
		icon: "material-symbols:widgets-rounded",
		rating: 5,
		platform: "PC",
		year: "2011",
		tags: ["Sandbox", "Survival", "Building"],
		description:
			"无限可能的方块沙盒世界，建造、生存与折腾各类玩法和模组。",
		link: "https://www.minecraft.net/",
		featured: true,
	},
];
