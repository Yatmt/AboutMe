<script lang="ts">
import IconButton from "@components/atoms/action/IconButton.svelte";
import ProgressIndicator from "@components/atoms/feedback/ProgressIndicator.svelte";
import Tooltip from "@components/atoms/overlay/Tooltip.svelte";
import Icon from "@iconify/svelte";
import type { McStyle } from "@utils/mc-types";
import { collapse } from "@utils/motion";
import {
	COVER_THEME_STORAGE_KEY,
	LYRICS_OPEN_STORAGE_KEY,
	dispatchMusicReactive,
	extractThemeFromCover,
	findActiveLyricIndex,
	loadTrackLyrics,
	type LyricLine,
} from "@utils/music/music-extras";
import { getDefaultHue, getHue, setHue } from "@utils/setting-utils";
import { getStyle, setStyle } from "@utils/theme-utils";
import { onMount } from "svelte";
import { getDefaultStyle } from "@/config";
import type { ResolvedMusicOptions } from "@/config/musicConfig";
import type {
	MusicErrorCode,
	MusicRuntime,
	MusicSnapshot,
	PlaybackMode,
} from "@/types/musicConfig";

interface Labels {
	previous: string;
	play: string;
	pause: string;
	next: string;
	mute: string;
	unmute: string;
	playbackMode: string;
	modeSequence: string;
	modeRepeatOne: string;
	modeShuffle: string;
	progress: string;
	volume: string;
	showPlaylist: string;
	hidePlaylist: string;
	empty: string;
	loading: string;
	notRequested: string;
	nowPlaying: string;
	errors: Record<MusicErrorCode, string>;
}

interface Props {
	options: ResolvedMusicOptions;
	labels: Labels;
}

let { options, labels }: Props = $props();
let runtime = $state<MusicRuntime | null>(null);
const hasInitialTracks = options.playlist.length > 0;
const hasMeting =
	(options.provider === "meting" || options.provider === "mixed") &&
	Boolean(options.meting?.id);

let snapshot = $state<MusicSnapshot>({
	playlist: options.playlist,
	currentIndex: hasInitialTracks ? 0 : -1,
	currentTrack: options.playlist[0] ?? null,
	status: "idle",
	currentTime: 0,
	duration: options.playlist[0]?.duration ?? 0,
	volume: options.defaultVolume,
	muted: false,
	mode: options.defaultMode,
	error: hasInitialTracks || hasMeting ? null : "empty-playlist",
});
let playlistOpen = $state(false);
let lyricsOpen = $state(true);
let coverThemeEnabled = $state(true);
let lyricsLines = $state<LyricLine[]>([]);
let lyricsLoading = $state(false);
let lyricsBoxEl = $state<HTMLDivElement | null>(null);
let playerEl = $state<HTMLElement | null>(null);
let savedBaseHue: number | null = null;
let savedBaseStyle: McStyle | null = null;
let lastAppliedCoverKey = "";
let lastLoadedLrcKey = "";
let lastDispatchedTrackId: string | null = null;
const playlistId = "sidebar-music-playlist";
const lyricsId = "sidebar-music-lyrics";

const modeLabels: Record<PlaybackMode, string> = {
	sequence: labels.modeSequence,
	"repeat-one": labels.modeRepeatOne,
	shuffle: labels.modeShuffle,
};
const modeIcons: Record<PlaybackMode, string> = {
	sequence: "material-symbols:repeat-rounded",
	"repeat-one": "material-symbols:repeat-one-rounded",
	shuffle: "material-symbols:shuffle-rounded",
};

const playing = $derived(snapshot.status === "playing");
const loading = $derived(snapshot.status === "loading");
const hasTracks = $derived(snapshot.playlist.length > 0);
// meting 源配置了但尚未发起过请求：此时既不是「正在加载」也不是「歌单为空」，
// 显示「尚未请求」占位，不能把「尚未请求」谎报成「正在加载」（见 issue #58）。
const notYetRequested = $derived(
	hasMeting &&
		!hasTracks &&
		snapshot.status === "idle" &&
		snapshot.error === null,
);
const currentTitle = $derived(
	snapshot.currentTrack?.title ??
		(loading
			? labels.loading
			: notYetRequested
				? labels.notRequested
				: labels.empty),
);
const currentArtist = $derived(
	snapshot.currentTrack?.artist ?? (loading ? "..." : "—"),
);

const modeLabel = $derived(modeLabels[snapshot.mode]);
const modeIcon = $derived(modeIcons[snapshot.mode]);
const duration = $derived(Math.max(0, snapshot.duration));
let draggingSeek = $state(false);
let dragTime = $state<number | null>(null);

const currentEffectiveTime = $derived(
	draggingSeek && dragTime !== null ? dragTime : snapshot.currentTime,
);
const progressMax = $derived(duration > 0 ? duration : 1);
const progressRatio = $derived(
	duration > 0 ? Math.min(Math.max(currentEffectiveTime / duration, 0), 1) : 0,
);
const displayTime = $derived(formatTime(currentEffectiveTime));
const displayDuration = $derived(formatTime(duration));
const progressLabel = $derived(
	labels.progress
		.replace("{current}", displayTime)
		.replace("{duration}", displayDuration),
);
const volumeLabel = $derived(
	labels.volume.replace("{volume}", String(Math.round(snapshot.volume * 100))),
);
const activeLyricIndex = $derived(
	findActiveLyricIndex(lyricsLines, currentEffectiveTime),
);
const liveMessage = $derived.by(() => {
	if (snapshot.error && snapshot.status === "error")
		return labels.errors[snapshot.error];
	if (snapshot.status === "loading") return labels.loading;
	if (snapshot.currentTrack && snapshot.status === "playing") {
		return labels.nowPlaying.replace("{title}", snapshot.currentTrack.title);
	}
	return "";
});

function resolveColorStyle(): McStyle {
	if (savedBaseStyle && savedBaseStyle !== "monochrome") {
		return savedBaseStyle;
	}
	const fallback = getDefaultStyle() as McStyle;
	return fallback === "monochrome" ? "tonalSpot" : fallback;
}

async function syncCoverTheme(track: MusicSnapshot["currentTrack"], force = false): Promise<void> {
	if (!coverThemeEnabled || !track) return;
	const key = `${track.id}:${track.cover ?? ""}`;
	if (!force && key === lastAppliedCoverKey) return;
	lastAppliedCoverKey = key;
	if (savedBaseHue === null) {
		savedBaseHue = getHue();
	}
	if (savedBaseStyle === null) {
		savedBaseStyle = getStyle();
	}
	const theme = await extractThemeFromCover(track.cover);
	if (!coverThemeEnabled || lastAppliedCoverKey !== key || !theme) return;
	if (theme.kind === "monochrome") {
		if (getStyle() !== "monochrome") {
			setStyle("monochrome");
		}
		return;
	}
	const targetStyle = resolveColorStyle();
	if (getStyle() !== targetStyle) {
		setStyle(targetStyle);
	}
	setHue(theme.hue);
}

async function syncLyrics(track: MusicSnapshot["currentTrack"]): Promise<void> {
	const lrc = track?.lrc?.trim() ?? "";
	const key = `${track?.id ?? ""}:${lrc}`;
	if (key === lastLoadedLrcKey) return;
	lastLoadedLrcKey = key;
	if (!lrc) {
		lyricsLines = [];
		lyricsLoading = false;
		return;
	}
	lyricsLoading = true;
	const parsed = await loadTrackLyrics(lrc);
	if (lastLoadedLrcKey === key) {
		lyricsLines = parsed;
		lyricsLoading = false;
	}
}

function toggleCoverTheme(): void {
	coverThemeEnabled = !coverThemeEnabled;
	try {
		window.localStorage.setItem(COVER_THEME_STORAGE_KEY, coverThemeEnabled ? "1" : "0");
	} catch {}
	if (coverThemeEnabled) {
		if (snapshot.currentTrack) {
			void syncCoverTheme(snapshot.currentTrack, true);
		}
	} else {
		lastAppliedCoverKey = "";
		const restoreHue = savedBaseHue ?? getDefaultHue();
		const restoreStyle = savedBaseStyle ?? (getDefaultStyle() as McStyle);
		savedBaseHue = null;
		savedBaseStyle = null;
		setStyle(restoreStyle);
		setHue(restoreHue);
	}
}

function toggleLyrics(): void {
	lyricsOpen = !lyricsOpen;
	try {
		window.localStorage.setItem(LYRICS_OPEN_STORAGE_KEY, lyricsOpen ? "1" : "0");
	} catch {}
}

$effect(() => {
	const idx = activeLyricIndex;
	if (!lyricsOpen || !lyricsBoxEl || idx < 0) return;
	const activeEl = lyricsBoxEl.querySelector<HTMLElement>(`[data-lrc-index="${idx}"]`);
	if (!activeEl) return;
	const targetTop =
		activeEl.offsetTop - lyricsBoxEl.clientHeight / 2 + activeEl.clientHeight / 2;
	lyricsBoxEl.scrollTo({
		top: Math.max(0, targetTop),
		behavior: "smooth",
	});
});

onMount(() => {
	try {
		const storedTheme = window.localStorage.getItem(COVER_THEME_STORAGE_KEY);
		if (storedTheme !== null) coverThemeEnabled = storedTheme === "1";
		const storedLyrics = window.localStorage.getItem(LYRICS_OPEN_STORAGE_KEY);
		if (storedLyrics !== null) lyricsOpen = storedLyrics === "1";
	} catch {}

	let unsubscribe = () => {};
	let active = true;
	let viewportObserver: IntersectionObserver | null = null;
	void import("@utils/music").then(({ getMusicRuntime }) => {
		if (!active) return;
		runtime = getMusicRuntime(options);
		unsubscribe = runtime.subscribe((next) => {
			snapshot = next;
			const track = next.currentTrack;
			const trackId = track?.id ?? null;
			const trackChanged = trackId !== null && trackId !== lastDispatchedTrackId;
			lastDispatchedTrackId = trackId;
			dispatchMusicReactive({
				playing: next.status === "playing",
				trackId,
				title: track?.title ?? "",
				currentTime: next.currentTime,
				duration: next.duration,
				trackChanged,
			});
			if (track) {
				void syncLyrics(track);
				if (next.status === "playing" || next.status === "ready") {
					void syncCoverTheme(track);
				}
			}
		});
		// preload: "metadata" —— 组件进入视口时预取歌单元数据（仅元信息，不预取音频）。
		// 未配置/配置 "none" 时保持按需：等用户播放或展开播放列表才请求。
		if (
			hasMeting &&
			!hasInitialTracks &&
			options.meting?.preload === "metadata" &&
			playerEl &&
			typeof IntersectionObserver !== "undefined"
		) {
			viewportObserver = new IntersectionObserver(
				(entries) => {
					for (const entry of entries) {
						if (entry.isIntersecting) {
							viewportObserver?.disconnect();
							viewportObserver = null;
							void runtime?.initialize();
						}
					}
				},
				{ rootMargin: "0px", threshold: 0 },
			);
			viewportObserver.observe(playerEl);
		}
	});
	return () => {
		active = false;
		viewportObserver?.disconnect();
		viewportObserver = null;
		unsubscribe();
	};
});

function formatTime(value: number): string {
	if (!Number.isFinite(value) || value < 0) return "0:00";
	const seconds = Math.floor(value);
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function cycleMode(): void {
	const modes: PlaybackMode[] = ["sequence", "repeat-one", "shuffle"];
	const index = modes.indexOf(snapshot.mode);
	runtime?.setMode(modes[(index + 1) % modes.length]);
}

function togglePlaylist(): void {
	playlistOpen = !playlistOpen;
	if (playlistOpen) void runtime?.initialize();
}

function onProgressPointerDown(): void {
	draggingSeek = true;
}

function onProgressInput(event: Event): void {
	const val = Number((event.currentTarget as HTMLInputElement).value);
	dragTime = Number.isFinite(val) ? Math.max(0, val) : null;
}

function onProgressChange(event: Event): void {
	const val = Number((event.currentTarget as HTMLInputElement).value);
	draggingSeek = false;
	dragTime = null;
	if (Number.isFinite(val)) {
		runtime?.seek(Math.max(0, val));
	}
}

function onProgressPointerUp(event: PointerEvent): void {
	draggingSeek = false;
	const input = event.currentTarget as HTMLInputElement;
	const val = Number(input.value);
	dragTime = null;
	if (Number.isFinite(val)) {
		runtime?.seek(Math.max(0, val));
	}
}

function setVolume(event: Event): void {
	runtime?.setVolume(Number((event.currentTarget as HTMLInputElement).value));
}
</script>

	<div class="music-player" data-music-player bind:this={playerEl}>
		<div class="music-player__track">
			<div class={`music-player__cover${playing ? " music-player__cover--playing" : ""}`}>
				{#if snapshot.currentTrack?.cover}
					<img
						src={snapshot.currentTrack.cover}
						srcset={snapshot.currentTrack.coverSrcset}
						sizes={snapshot.currentTrack.coverSizes}
						width={snapshot.currentTrack.coverWidth}
						height={snapshot.currentTrack.coverHeight}
						alt=""
						loading="lazy"
						decoding="async"
					/>
				{:else}
					<Icon icon="material-symbols:music-note-rounded" aria-hidden="true" />
				{/if}
			</div>
			<div class="music-player__metadata">
				<strong title={currentTitle}>{currentTitle}</strong>
				<span title={currentArtist}>{currentArtist}</span>
				<div class="music-player__submeta">
					<div class="music-player__time-display" aria-hidden="true">
						<span>{displayTime}</span>
						<span class="music-player__time-separator">/</span>
						<span>{displayDuration}</span>
					</div>
					<div class="music-player__volume-inline">
						<Tooltip label={snapshot.muted ? labels.unmute : labels.mute} placement="top">
							<IconButton
								icon="material-symbols:volume-up-rounded"
								checkedIcon="material-symbols:volume-off-rounded"
								label={snapshot.muted ? labels.unmute : labels.mute}
								size="xsmall"
								toggle
								checked={snapshot.muted}
								onclick={() => runtime?.setMuted(!snapshot.muted)}
							/>
						</Tooltip>
						<div class="music-player__volume-slider-wrap">
							<input
								type="range"
								min="0"
								max="1"
								step="0.01"
								value={snapshot.volume}
								aria-label={volumeLabel}
								oninput={setVolume}
								class="music-player__volume-slider"
								style={`--vol-pct: ${Math.round(snapshot.volume * 100)}%`}
							/>
						</div>
					</div>
				</div>
			</div>
		</div>

		<div class="music-player__progress">
			<div class="music-player__progress-control">
				<ProgressIndicator
					variant="linear"
					wavy
					progress={progressRatio}
					amplitude={playing ? 1 : 0}
					label={progressLabel}
					ariaHidden
					showStop={false}
					showThumb
					class="music-player__progress-visual"
				/>
				<input
					type="range"
					min="0"
					max={progressMax}
					step="0.1"
					value={Math.min(currentEffectiveTime, progressMax)}
					disabled={duration <= 0 || !hasTracks}
					aria-label={progressLabel}
					onpointerdown={onProgressPointerDown}
					onpointerup={onProgressPointerUp}
					oninput={onProgressInput}
					onchange={onProgressChange}
				/>
			</div>
		</div>

		<div class="music-player__controls">
			<Tooltip label={modeLabel} placement="top">
				<IconButton
					icon={modeIcon}
					label={`${labels.playbackMode}: ${modeLabel}`}
					size="xsmall"
					disabled={!hasTracks}
					onclick={cycleMode}
				/>
			</Tooltip>
			<Tooltip label={labels.previous} placement="top">
				<IconButton
					icon="material-symbols:skip-previous-rounded"
					label={labels.previous}
					size="small"
					disabled={!hasTracks}
					onclick={() => void runtime?.previous()}
				/>
			</Tooltip>
			<Tooltip label={playing ? labels.pause : labels.play} placement="top">
				<IconButton
					icon="material-symbols:play-arrow-rounded"
					checkedIcon="material-symbols:pause-rounded"
					label={playing ? labels.pause : labels.play}
					variant="filled"
					size="medium"
					toggle
					checked={playing}
					disabled={!hasTracks && !hasMeting}
					onclick={() => void runtime?.toggle()}
				/>
			</Tooltip>
			<Tooltip label={labels.next} placement="top">
				<IconButton
					icon="material-symbols:skip-next-rounded"
					label={labels.next}
					size="small"
					disabled={!hasTracks}
					onclick={() => void runtime?.next()}
				/>
			</Tooltip>
			<Tooltip label={playlistOpen ? labels.hidePlaylist : labels.showPlaylist} placement="top">
				<IconButton
					icon="material-symbols:queue-music-rounded"
					label={playlistOpen ? labels.hidePlaylist : labels.showPlaylist}
					size="xsmall"
					class="music-player__playlist-toggle"
					ariaExpanded={playlistOpen}
					ariaControls={playlistId}
					disabled={!hasTracks && !hasMeting}
					onclick={togglePlaylist}
				/>
			</Tooltip>
		</div>

		<div class="music-player__extras">
			<button
				type="button"
				class={`music-player__extra-chip m3-state-layer${coverThemeEnabled ? " music-player__extra-chip--active" : ""}`}
				aria-pressed={coverThemeEnabled}
				onclick={toggleCoverTheme}
				title="根据当前歌曲封面自动切换全站 M3E 主题色"
			>
				<Icon icon={coverThemeEnabled ? "material-symbols:palette-rounded" : "material-symbols:palette-outline-rounded"} aria-hidden="true" />
				<span>听歌换肤</span>
			</button>
			<button
				type="button"
				class={`music-player__extra-chip m3-state-layer${lyricsOpen ? " music-player__extra-chip--active" : ""}`}
				aria-expanded={lyricsOpen}
				aria-controls={lyricsId}
				onclick={toggleLyrics}
				title="显示或隐藏实时滚动歌词"
			>
				<Icon icon={lyricsOpen ? "material-symbols:lyrics-rounded" : "material-symbols:lyrics-outline-rounded"} aria-hidden="true" />
				<span>歌词</span>
			</button>
		</div>

		<div
			id={lyricsId}
			class="music-player__lyrics-wrap"
			inert={!lyricsOpen}
			aria-hidden={!lyricsOpen}
			use:collapse={{ open: lyricsOpen && (lyricsLoading || lyricsLines.length > 0) }}
		>
			<div class="music-player__lyrics-box" bind:this={lyricsBoxEl}>
				{#if lyricsLoading}
					<p class="music-player__lyrics-empty">正在加载歌词…</p>
				{:else if lyricsLines.length > 0}
					{#each lyricsLines as line, idx (idx)}
						<button
							type="button"
							data-lrc-index={idx}
							class={`music-player__lyric-line${idx === activeLyricIndex ? " music-player__lyric-line--active" : ""}`}
							onclick={() => runtime?.seek(line.time)}
						>
							<span>{line.text}</span>
							{#if line.translation}
								<small>{line.translation}</small>
							{/if}
						</button>
					{/each}
				{/if}
			</div>
		</div>

		<div
			id={playlistId}
			class="music-player__playlist-panel"
			inert={!playlistOpen}
			aria-hidden={!playlistOpen}
			use:collapse={{ open: playlistOpen }}
		>
		{#if hasTracks}
			<ol class="music-player__playlist">
				{#each snapshot.playlist as track, index (track.id)}
					<li>
						<button
							type="button"
							class={`music-player__playlist-item m3-state-layer${index === snapshot.currentIndex ? " music-player__playlist-item--current" : ""}`}
							aria-current={index === snapshot.currentIndex ? "true" : undefined}
							onclick={() => void runtime?.select(index)}
						>
							<span class="music-player__playlist-index" aria-hidden="true">
								{#if index === snapshot.currentIndex && playing}
									<Icon icon="material-symbols:play-arrow-rounded" />
								{:else}
									{index + 1}
								{/if}
							</span>
							<span class="music-player__playlist-copy">
								<strong>{track.title}</strong>
								{#if track.artist}<span>{track.artist}</span>{/if}
							</span>
							{#if track.duration}
								<time>{formatTime(track.duration)}</time>
							{/if}
						</button>
					</li>
				{/each}
			</ol>
		{:else}
			<p class="music-player__empty">{labels.empty}</p>
		{/if}
	</div>

	{#if snapshot.error && snapshot.status === "error"}
		<p class="music-player__error">{labels.errors[snapshot.error]}</p>
	{/if}
	<p class="sr-only" aria-live="polite" aria-atomic="true">{liveMessage}</p>
</div>

<style>
	.music-player__extras {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		margin-top: 0.125rem;
	}

	.music-player__extra-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		padding: 0.1875rem 0.5625rem;
		border-radius: var(--shape-corner-full, 9999px);
		border: 1px solid var(--outline-variant);
		background: var(--surface-container-low);
		color: var(--on-surface-variant);
		font: var(--m3e-type-label-small);
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--m3e-duration-short, 150ms) var(--m3e-easing-standard, cubic-bezier(0.2, 0, 0, 1)),
			color var(--m3e-duration-short, 150ms) var(--m3e-easing-standard, cubic-bezier(0.2, 0, 0, 1)),
			border-color var(--m3e-duration-short, 150ms) var(--m3e-easing-standard, cubic-bezier(0.2, 0, 0, 1));
	}

	.music-player__extra-chip :global(svg) {
		width: 0.875rem;
		height: 0.875rem;
	}

	.music-player__extra-chip--active {
		background: color-mix(in oklab, var(--primary) 14%, transparent);
		border-color: color-mix(in oklab, var(--primary) 32%, transparent);
		color: var(--primary);
	}

	.music-player__lyrics-wrap {
		margin-top: 0.25rem;
	}

	.music-player__lyrics-box {
		position: relative;
		max-height: 7.5rem;
		overflow-y: auto;
		scrollbar-width: none;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding: 0.5rem 0.625rem;
		border-radius: var(--shape-corner-m, 0.75rem);
		background: color-mix(in oklab, var(--surface-container-high) 72%, transparent);
		border: 1px solid color-mix(in oklab, var(--outline-variant) 65%, transparent);
		mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
		-webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%);
	}

	.music-player__lyrics-box::-webkit-scrollbar {
		display: none;
	}

	.music-player__lyric-line {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.0625rem;
		width: 100%;
		padding: 0.1875rem 0.25rem;
		border: 0;
		border-radius: var(--shape-corner-s, 0.5rem);
		background: transparent;
		color: var(--on-surface-variant);
		font: var(--m3e-type-body-small);
		line-height: 1.35;
		text-align: center;
		opacity: 0.62;
		cursor: pointer;
		transform: scale(0.96);
		transition:
			color var(--m3e-duration-medium, 250ms) var(--m3e-easing-emphasized-decelerate, cubic-bezier(0.05, 0.7, 0.1, 1)),
			opacity var(--m3e-duration-medium, 250ms) var(--m3e-easing-emphasized-decelerate, cubic-bezier(0.05, 0.7, 0.1, 1)),
			transform var(--m3e-duration-medium, 250ms) var(--m3e-easing-emphasized-decelerate, cubic-bezier(0.05, 0.7, 0.1, 1));
	}

	.music-player__lyric-line:hover {
		opacity: 0.92;
		color: var(--on-surface);
	}

	.music-player__lyric-line small {
		font-size: 0.72rem;
		font-weight: 500;
		line-height: 1.3;
		opacity: 0.78;
	}

	.music-player__lyric-line--active {
		color: var(--primary);
		font-weight: 700;
		opacity: 1;
		transform: scale(1);
	}

	.music-player__lyrics-empty {
		margin: 0;
		padding: 0.75rem 0;
		text-align: center;
		color: var(--on-surface-variant);
		font: var(--m3e-type-label-small);
	}
</style>
