import type {
	MomentSourceMeta,
	RemoteMomentPayload,
} from "../types/momentsConfig.ts";
import type { MomentItem, PublicMomentItem } from "./content-utils.ts";

export interface PlatformVisualMeta {
	readonly key: string;
	readonly label: string;
	readonly icon: string;
}

const KNOWN_PLATFORMS: Record<string, PlatformVisualMeta> = {
	site: {
		key: "site",
		label: "站内",
		icon: "material-symbols:edit-note-rounded",
	},
	github: {
		key: "github",
		label: "GitHub",
		icon: "fa7-brands:github",
	},
	bilibili: {
		key: "bilibili",
		label: "Bilibili",
		icon: "fa7-brands:bilibili",
	},
	youtube: {
		key: "youtube",
		label: "YouTube",
		icon: "fa7-brands:youtube",
	},
	x: {
		key: "x",
		label: "X",
		icon: "fa7-brands:x-twitter",
	},
};

export function normalizePlatformKey(raw?: string): string {
	const v = (raw ?? "").trim().toLowerCase();
	if (!v || v === "local" || v === "blog" || v === "standalone") return "site";
	if (v === "twitter" || v === "x.com") return "x";
	if (v === "bili" || v === "b站") return "bilibili";
	if (v === "yt" || v === "ytb") return "youtube";
	if (v === "gh") return "github";
	return v;
}

export function getPlatformMeta(
	rawPlatform?: string,
	customLabel?: string,
): PlatformVisualMeta {
	const key = normalizePlatformKey(rawPlatform);
	const known = KNOWN_PLATFORMS[key];
	if (known) {
		return customLabel?.trim()
			? { ...known, label: customLabel.trim() }
			: known;
	}
	return {
		key,
		label: customLabel?.trim() || rawPlatform?.trim() || "其他",
		icon: "material-symbols:public-rounded",
	};
}

function escapeHtml(text: string): string {
	return text
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

function isSafeHttpUrl(value: string): boolean {
	return /^https?:\/\//i.test(value) || value.startsWith("/");
}

function normalizeImageUrl(value: string): string {
	return value.replace(/^http:\/\//i, "https://");
}

/** 将纯文本安全转换为段落 HTML（保留换行并自动转换 http/https 链接）。 */
export function renderPlainCaptionToHtml(raw: string): string {
	const trimmed = raw.trim();
	if (!trimmed) return "";
	const paragraphs = trimmed.split(/\n{2,}/);
	const urlRe = /(https?:\/\/[^\s<>"']+)/g;
	return paragraphs
		.map((para) => {
			const escaped = escapeHtml(para.trim());
			const linked = escaped.replace(
				urlRe,
				'<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>',
			);
			return `<p>${linked.replace(/\n/g, "<br>")}</p>`;
		})
		.join("");
}

function parsePublishedIso(raw: string | number | undefined): string {
	if (typeof raw === "number" && Number.isFinite(raw)) {
		const ms = raw < 1e12 ? raw * 1000 : raw;
		const d = new Date(ms);
		if (!Number.isNaN(d.getTime())) return d.toISOString();
	} else if (typeof raw === "string" && raw.trim()) {
		const d = new Date(raw.trim());
		if (!Number.isNaN(d.getTime())) return d.toISOString();
	}
	return new Date().toISOString();
}

export function normalizeRemoteMoment(
	raw: RemoteMomentPayload,
	index: number,
	captionOverrides: Record<string, string> = {},
): PublicMomentItem | null {
	if (!raw || typeof raw !== "object") return null;
	const id = String(raw.id ?? `remote-${index}`).trim();
	if (!id) return null;

	const platform = normalizePlatformKey(raw.platform);
	const platformLabel = raw.platformLabel?.trim() || undefined;

	const overrideCaption = captionOverrides[id]?.trim();
	const serverCaption = (
		raw.caption ??
		raw.customText ??
		raw.displayText ??
		""
	).trim();
	const originalText = (raw.content ?? raw.text ?? "").trim();

	const displayCaption = overrideCaption || serverCaption || originalText;
	const urlRaw = (raw.sourceUrl ?? raw.url ?? "").trim();
	const sourceUrl = urlRaw && isSafeHttpUrl(urlRaw) ? urlRaw : undefined;
	const sourceTitle = (raw.sourceTitle ?? raw.title ?? "").trim() || undefined;
	const explicitSummary = (raw.sourceSummary ?? raw.summary ?? "").trim();
	// 如果用户写了自定义文案，且服务端同时提供了原文，则把原文放进来源卡片摘要中展示
	const sourceSummary =
		explicitSummary ||
		((overrideCaption || serverCaption) &&
		originalText &&
		originalText !== displayCaption
			? originalText
			: undefined);
	const coverRaw = (raw.sourceCover ?? raw.cover ?? "").trim();
	const sourceCover =
		coverRaw && isSafeHttpUrl(coverRaw) ? normalizeImageUrl(coverRaw) : undefined;

	const hasSourceCard = Boolean(
		sourceUrl || sourceTitle || sourceSummary || sourceCover,
	);
	const source: MomentSourceMeta | undefined =
		hasSourceCard || platform !== "site"
			? {
					platform,
					platformLabel,
					url: sourceUrl,
					title: sourceTitle,
					summary: sourceSummary,
					cover: sourceCover,
				}
			: undefined;

	const images = Array.isArray(raw.images)
		? raw.images
				.map((img) => {
					if (typeof img === "string") {
						const src = img.trim();
						return src && isSafeHttpUrl(src)
							? { src: normalizeImageUrl(src), alt: "", thumbnailSrc: normalizeImageUrl(src) }
							: null;
					}
					if (img && typeof img === "object" && typeof img.src === "string") {
						const src = img.src.trim();
						return src && isSafeHttpUrl(src)
							? { src: normalizeImageUrl(src), alt: img.alt?.trim() ?? "", thumbnailSrc: normalizeImageUrl(src) }
							: null;
					}
					return null;
				})
				.filter((img): img is NonNullable<typeof img> => img !== null)
		: [];

	const tags = Array.isArray(raw.tags)
		? raw.tags.map((t) => String(t).trim()).filter(Boolean)
		: [];

	return {
		id,
		published: parsePublishedIso(raw.published),
		html: renderPlainCaptionToHtml(displayCaption),
		pinned: Boolean(raw.pinned),
		location: raw.location?.trim() ?? "",
		mood: raw.mood?.trim() ?? "",
		filterTags: tags,
		tags,
		images,
		platform,
		source,
		encrypted: false,
		passwordHint: "",
		payload: null,
	};
}

export async function fetchRemoteMoments(
	feedUrl: string,
	captionOverrides: Record<string, string> = {},
): Promise<PublicMomentItem[]> {
	const trimmed = feedUrl.trim();
	if (!trimmed) return [];

	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), 8000);
	try {
		const res = await fetch(trimmed, {
			headers: { Accept: "application/json" },
			signal: controller.signal,
		});
		if (!res.ok) {
			throw new Error(`HTTP ${res.status}`);
		}
		const payload = (await res.json()) as unknown;
		let list: unknown[] = [];
		if (Array.isArray(payload)) {
			list = payload;
		} else if (payload && typeof payload === "object") {
			const obj = payload as Record<string, unknown>;
			if (Array.isArray(obj.items)) list = obj.items;
			else if (Array.isArray(obj.moments)) list = obj.moments;
			else if (Array.isArray(obj.data)) list = obj.data;
		}

		return list
			.map((item, idx) =>
				normalizeRemoteMoment(
					item as RemoteMomentPayload,
					idx,
					captionOverrides,
				),
			)
			.filter((item): item is PublicMomentItem => item !== null);
	} finally {
		clearTimeout(timer);
	}
}

export function mergeAndSortMoments(
	localMoments: readonly MomentItem[],
	remoteMoments: readonly PublicMomentItem[],
	captionOverrides: Record<string, string> = {},
): MomentItem[] {
	const byId = new Map<string, MomentItem>();

	// 远端动态先入表，本地同名 Markdown 动态优先级更高（方便用本地 MD 深度定制任意一条）
	for (const item of remoteMoments) {
		byId.set(item.id, item);
	}
	for (const item of localMoments) {
		const override = captionOverrides[item.id]?.trim();
		if (override && !item.encrypted) {
			byId.set(item.id, {
				...item,
				html: renderPlainCaptionToHtml(override),
			});
		} else {
			byId.set(item.id, item);
		}
	}

	return [...byId.values()].sort((a, b) => {
		if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
		return new Date(b.published).getTime() - new Date(a.published).getTime();
	});
}
