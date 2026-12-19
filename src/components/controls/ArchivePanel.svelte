<script lang="ts">
import { onMount } from "svelte";

import pagesCopy from "@/data/pages-copy.json";
import { siteConfig } from "@/config";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { getPostUrlBySlug } from "@/utils/url-utils";

export let tags: string[] = [];
export let categories: string[] = [];
export let sortedPosts: Post[] = [];

const params = new URLSearchParams(window.location.search);
tags = params.has("tag") ? params.getAll("tag") : [];
categories = params.has("category") ? params.getAll("category") : [];
const uncategorized = params.get("uncategorized");

interface Post {
	id: string;
	data: {
		title: string;
		tags: string[];
		category?: string | null;
		published: Date;
	};
}

interface Group {
	year: number;
	posts: Post[];
}

interface ActiveFilter {
	labelKey: I18nKey;
	values: string[];
}

let showTags = false;
let groups: Group[] = [];
let activeFilters: ActiveFilter[] = [];
let primaryFilter: ActiveFilter | null = null;
let secondaryFilters: ActiveFilter[] = [];
let filteredPostCount = 0;
let collapsedYears: Set<number> = new Set();

function toggleYear(year: number) {
	const willCollapse = !collapsedYears.has(year);
	if (willCollapse) {
		collapsedYears.add(year);
	} else {
		collapsedYears.delete(year);
	}
	collapsedYears = new Set(collapsedYears);
}

function formatDate(date: Date) {
	const month = (date.getMonth() + 1).toString().padStart(2, "0");
	const day = date.getDate().toString().padStart(2, "0");
	return `${month}-${day}`;
}

function formatFilterValues(filter: ActiveFilter) {
	const prefix = filter.labelKey === I18nKey.tags ? "#" : "";
	return filter.values.map((value) => `${prefix}${value}`).join(" / ");
}

function resolvePrimaryFilter(filters: ActiveFilter[]) {
	return (
		filters.find((filter) => filter.labelKey === I18nKey.tags) ??
		filters[0] ??
		null
	);
}

function formatFilterSummary(filters: ActiveFilter[]) {
	return filters
		.map((filter) => `${i18n(filter.labelKey)}: ${formatFilterValues(filter)}`)
		.join("  ·  ");
}

onMount(async () => {
	let filteredPosts: Post[] = sortedPosts;
	const currentFilters: ActiveFilter[] = [];

	if (categories.length > 0) {
		currentFilters.push({ labelKey: I18nKey.categories, values: categories });
	}

	if (uncategorized) {
		currentFilters.push({
			labelKey: I18nKey.categories,
			values: [i18n(I18nKey.uncategorized)],
		});
	}

	if (tags.length > 0) {
		currentFilters.push({ labelKey: I18nKey.tags, values: tags });
	}

	activeFilters = currentFilters;
	primaryFilter = resolvePrimaryFilter(activeFilters);
	secondaryFilters = primaryFilter
		? activeFilters.filter((filter) => filter !== primaryFilter)
		: [];

	if (tags.length > 0) {
		filteredPosts = filteredPosts.filter(
			(post) =>
				Array.isArray(post.data.tags) &&
				post.data.tags.some((tag) => tags.includes(tag)),
		);
	}

	if (categories.length > 0) {
		filteredPosts = filteredPosts.filter(
			(post) => post.data.category && categories.includes(post.data.category),
		);
	}

	if (uncategorized) {
		filteredPosts = filteredPosts.filter((post) => !post.data.category);
	}

	// 按发布时间倒序排序，确保不受置顶影响
	filteredPosts = filteredPosts
		.slice()
		.sort((a, b) => b.data.published.getTime() - a.data.published.getTime());

	filteredPostCount = filteredPosts.length;

	const grouped = filteredPosts.reduce(
		(acc, post) => {
			const year = post.data.published.getFullYear();
			if (!acc[year]) {
				acc[year] = [];
			}
			acc[year].push(post);
			return acc;
		},
		{} as Record<number, Post[]>,
	);

	const groupedPostsArray = Object.keys(grouped).map((yearStr) => ({
		year: Number.parseInt(yearStr, 10),
		posts: grouped[Number.parseInt(yearStr, 10)],
	}));

	groupedPostsArray.sort((a, b) => b.year - a.year);

	groups = groupedPostsArray;

	if (siteConfig.foldArticle !== false && groupedPostsArray.length > 1) {
		collapsedYears = new Set(groupedPostsArray.slice(1).map((g) => g.year));
	}

	// 更新横幅标题为当前筛选的分类名或标签名（带淡入淡出）
	const bannerTitle = document.querySelector<HTMLElement>(
		".banner-page-title-text",
	);
	if (bannerTitle) {
		let newTitle = "";
		if (categories.length > 0) {
			newTitle = categories.join(" / ");
		} else if (uncategorized) {
			newTitle = i18n(I18nKey.uncategorized);
		} else if (tags.length > 0) {
			newTitle = tags.map((t) => `#${t}`).join(" / ");
		}
		if (newTitle && bannerTitle.textContent !== newTitle) {
			bannerTitle.style.opacity = "0";
			setTimeout(() => {
				bannerTitle.textContent = newTitle;
				bannerTitle.style.opacity = "1";
			}, 260);
		}
	}
});
</script>

<div class="card-base archive-index">
	<header>
		<h1>{pagesCopy.archive.title || i18n(I18nKey.archive)}</h1>
		<nav aria-label="文章索引">
			{#if primaryFilter}<a href="/archive/">全部</a>{/if}
			<a href="/categories/">{pagesCopy.archive.categoriesTitle}</a>
			<a href="/tags/">{pagesCopy.archive.tagsTitle}</a>
			<button class="tag-toggle" aria-pressed={showTags} on:click={() => showTags = !showTags}>
				{showTags ? "收起标签" : "展开标签"}
			</button>
		</nav>
	</header>
	{#if primaryFilter}
		<div class="mb-5">
			<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
				<div class="min-w-0 text-sm text-75">
					<a href={primaryFilter.labelKey === I18nKey.categories ? '/categories/' : '/tags/'}
					   class="text-50 hover:text-(--primary) transition-colors">{i18n(primaryFilter.labelKey)}</a>
					<span class="mx-2 text-30">/</span>
					<span class="font-semibold text-(--primary)">{formatFilterValues(primaryFilter)}</span>
					{#if secondaryFilters.length > 0}
						<span class="ml-2 text-50">· {formatFilterSummary(secondaryFilters)}</span>
					{/if}
				</div>
				<div class="shrink-0 text-xs text-50">
					{filteredPostCount} {i18n(filteredPostCount === 1 ? I18nKey.postCount : I18nKey.postsCount)}
				</div>
			</div>
		</div>
	{/if}

	{#each groups as group (group.year)}
		<section data-year={group.year}>
			<h2>
				<button
					class="year-toggle"
					on:click={() => toggleYear(group.year)}
					aria-expanded={!collapsedYears.has(group.year)}
				>
					{group.year}
					<small>{group.posts.length} {i18n(group.posts.length === 1 ? I18nKey.postCount : I18nKey.postsCount)}</small>
					<svg class="archive-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
						<path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/>
					</svg>
				</button>
			</h2>
			{#if !collapsedYears.has(group.year)}
				{#each group.posts as post (post.id)}
					<a class="archive-row" href={getPostUrlBySlug(post.id)}>
						<time datetime={post.data.published.toISOString()}>{formatDate(post.data.published)}</time>
						<span class="archive-title">
							{post.data.title}
							{#if showTags && post.data.tags?.length}
								<span class="article-tags">{post.data.tags.map(tag => "#" + tag).join("　")}</span>
							{/if}
						</span>
						{#if post.data.category && !categories.length}
							<small>{post.data.category}</small>
						{/if}
					</a>
				{/each}
			{/if}
		</section>
	{:else}
		{#if primaryFilter}<p>没有符合筛选条件的文章。<a href="/archive/">查看全部文章</a></p>{/if}
	{/each}
</div>

<style>
	.archive-index {
		--archive-ink: color-mix(in srgb, var(--primary) 52%, var(--content-regular));
		--archive-muted: color-mix(in srgb, var(--content-regular) 69%, var(--card-bg));
		container-type: inline-size;
		padding: clamp(1.1rem, 2.5vw, 2.2rem);
		color: var(--content-regular);
	}
	header, nav, .year-toggle { display: flex; gap: 1rem; align-items: center; }
	header {
		justify-content: space-between;
		flex-wrap: wrap;
		padding-bottom: 1rem;
		margin-bottom: 1rem;
		border-bottom: 1px solid var(--line-divider);
	}
	h1 { font-size: 1.75rem; font-weight: 700; }
	.tag-toggle { color: var(--archive-ink); padding-block: .5rem; font-size: .9rem; }
	.article-tags { display: block; font-size: .83rem; color: var(--archive-ink); font-weight: 400; padding-top: .2rem; }
	nav { flex-wrap: wrap; font-size: .95rem; color: var(--archive-muted); }
	nav a:hover, p a, .archive-row:hover .archive-title { color: var(--archive-ink); text-decoration: underline; text-underline-offset: .25em; }
	section { position: relative; padding-left: 1.5rem; margin: .4rem 0; }
	section::before {
		content: "";
		position: absolute;
		left: .4rem;
		inset-block: 1.5rem .8rem;
		width: 1px;
		background: var(--line-divider);
	}
	.year-toggle {
		position: relative;
		width: 100%;
		font-size: 1.6rem;
		font-weight: 700;
		color: var(--archive-ink);
		gap: .75rem;
		padding: .5rem 0;
	}
	.year-toggle::before, .archive-row::before {
		content: "";
		position: absolute;
		left: -1.1rem;
		top: 50%;
		transform: translate(-50%, -50%);
		border-radius: 50%;
		background: var(--card-bg);
		box-shadow: 0 0 0 .25rem var(--card-bg);
	}
	.year-toggle::before { width: .78rem; height: .78rem; border: 3px solid var(--primary); }
	.year-toggle small { margin-left: auto; font-size: .9rem; color: var(--archive-muted); font-weight: 400; }
	.archive-arrow { width: 1.15rem; }
	[aria-expanded="false"] .archive-arrow { transform: rotate(-90deg); }
	.archive-row {
		position: relative;
		display: grid;
		grid-template-columns: 3.45rem minmax(0,1fr) auto;
		gap: .2rem 1rem;
		align-items: baseline;
		padding: .82rem 0;
		line-height: 1.65;
	}
	.archive-row + .archive-row { border-top: 1px solid var(--line-divider); }
	.archive-row::before { width: .4rem; height: .4rem; top: 1.65rem; background: var(--archive-muted); }
	.archive-row:is(:hover,:focus-visible)::before { background: var(--primary); }
	.archive-row time { font-size: .9rem; font-variant-numeric: tabular-nums; color: var(--archive-muted); }
	.archive-title { font-size: 1.03rem; font-weight: 600; overflow-wrap: anywhere; }
	.archive-row small { font-size: .8rem; color: var(--archive-muted); max-width: 8em; overflow-wrap: anywhere; }
	.archive-index :is(a,button):focus-visible { outline: 2px solid var(--archive-ink); outline-offset: 3px; }
	@container (max-width: 510px) {
		nav { gap: .8rem; }
		.archive-row { grid-template-columns: 3rem minmax(0,1fr); column-gap: .6rem; }
		.archive-row small { grid-column: 2; max-width: none; }
		.archive-title { font-size: 1rem; }
	}
</style>
