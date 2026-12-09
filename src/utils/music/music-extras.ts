export interface LyricLine {
	readonly time: number;
	readonly text: string;
	readonly translation?: string;
}

export interface MusicReactivePayload {
	readonly playing: boolean;
	readonly trackId: string | null;
	readonly title: string;
	readonly currentTime: number;
	readonly duration: number;
	readonly trackChanged: boolean;
}

export const MUSIC_REACTIVE_EVENT = "shirone:music-reactive";
export const COVER_THEME_STORAGE_KEY = "shirone:music-cover-theme";
export const LYRICS_OPEN_STORAGE_KEY = "shirone:music-lyrics-open";

declare global {
	interface Window {
		__shironeMusicReactive?: MusicReactivePayload;
	}
}

export function dispatchMusicReactive(payload: MusicReactivePayload): void {
	if (typeof window === "undefined") return;
	window.__shironeMusicReactive = payload;
	window.dispatchEvent(
		new CustomEvent<MusicReactivePayload>(MUSIC_REACTIVE_EVENT, {
			detail: payload,
		}),
	);
}

/** Parse standard LRC text (supporting multiple timestamps per line and merged translations). */
export function parseLrc(raw: string): LyricLine[] {
	if (!raw || !raw.trim()) return [];
	const timeTagRe = /\[(\d{1,3}):(\d{1,2})(?:\.(\d{1,3}))?\]/g;
	const byTime = new Map<number, string[]>();

	for (const rawLine of raw.split(/\r?\n/)) {
		const times: number[] = [];
		let match: RegExpExecArray | null = null;
		timeTagRe.lastIndex = 0;
		while ((match = timeTagRe.exec(rawLine)) !== null) {
			const min = Number(match[1]);
			const sec = Number(match[2]);
			const fracRaw = match[3] ?? "0";
			const frac =
				fracRaw.length === 1
					? Number(fracRaw) * 0.1
					: fracRaw.length === 2
						? Number(fracRaw) * 0.01
						: Number(fracRaw) * 0.001;
			if (Number.isFinite(min) && Number.isFinite(sec)) {
				times.push(Math.round((min * 60 + sec + frac) * 100) / 100);
			}
		}
		if (times.length === 0) continue;
		const text = rawLine.replace(timeTagRe, "").trim();
		if (!text) continue;
		for (const t of times) {
			const existing = byTime.get(t);
			if (existing) {
				if (!existing.includes(text)) existing.push(text);
			} else {
				byTime.set(t, [text]);
			}
		}
	}

	const hasHan = (s: string) => /[\u4e00-\u9fff]/.test(s);
	const hasKana = (s: string) => /[\u3040-\u30ff]/.test(s);
	const isLikelyZh = (s: string) => hasHan(s) && !hasKana(s);
	const inlineBilingualRe = /^(.+?)\s*[（(]([^()（）]*[\u4e00-\u9fff][^()（）]*)[)）]$/;

	return [...byTime.entries()]
		.sort((a, b) => a[0] - b[0])
		.map(([time, parts]) => {
			if (parts.length === 1) {
				const m = parts[0].match(inlineBilingualRe);
				if (m) {
					const orig = m[1].trim();
					const zh = m[2].trim();
					if (orig && zh && !isLikelyZh(orig)) {
						return { time, text: zh, translation: orig };
					}
				}
				return { time, text: parts[0], translation: undefined };
			}

			// Same-timestamp multi-line bilingual lyrics: put Chinese on top, original below
			const zhIdx = parts.findIndex((p) => isLikelyZh(p));
			if (zhIdx > 0) {
				const zh = parts[zhIdx];
				const rest = parts.filter((_, i) => i !== zhIdx).join(" / ");
				return { time, text: zh, translation: rest || undefined };
			}
			return {
				time,
				text: parts[0],
				translation: parts.slice(1).join(" / "),
			};
		});
}

const lyricsCache = new Map<string, LyricLine[]>();

export async function loadTrackLyrics(
	lrcSource: string | undefined,
): Promise<LyricLine[]> {
	const trimmed = lrcSource?.trim();
	if (!trimmed) return [];

	const cached = lyricsCache.get(trimmed);
	if (cached) return cached;

	let raw = trimmed;
	if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
		try {
			const controller = new AbortController();
			const timer = setTimeout(() => controller.abort(), 6000);
			try {
				const res = await fetch(trimmed, { signal: controller.signal });
				if (!res.ok) return [];
				raw = await res.text();
			} finally {
				clearTimeout(timer);
			}
		} catch {
			return [];
		}
	}

	const parsed = parseLrc(raw);
	lyricsCache.set(trimmed, parsed);
	return parsed;
}

export function findActiveLyricIndex(
	lines: readonly LyricLine[],
	currentTime: number,
): number {
	if (lines.length === 0) return -1;
	// Small 0.15s look-ahead so lyric highlight feels crisp on beat
	const t = currentTime + 0.15;
	let lo = 0;
	let hi = lines.length - 1;
	let ans = -1;
	while (lo <= hi) {
		const mid = (lo + hi) >> 1;
		if (lines[mid].time <= t) {
			ans = mid;
			lo = mid + 1;
		} else {
			hi = mid - 1;
		}
	}
	return ans;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
	const rn = r / 255;
	const gn = g / 255;
	const bn = b / 255;
	const max = Math.max(rn, gn, bn);
	const min = Math.min(rn, gn, bn);
	const d = max - min;
	const l = (max + min) / 2;
	if (d === 0) return [0, 0, l];
	const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
	let h = 0;
	if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
	else if (max === gn) h = (bn - rn) / d + 2;
	else h = (rn - gn) / d + 4;
	return [h * 60, s, l];
}

function hashSeedHue(seed: string): number {
	let hash = 2166136261;
	for (let i = 0; i < seed.length; i++) {
		hash ^= seed.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}
	return Math.abs(hash) % 360;
}

const coverHueCache = new Map<string, number>();

/**
 * Extract dominant vibrant hue (0–359) from a track cover image.
 * Falls back gracefully to a deterministic track-based hue if the remote CDN blocks CORS canvas reads.
 */
export async function extractHueFromCover(
	coverUrl: string | undefined,
	fallbackSeed: string,
): Promise<number> {
	const key = coverUrl?.trim() || `seed:${fallbackSeed}`;
	const cached = coverHueCache.get(key);
	if (cached !== undefined) return cached;

	if (coverUrl && typeof document !== "undefined") {
		const extracted = await new Promise<number | null>((resolve) => {
			const img = new Image();
			img.crossOrigin = "anonymous";
			img.decoding = "async";
			const timer = setTimeout(() => resolve(null), 5000);
			img.onload = () => {
				clearTimeout(timer);
				try {
					const size = 24;
					const canvas = document.createElement("canvas");
					canvas.width = size;
					canvas.height = size;
					const ctx = canvas.getContext("2d", { willReadFrequently: true });
					if (!ctx) {
						resolve(null);
						return;
					}
					ctx.drawImage(img, 0, 0, size, size);
					const { data } = ctx.getImageData(0, 0, size, size);
					let sumSin = 0;
					let sumCos = 0;
					let weightSum = 0;
					for (let i = 0; i < data.length; i += 4) {
						if (data[i + 3] < 128) continue;
						const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
						// Ignore near-gray, near-black, and near-white pixels
						if (s < 0.18 || l < 0.12 || l > 0.9) continue;
						const weight = s * s * (1 - Math.abs(l - 0.5) * 1.4);
						const rad = (h * Math.PI) / 180;
						sumSin += Math.sin(rad) * weight;
						sumCos += Math.cos(rad) * weight;
						weightSum += weight;
					}
					if (weightSum <= 0.001) {
						resolve(null);
						return;
					}
					let deg = (Math.atan2(sumSin, sumCos) * 180) / Math.PI;
					if (deg < 0) deg += 360;
					resolve(Math.round(deg) % 360);
				} catch {
					resolve(null);
				}
			};
			img.onerror = () => {
				clearTimeout(timer);
				resolve(null);
			};
			img.src = coverUrl;
		});

		if (extracted !== null) {
			coverHueCache.set(key, extracted);
			return extracted;
		}
	}

	const fallback = hashSeedHue(fallbackSeed);
	coverHueCache.set(key, fallback);
	return fallback;
}
