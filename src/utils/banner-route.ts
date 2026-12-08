/**
 * Maps each route pathname to a distinct slide index in the desktop banner pool
 * so inner pages never monotonously fall back to homepage Slide 0.
 *
 * Current 7-slide desktop order:
 * 0: Roxy waterfall cloak (Homepage opening)
 * 1: Roxy sunset street
 * 2: Roxy forest stream
 * 3: Roxy I Miss You
 * 4: Eris dusk castle
 * 5: Sylphiette dusk wheat
 * 6: Sylphiette sunlit tree (3K)
 */
const ROUTE_BANNER_INDEX_MAP: Record<string, number> = {
	"/": 0,
	"/dynamic": 2,
	"/music": 3,
	"/archive": 4,
	"/categories": 1,
	"/tags": 6,
	"/changelog": 1,
	"/friends": 5,
	"/moments": 2,
	"/guestbook": 4,
	"/gallery": 3,
	"/anime": 5,
	"/bangumi": 4,
	"/tools": 6,
	"/about": 1,
	"/sponsor": 3,
	"/search": 2,
};

export function normalizeBannerRoute(rawPath: string): string {
	let path = (rawPath || "/").split(/[?#]/)[0] || "/";
	try {
		path = decodeURIComponent(path);
	} catch {
		// Keep raw path when malformed percent-encoding is encountered.
	}
	if (!path.startsWith("/")) path = `/${path}`;
	return path.length > 1 ? path.replace(/\/+$/, "") : "/";
}

export function resolveBannerSlideIndex(
	rawPath: string,
	slideCount: number,
): number {
	const total = Math.max(1, Math.floor(slideCount));
	if (total <= 1) return 0;

	const path = normalizeBannerRoute(rawPath);
	if (path === "/") return 0;

	const exact = ROUTE_BANNER_INDEX_MAP[path];
	if (typeof exact === "number") {
		return exact % total;
	}

	// Prefix match for nested routes such as /archive/..., /music/...
	for (const [prefix, index] of Object.entries(ROUTE_BANNER_INDEX_MAP)) {
		if (prefix !== "/" && path.startsWith(`${prefix}/`)) {
			return index % total;
		}
	}

	// Deterministic non-zero spread across slides 1..(total-1) for articles (/posts/...) and other pages
	let hash = 2166136261;
	for (let i = 0; i < path.length; i++) {
		hash ^= path.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}
	return 1 + (Math.abs(hash) % (total - 1));
}
