<script lang="ts">
/**
 * 动态卡片（分子）：单条动态的展示单元。
 * <article> 语义（非整卡链接）；头像/作者名链到作者页；
 * 支持多平台来源徽章（站内 / GitHub / Bilibili / YouTube / X 等）、原平台外链卡片，
 * 以及可折叠的 Giscus（GitHub Discussions）评论/自定义文案区；
 * 正文为自定义展示文案或构建期渲染的 Markdown HTML（复用全局 .custom-md 排版）；
 * 图片交给 MomentGallery（网格 + 内联查看器两段式，灯箱走 Fancybox）。
 */
import Avatar from "@components/atoms/display/Avatar.svelte";
import Icon from "@components/atoms/display/Icon.svelte";
import MomentGallery from "@components/molecules/MomentGallery.svelte";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import type { MomentItem } from "@utils/content-utils";
import { formatDateToYYYYMMDDHHmm } from "@utils/date-utils";
import { getPlatformMeta } from "@utils/moments-feed";
import { reveal } from "@utils/motion";
import type { Snippet } from "svelte";

export type MomentAuthor = {
	name: string;
	avatar: string;
	avatarSrcset?: string;
	avatarWidth?: number;
	avatarHeight?: number;
	url: string;
};

export type MomentGiscusOptions = {
	repo: string;
	repoId: string;
	category: string;
	categoryId: string;
	scriptUrl: string;
	lang: string;
	theme: { light: string; dark: string };
};

let {
	moment,
	author,
	giscus = null,
	/** stagger 入场延迟 ms（由列表传入：第 i 项 i × step） */
	delay = 0,
	class: className = "",
	children,
}: {
	moment: MomentItem;
	author: MomentAuthor;
	giscus?: MomentGiscusOptions | null;
	delay?: number;
	class?: string;
	children?: Snippet;
} = $props();

const publishedAt = $derived(new Date(moment.published));
const timeText = $derived(formatDateToYYYYMMDDHHmm(publishedAt));
const platformMeta = $derived(
	getPlatformMeta(
		moment.source?.platform ?? moment.platform ?? "site",
		moment.source?.platformLabel,
	),
);
const hasSourceCard = $derived(
	Boolean(
		moment.source &&
			(moment.source.url ||
				moment.source.title ||
				moment.source.summary ||
				moment.source.cover),
	),
);

let discussionOpen = $state(false);
let giscusHostEl = $state<HTMLDivElement | null>(null);
let giscusMounted = false;

function getCurrentGiscusTheme(): string {
	if (!giscus) return "light";
	const isDark =
		typeof document !== "undefined" &&
		document.documentElement.classList.contains("dark");
	return isDark ? giscus.theme.dark : giscus.theme.light;
}

function mountGiscusWidget(container: HTMLDivElement) {
	if (!giscus || giscusMounted) return;
	giscusMounted = true;
	container.innerHTML = "";
	const script = document.createElement("script");
	script.src = giscus.scriptUrl || "https://giscus.app/client.js";
	script.async = true;
	script.crossOrigin = "anonymous";
	script.setAttribute("data-repo", giscus.repo);
	script.setAttribute("data-repo-id", giscus.repoId);
	if (giscus.category) script.setAttribute("data-category", giscus.category);
	script.setAttribute("data-category-id", giscus.categoryId);
	script.setAttribute("data-mapping", "specific");
	script.setAttribute("data-term", `moment:${moment.id}`);
	script.setAttribute("data-strict", "0");
	script.setAttribute("data-reactions-enabled", "1");
	script.setAttribute("data-emit-metadata", "0");
	script.setAttribute("data-input-position", "top");
	script.setAttribute("data-theme", getCurrentGiscusTheme());
	script.setAttribute("data-lang", giscus.lang || "zh-CN");
	container.appendChild(script);
}

$effect(() => {
	if (!discussionOpen || !giscusHostEl || !giscus) return;
	mountGiscusWidget(giscusHostEl);

	const observer = new MutationObserver(() => {
		const iframe = giscusHostEl?.querySelector<HTMLIFrameElement>(
			"iframe.giscus-frame",
		);
		iframe?.contentWindow?.postMessage(
			{ giscus: { setConfig: { theme: getCurrentGiscusTheme() } } },
			"https://giscus.app",
		);
	});
	observer.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["class"],
	});
	return () => observer.disconnect();
});
</script>

<article class="moment-card {className}" id="moment-{moment.id}" use:reveal={{ delay }}>
	<header class="moment-card__header">
		<a class="moment-card__author" href={author.url}>
			<!-- 作者名紧邻头像可读，头像按装饰图处理（避免与 aria-label 冗余） -->
			<Avatar
				src={author.avatar}
				srcset={author.avatarSrcset}
				sizes="40px"
				width={author.avatarWidth}
				height={author.avatarHeight}
				alt=""
				size={40}
				shape="circle"
			/>
			<span class="moment-card__name">{author.name}</span>
		</a>

		<div class="moment-card__badges">
			<span
				class="moment-card__badge moment-card__badge--platform"
				data-platform={platformMeta.key}
			>
				<Icon icon={platformMeta.icon} aria-hidden="true" />
				{platformMeta.label}
			</span>
			{#if moment.encrypted}
				<span class="moment-card__badge moment-card__badge--encrypted">
					<Icon icon="material-symbols:lock-rounded" aria-hidden="true" />
					{i18n(I18nKey.postEncryptedBadge)}
				</span>
			{/if}
			{#if moment.mood}
				<span class="moment-card__badge" aria-hidden="true">
					<Icon icon={moment.mood} />
				</span>
			{/if}
			{#if moment.pinned}
				<span class="moment-card__badge moment-card__badge--pinned">
					<Icon icon="material-symbols:keep-rounded" aria-hidden="true" />
					{i18n(I18nKey.pinned)}
				</span>
			{/if}
		</div>

		<time class="moment-card__time" datetime={moment.published}>{timeText}</time>
	</header>

	{#if children}
		{@render children()}
	{:else}
		{#if moment.html.trim()}
			<div class="moment-card__content custom-md">
				<!-- 正文为构建期渲染产物或经转义的安全文本，非未净化用户输入 -->
				{@html moment.html}
			</div>
		{/if}

		{#if hasSourceCard && moment.source}
			{#if moment.source.url}
				<a
					class="moment-card__source moment-card__source--link"
					href={moment.source.url}
					target="_blank"
					rel="noopener noreferrer"
				>
					{#if moment.source.cover}
						<div class="moment-card__source-cover">
							<img src={moment.source.cover} alt={moment.source.title ?? ""} loading="lazy" decoding="async" />
						</div>
					{/if}
					<div class="moment-card__source-body">
						<div class="moment-card__source-meta">
							<Icon icon={platformMeta.icon} aria-hidden="true" />
							<span>{platformMeta.label}</span>
							<Icon
								icon="material-symbols:open-in-new-rounded"
								class="moment-card__source-ext"
								aria-hidden="true"
							/>
						</div>
						{#if moment.source.title}
							<strong class="moment-card__source-title">{moment.source.title}</strong>
						{/if}
						{#if moment.source.summary}
							<p class="moment-card__source-summary">{moment.source.summary}</p>
						{/if}
					</div>
				</a>
			{:else}
				<div class="moment-card__source">
					{#if moment.source.cover}
						<div class="moment-card__source-cover">
							<img src={moment.source.cover} alt={moment.source.title ?? ""} loading="lazy" decoding="async" />
						</div>
					{/if}
					<div class="moment-card__source-body">
						<div class="moment-card__source-meta">
							<Icon icon={platformMeta.icon} aria-hidden="true" />
							<span>{platformMeta.label}</span>
						</div>
						{#if moment.source.title}
							<strong class="moment-card__source-title">{moment.source.title}</strong>
						{/if}
						{#if moment.source.summary}
							<p class="moment-card__source-summary">{moment.source.summary}</p>
						{/if}
					</div>
				</div>
			{/if}
		{/if}

		{#if moment.images.length > 0}
			<MomentGallery images={moment.images} />
		{/if}

		{#if moment.location || moment.tags.length > 0 || giscus}
			<footer class="moment-card__footer">
				<div class="moment-card__footer-meta">
					{#if moment.location}
						<span class="moment-card__location">
							<Icon icon="material-symbols:location-on-outline-rounded" aria-hidden="true" />
							{moment.location}
						</span>
					{/if}
					{#if moment.tags.length > 0}
						<div class="moment-card__tags">
							{#each moment.tags as tag (tag)}
								<span class="moment-card__tag">#{tag}</span>
							{/each}
						</div>
					{/if}
				</div>

				{#if giscus}
					<button
						type="button"
						class={`moment-card__discuss-btn m3-state-layer${discussionOpen ? " moment-card__discuss-btn--active" : ""}`}
						aria-expanded={discussionOpen}
						onclick={() => (discussionOpen = !discussionOpen)}
					>
						<Icon
							icon={discussionOpen ? "material-symbols:chat-bubble-rounded" : "material-symbols:chat-bubble-outline-rounded"}
							aria-hidden="true"
						/>
						<span>{discussionOpen ? "收起评论 / 文案" : "评论 / 改文案"}</span>
					</button>
				{/if}
			</footer>
		{/if}

		{#if giscus && discussionOpen}
			<div class="moment-card__discussion">
				<p class="moment-card__discussion-hint">
					博主用 GitHub 登录发表的首条评论（或以「<code>文案：</code>」开头的最新评论）会自动同步为本条动态的自定义展示文案。
				</p>
				<div class="moment-card__giscus" bind:this={giscusHostEl}></div>
			</div>
		{/if}
	{/if}
</article>

<style lang="stylus">
@import "../../styles/breakpoints.styl"

.moment-card
	display: flex
	flex-direction: column
	box-sizing: border-box
	width: 100%
	/* 网格项自动最小尺寸归零：卡片随轨道收缩，长内容由正文自行换行 */
	min-width: 0
	padding: var(--m3e-space-4) var(--m3e-space-5)
	border-radius: var(--shape-corner-l)
	background: var(--card-bg)
	border: 1px solid var(--outline-variant)
	color: var(--on-surface)

	&__header
		display: flex
		align-items: center
		flex-wrap: wrap
		gap: var(--m3e-space-2) var(--m3e-space-3)

	&__author
		display: inline-flex
		align-items: center
		gap: var(--m3e-space-2)
		min-width: 0
		text-decoration: none
		border-radius: var(--shape-corner-full)
		&:focus-visible
			outline: 2px solid var(--primary)
			outline-offset: 2px

	&__name
		overflow: hidden
		text-overflow: ellipsis
		white-space: nowrap
		color: var(--on-surface)
		font: var(--m3e-type-title-small)
		font-weight: 600

	&__badges
		display: inline-flex
		align-items: center
		flex-wrap: wrap
		gap: var(--m3e-space-1)
		flex-shrink: 0

	&__badge
		display: inline-flex
		align-items: center
		gap: 0.25rem
		padding: 0.1875rem 0.5625rem
		border-radius: var(--shape-corner-full)
		background: var(--surface-container-high)
		color: var(--on-surface-variant)
		font: var(--m3e-type-label-small)
		font-weight: 500
		> :global(svg)
			width: 0.9375rem
			height: 0.9375rem

		&--platform
			background: var(--surface-container-highest)
			color: var(--on-surface)

		&--pinned
			background: var(--primary-container)
			color: var(--on-primary-container)

		&--encrypted
			background: var(--secondary-container)
			color: var(--on-secondary-container)

	&__time
		margin-left: auto
		flex-shrink: 0
		color: var(--on-surface-variant)
		font: var(--m3e-type-body-small)

	&__content
		margin-top: var(--m3e-space-3)
		color: var(--on-surface)
		font: var(--m3e-type-body-medium)
		line-height: 1.75
		/* anywhere：换行同时参与 min-content 计算，窄宽度下长链接才不会溢出 */
		overflow-wrap: anywhere
		:global(p:first-child)
			margin-top: 0
		:global(p:last-child)
			margin-bottom: 0

	&__source
		display: flex
		align-items: stretch
		gap: 0.875rem
		margin-top: var(--m3e-space-3)
		padding: 0.75rem 0.875rem
		border-radius: var(--shape-corner-m)
		background: var(--surface-container-low)
		border: 1px solid var(--outline-variant)
		color: var(--on-surface)
		text-decoration: none
		transition: background-color 180ms ease, border-color 180ms ease, transform 180ms ease

		&--link:hover
			background: var(--surface-container)
			border-color: var(--primary)
			transform: translateY(-1px)

		&--link:focus-visible
			outline: 2px solid var(--primary)
			outline-offset: 2px

	&__source-cover
		flex-shrink: 0
		width: 7.5rem
		aspect-ratio: 16 / 10
		border-radius: var(--shape-corner-s)
		overflow: hidden
		background: var(--surface-container-high)
		img
			display: block
			width: 100%
			height: 100%
			object-fit: cover

	&__source-body
		display: flex
		flex-direction: column
		justify-content: center
		gap: 0.25rem
		min-width: 0
		flex: 1

	&__source-meta
		display: inline-flex
		align-items: center
		gap: 0.3125rem
		color: var(--on-surface-variant)
		font: var(--m3e-type-label-small)
		> :global(svg)
			width: 0.875rem
			height: 0.875rem

	&__source-ext
		margin-left: auto
		opacity: 0.72

	&__source-title
		color: var(--on-surface)
		font: var(--m3e-type-title-small)
		font-weight: 600
		line-height: 1.35
		overflow: hidden
		display: -webkit-box
		-webkit-line-clamp: 2
		-webkit-box-orient: vertical

	&__source-summary
		margin: 0
		color: var(--on-surface-variant)
		font: var(--m3e-type-body-small)
		line-height: 1.5
		overflow: hidden
		display: -webkit-box
		-webkit-line-clamp: 2
		-webkit-box-orient: vertical

	&__footer
		display: flex
		align-items: center
		justify-content: space-between
		gap: var(--m3e-space-3)
		flex-wrap: wrap
		margin-top: var(--m3e-space-3)

	&__footer-meta
		display: flex
		align-items: center
		flex-wrap: wrap
		gap: 0.375rem 0.75rem
		min-width: 0

	&__location
		display: inline-flex
		align-items: center
		gap: 0.25rem
		color: var(--on-surface-variant)
		font: var(--m3e-type-label-small)
		> :global(svg)
			width: 1rem
			height: 1rem

	&__tags
		display: flex
		flex-wrap: wrap
		gap: 0.375rem

	&__tag
		color: var(--on-surface-variant)
		font: var(--m3e-type-label-small)

	&__discuss-btn
		margin-left: auto
		display: inline-flex
		align-items: center
		gap: 0.3125rem
		padding: 0.25rem 0.625rem
		border-radius: var(--shape-corner-full)
		border: 1px solid var(--outline-variant)
		background: var(--surface-container-low)
		color: var(--on-surface-variant)
		font: var(--m3e-type-label-small)
		cursor: pointer
		transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease
		> :global(svg)
			width: 0.9375rem
			height: 0.9375rem

		&:hover
			color: var(--on-surface)
			border-color: var(--primary)

		&--active
			background: var(--primary-container)
			border-color: var(--primary-container)
			color: var(--on-primary-container)
			font-weight: 600

	&__discussion
		margin-top: var(--m3e-space-3)
		padding-top: var(--m3e-space-3)
		border-top: 1px solid var(--outline-variant)

	&__discussion-hint
		margin: 0 0 0.75rem
		color: var(--on-surface-variant)
		font: var(--m3e-type-label-small)
		line-height: 1.5
		code
			padding: 0.0625rem 0.25rem
			border-radius: 0.25rem
			background: var(--surface-container-high)
			color: var(--on-surface)

	&__giscus
		min-height: 4rem

	@media (max-width: bp-sm - 1px)
		padding: 0.875rem 1rem

		&__source
			flex-direction: column

		&__source-cover
			width: 100%
</style>
