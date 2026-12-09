import type { AnimeIdentity } from "../types/animeConfig.ts";

export type AnimeStatus =
	| "watching"
	| "completed"
	| "planned"
	| "onHold"
	| "dropped";

export interface AnimeItem {
	title: string;
	cover?: string;
	link?: string;
	status: AnimeStatus;
	rating: number;
	year?: string;
	studio?: string;
	genre?: string[];
	description?: string;
	progress?: {
		current: number;
		total?: number;
	};
	identity?: AnimeIdentity;
}

export const animeData: AnimeItem[] = [];
