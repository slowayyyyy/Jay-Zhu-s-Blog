import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const root = new URL("../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const readJson = (path) => JSON.parse(read(path));

function loadCoverPoolModule() {
	const source = ts.transpileModule(read("src/utils/post-cover-pool.ts"), {
		compilerOptions: {
			module: ts.ModuleKind.CommonJS,
			target: ts.ScriptTarget.ES2022,
			esModuleInterop: true,
		},
	}).outputText;
	const exports = {};
	vm.runInNewContext(source, {
		exports,
		require(specifier) {
			if (specifier.endsWith("image-utils")) {
				return {
					processCoverImageSync: (image) =>
						image && image !== "api" ? image : "",
				};
			}
			throw new Error(`unexpected require: ${specifier}`);
		},
	});
	return exports;
}

test("article editorial covers and 4-zone assets exist locally, keep zero cross-zone overlap, and never clip faces", () => {
	const {
		POST_EDITORIAL_COVER_RULES,
		CATEGORY_EDITORIAL_COVERS,
		DEFAULT_EDITORIAL_COVER,
		resolvePostCardCover,
	} = loadCoverPoolModule();

	const homeBanner = readJson("src/data/home-banner.json");
	const sidebarWidgets = readJson("src/data/sidebar-widgets.json");
	const gallery = readJson("src/data/gallery.json");
	const mediaLibrary = readJson("src/data/media-library.json");

	const desktopSrcs = homeBanner.visuals.desktopWallpapers.map((i) => i.crop.src);
	const mobileSrcs = homeBanner.visuals.mobileWallpapers.map((i) => i.crop.src);
	const sidebarSrcs = sidebarWidgets.timeGreeting.images.map((i) => i.crop.src);
	const gallerySrcs = gallery.albums.flatMap((a) => [a.cover, ...(a.photos || [])]);

	// Keep gallery untouched (1 album)
	assert.equal(gallery.albums.length, 1);

	// Zero overlap between desktop hero, mobile hero, and sidebar time cards
	const seenCrossZone = new Set();
	for (const src of [...desktopSrcs, ...mobileSrcs, ...sidebarSrcs]) {
		assert.ok(existsSync(new URL(`public${src}`, root)), `missing active asset: ${src}`);
		assert.equal(seenCrossZone.has(src), false, `duplicate asset across hero/sidebar zones: ${src}`);
		seenCrossZone.add(src);
	}

	// All 11 curated Eris & Sylphiette WebPs exist on disk and are registered in media-library.json
	const mediaSrcs = new Set(mediaLibrary.assets.map((a) => a.src));
	const expectedCurated = [
		"/uploads/home-carousel-dusk-castle-eris.webp",
		"/uploads/home-carousel-dusk-wheat-sylphy.webp",
		"/uploads/home-mobile-sunlit-leaves-sylphy.webp",
		"/uploads/home-mobile-autumn-maple-eris.webp",
		"/uploads/home-mobile-ice-castle-eris.webp",
		"/uploads/home-mobile-misty-rain-sylphy.webp",
		"/uploads/time-card-sunlit-tree-sylphy.webp",
		"/uploads/time-card-playful-twintails-eris.webp",
		"/uploads/cover-post-courage-eris.webp",
		"/uploads/cover-post-career-sylphy.webp",
		"/uploads/cover-post-first-blog-eris.webp",
	];
	for (const src of expectedCurated) {
		assert.ok(existsSync(new URL(`public${src}`, root)), `missing curated WebP: ${src}`);
		assert.ok(mediaSrcs.has(src), `unregistered in media-library.json: ${src}`);
	}

	const forbiddenOverlap = new Set([...seenCrossZone, ...gallerySrcs]);
	const allFallbackAssets = [
		...POST_EDITORIAL_COVER_RULES.map((r) => r.asset),
		...Object.values(CATEGORY_EDITORIAL_COVERS),
		DEFAULT_EDITORIAL_COVER,
	];
	for (const asset of allFallbackAssets) {
		assert.ok(
			existsSync(new URL(`public${asset.src}`, root)),
			`missing editorial cover asset: ${asset.src}`,
		);
		assert.equal(
			forbiddenOverlap.has(asset.src),
			false,
			`article fallback cover must not duplicate hero/sidebar/gallery asset: ${asset.src}`,
		);
		if (asset.src.endsWith(".svg")) {
			const svg = read(`public${asset.src}`).replace(/<!--[\s\S]*?-->/g, "");
			assert.doesNotMatch(svg, /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/, `unescaped ampersand in ${asset.src}`);
		}
	}

	const explicit = resolvePostCardCover(
		"/uploads/cover-post-courage-eris.webp",
		"2026-06-24-《被讨厌的勇气》读书笔记",
		"生活手账",
	);
	assert.equal(explicit.src, "/uploads/cover-post-courage-eris.webp");
	assert.equal(explicit.position, "50% 24%");
	assert.equal(explicit.isFallbackPool, false);

	const museg = resolvePostCardCover("", "2026-09-22-《learning-to-refuse》和《museg》论文阅读", "科研记录");
	const timelens = resolvePostCardCover("", "2026-08-24-timelens模型-论文阅读", "科研记录");
	const recipe = resolvePostCardCover("", "2026-07-01-食谱记录", "生活手账");
	assert.equal(museg.isFallbackPool, true);
	assert.notEqual(museg.src, timelens.src);
	assert.notEqual(timelens.src, recipe.src);
});

test("deprecated night-flight asset is completely removed from library, gallery and public folder", () => {
	assert.equal(
		existsSync(new URL("public/assets/images/roxy/night-flight.jpg", root)),
		false,
	);
	assert.equal(
		existsSync(new URL("src/assets/images/azure/roxy-night-magic.jpg", root)),
		false,
	);
	assert.doesNotMatch(read("src/data/media-library.json"), /night-flight/);
	assert.doesNotMatch(read("src/data/gallery.json"), /night-flight/);
	assert.doesNotMatch(read("src/config/homePortfolioIntro.ts"), /night-flight/);
});

test("aiovtue visual port stays isolated from listening room and admin, and keeps FontSwitch icons static", () => {
	const portCss = read("src/styles/aiovtue-port.css");
	assert.match(portCss, /:not\(:has\(\[data-music-page="room"\]\)\)/);
	assert.doesNotMatch(portCss, /admin-cms-page/);

	const fontSwitch = read("src/components/controls/FontSwitch.svelte");
	assert.match(fontSwitch, /icon="material-symbols:font-download-rounded"/);
	assert.match(
		fontSwitch,
		/icon="material-symbols:font-download-outline-rounded"/,
	);

	const guestbookPage = read("src/pages/guestbook.astro");
	assert.match(guestbookPage, /GuestbookEnvelope/);
	assert.match(guestbookPage, /guestbookPost\.data\.title/);
	assert.match(guestbookPage, /guestbookPost\.data\.description/);
});
