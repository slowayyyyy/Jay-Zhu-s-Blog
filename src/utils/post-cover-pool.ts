import { processCoverImageSync } from "@/utils/image-utils";

export interface PostCoverAsset {
	src: string;
	position: string;
}

/**
 * Curated local Roxy & scenic cover artwork pool used deterministically on
 * homepage cards when a post does not define an explicit frontmatter `image`.
 * Every entry points to a verified local asset under `public/`.
 */
export const DEFAULT_POST_COVER_POOL: readonly PostCoverAsset[] = [
	{ src: "/uploads/home-carousel-forest-stream-roxy.webp", position: "50% 34%" },
	{ src: "/uploads/home-carousel-waterfall-cloak-roxy.webp", position: "54% 24%" },
	{ src: "/uploads/time-card-sunset-smile-roxy.webp", position: "62% 32%" },
	{ src: "/uploads/time-card-afternoon-nap-roxy.webp", position: "65% 28%" },
	{ src: "/uploads/home-desktop-water-magic-clean.webp", position: "50% 36%" },
	{ src: "/uploads/home-desktop-portrait-magic-clean.webp", position: "50% 28%" },
	{ src: "/uploads/home-carousel-miss-you-clean.webp", position: "56% 36%" },
	{ src: "/uploads/home-carousel-sunset-street-clean.webp", position: "36% 38%" },
	{ src: "/uploads/time-card-study-clean.webp", position: "50% 36%" },
	{ src: "/uploads/time-card-sunset-rest.jpg", position: "50% 45%" },
	{ src: "/assets/images/roxy/field-journey.jpg", position: "50% 30%" },
	{ src: "/assets/images/roxy/night-flight.jpg", position: "50% 32%" },
	{ src: "/assets/images/roxy/magic-preview.jpg", position: "50% 32%" },
	{ src: "/uploads/home-carousel-collage-clean.webp", position: "50% 18%" },
	{ src: "/assets/images/music-room/windowlight-scene.webp", position: "50% 42%" },
	{ src: "/assets/images/music-room/listening-corner.webp", position: "50% 44%" },
] as const;

function hashEntryId(seed: string): number {
	let hash = 2166136261;
	for (let i = 0; i < seed.length; i += 1) {
		hash ^= seed.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}
	return hash >>> 0;
}

/**
 * Resolves the display cover for homepage post cards and featured Bento cards.
 * - Explicit frontmatter `image` (or enabled `"api"`) always takes priority.
 * - Posts without a frontmatter cover receive a deterministic local Roxy cover
 *   (optionally offset by `slotIndex` so adjacent cards on page 1 never repeat).
 */
export function resolvePostCardCover(
	explicitImage: string | undefined,
	entryId: string,
	slotIndex?: number,
): { src: string; position: string; isFallbackPool: boolean } {
	const processed = processCoverImageSync(explicitImage, entryId);
	if (processed) {
		return { src: processed, position: "center", isFallbackPool: false };
	}

	const poolIndex =
		typeof slotIndex === "number" && Number.isFinite(slotIndex)
			? Math.abs(Math.trunc(slotIndex)) % DEFAULT_POST_COVER_POOL.length
			: hashEntryId(entryId) % DEFAULT_POST_COVER_POOL.length;
	const asset = DEFAULT_POST_COVER_POOL[poolIndex];
	return {
		src: asset.src,
		position: asset.position,
		isFallbackPool: true,
	};
}
