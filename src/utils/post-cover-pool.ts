import { processCoverImageSync } from "@/utils/image-utils";

export interface PostCoverAsset {
	src: string;
	position: string;
}

/**
 * Per-article bespoke luminous editorial covers matched by entry ID keyword.
 * Each paper/journal gets its own unique, soft high-key Canglan watercolor +
 * frosted-glass composition so no two homepage cards look duplicated, while
 * blending seamlessly alongside curated light-key anime covers.
 */
export const POST_EDITORIAL_COVER_RULES: ReadonlyArray<{
	match: string;
	asset: PostCoverAsset;
}> = [
	{
		match: "learning-to-refuse",
		asset: {
			src: "/assets/images/covers/post-refuse-museg.svg",
			position: "50% 42%",
		},
	},
	{
		match: "how-should-video-llms-output-time",
		asset: {
			src: "/assets/images/covers/post-output-time.svg",
			position: "50% 42%",
		},
	},
	{
		match: "timelens",
		asset: {
			src: "/assets/images/covers/post-timelens.svg",
			position: "50% 42%",
		},
	},
	{
		match: "time-r1",
		asset: {
			src: "/assets/images/covers/post-time-r1.svg",
			position: "50% 42%",
		},
	},
	{
		match: "vtg-llm",
		asset: {
			src: "/assets/images/covers/post-vtg-llm.svg",
			position: "50% 42%",
		},
	},
	{
		match: "vtimellm",
		asset: {
			src: "/assets/images/covers/post-vtimellm.svg",
			position: "50% 42%",
		},
	},
	{
		match: "tfvtg",
		asset: {
			src: "/assets/images/covers/post-tfvtg.svg",
			position: "50% 42%",
		},
	},
	{
		match: "moment-detr",
		asset: {
			src: "/assets/images/covers/post-moment-detr.svg",
			position: "50% 42%",
		},
	},
	{
		match: "食谱记录",
		asset: {
			src: "/assets/images/covers/post-recipe-journal.svg",
			position: "50% 42%",
		},
	},
];

/**
 * Category-unified calm Canglan editorial covers used for future posts without
 * an explicit frontmatter `image` or bespoke slug entry.
 *
 * Strictly partitioned away from `home-banner.json` (Hero carousel),
 * `sidebar-widgets.json` (right-sidebar TimeGreeting cards), and `gallery.json`.
 */
export const CATEGORY_EDITORIAL_COVERS: Readonly<
	Record<string, PostCoverAsset>
> = {
	科研记录: {
		src: "/assets/images/covers/category-research.svg",
		position: "50% 42%",
	},
	学习笔记: {
		src: "/assets/images/covers/category-notes.svg",
		position: "50% 42%",
	},
	生活手账: {
		src: "/assets/images/covers/category-life.svg",
		position: "50% 44%",
	},
};

export const DEFAULT_EDITORIAL_COVER: PostCoverAsset = {
	src: "/assets/images/covers/category-default.svg",
	position: "50% 44%",
};

/**
 * Resolves the display cover for homepage post cards and featured Bento cards.
 * - Explicit frontmatter `image` (or enabled `"api"`) always takes priority,
 *   using a head-safe upper-center focal position (`50% 24%`) so portraits never
 *   clip faces or sink into the bottom card fade.
 * - Articles without an explicit cover first match a bespoke luminous editorial
 *   cover by slug, then gracefully fall back to a cohesive category cover.
 */
export function resolvePostCardCover(
	explicitImage: string | undefined,
	entryId: string,
	category?: string | null,
): { src: string; position: string; isFallbackPool: boolean } {
	const processed = processCoverImageSync(explicitImage, entryId);
	if (processed) {
		return { src: processed, position: "50% 24%", isFallbackPool: false };
	}

	const normalizedId = (entryId || "").toLowerCase();
	const matchedRule = POST_EDITORIAL_COVER_RULES.find((rule) =>
		normalizedId.includes(rule.match.toLowerCase()),
	);
	if (matchedRule) {
		return {
			src: matchedRule.asset.src,
			position: matchedRule.asset.position,
			isFallbackPool: true,
		};
	}

	const normalizedCategory = (category || "").trim();
	const asset =
		CATEGORY_EDITORIAL_COVERS[normalizedCategory] || DEFAULT_EDITORIAL_COVER;
	return {
		src: asset.src,
		position: asset.position,
		isFallbackPool: true,
	};
}
