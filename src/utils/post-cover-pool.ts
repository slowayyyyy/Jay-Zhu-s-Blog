import { processCoverImageSync } from "@/utils/image-utils";

export interface PostCoverAsset {
	src: string;
	position: string;
}

/**
 * Category-unified calm Canglan editorial covers used for posts without an
 * explicit frontmatter `image`.
 *
 * Strictly partitioned away from `home-banner.json` (Hero carousel) and
 * `sidebar-widgets.json` (right-sidebar TimeGreeting cards) so homepage cards
 * never duplicate hero/sidebar artwork or clash across disparate art styles.
 */
export const CATEGORY_EDITORIAL_COVERS: Readonly<Record<string, PostCoverAsset>> = {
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
 *   using a head-safe upper-center focal position (`50% 25%`) so portraits do
 *   not clip faces.
 * - Posts without a frontmatter cover receive a cohesive category-matched
 *   Canglan editorial cover, avoiding cross-module repetition and visual noise.
 */
export function resolvePostCardCover(
	explicitImage: string | undefined,
	entryId: string,
	category?: string | null,
): { src: string; position: string; isFallbackPool: boolean } {
	const processed = processCoverImageSync(explicitImage, entryId);
	if (processed) {
		return { src: processed, position: "50% 25%", isFallbackPool: false };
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
