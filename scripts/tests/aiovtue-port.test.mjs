import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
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

test("all 14 posts have explicit illustrated covers, homepage carousel uses 6 ordered slides, and all zones keep zero overlap", () => {
	const {
		CATEGORY_EDITORIAL_COVERS,
		DEFAULT_EDITORIAL_COVER,
		resolvePostCardCover,
	} = loadCoverPoolModule();

	const homeBanner = readJson("src/data/home-banner.json");
	const sidebarWidgets = readJson("src/data/sidebar-widgets.json");
	const gallery = readJson("src/data/gallery.json");
	const mediaLibrary = readJson("src/data/media-library.json");
	const mediaSrcs = new Set(mediaLibrary.assets.map((a) => a.src));

	const desktopSrcs = homeBanner.visuals.desktopWallpapers.map((i) => i.crop.src);
	const mobileSrcs = homeBanner.visuals.mobileWallpapers.map((i) => i.crop.src);
	const sidebarSrcs = sidebarWidgets.timeGreeting.images.map((i) => i.crop.src);
	const gallerySrcs = gallery.albums.flatMap((a) => [a.cover, ...(a.photos || [])]);

	// Desktop hero carousel: 4 shuffled Roxy + Eris ED13 + Sylphy SD11 + Sylphy SD02 (7 slides)
	assert.deepEqual(desktopSrcs, [
		"/uploads/home-carousel-waterfall-cloak-roxy.webp",
		"/uploads/home-carousel-sunset-street-clean.webp",
		"/uploads/home-carousel-forest-stream-roxy.webp",
		"/uploads/home-carousel-i-miss-you-original.webp",
		"/uploads/home-carousel-dusk-castle-eris.webp",
		"/uploads/home-carousel-dusk-wheat-sylphy.webp",
		"/uploads/home-carousel-sunlit-tree-sylphy.webp",
	]);

	// Retired 3 Roxy slides stay preserved on disk and are repurposed cleanly off the homepage hero
	const retired = [
		"/uploads/home-desktop-water-magic-clean.webp",
		"/uploads/home-desktop-portrait-magic-clean.webp",
		"/uploads/home-carousel-collage-clean.webp",
	];
	for (const src of retired) {
		assert.ok(existsSync(new URL(`public${src}`, root)), `retired asset must not be deleted: ${src}`);
		assert.equal(desktopSrcs.includes(src), false, `retired asset must stay off desktop hero: ${src}`);
	}
	assert.ok(sidebarSrcs.includes("/uploads/home-desktop-water-magic-clean.webp"));
	assert.match(read("src/components/features/GuestbookEnvelope.astro"), /home-desktop-portrait-magic-clean\.webp/);
	assert.match(read("src/pages/anime.astro"), /home-carousel-collage-clean\.webp/);

	// Sample gallery album removed per user request (awaiting future gallery rebuild)
	assert.equal(gallery.albums.length, 0);

	// Zero overlap between desktop hero, mobile hero, sidebar time cards, and gallery
	const seenZones = new Set();
	for (const src of [...desktopSrcs, ...mobileSrcs, ...sidebarSrcs]) {
		assert.ok(existsSync(new URL(`public${src}`, root)), `missing active asset: ${src}`);
		assert.equal(seenZones.has(src), false, `duplicate asset across hero/sidebar zones: ${src}`);
		seenZones.add(src);
	}

	// Every single Markdown post in src/content/posts/ must have a real, unique, existing frontmatter cover
	const postFiles = readdirSync(new URL("src/content/posts/", root)).filter((f) => f.endsWith(".md"));
	assert.ok(postFiles.length >= 14);
	const seenPostCovers = new Set();
	for (const file of postFiles) {
		const content = read(`src/content/posts/${file}`);
		const fm = content.match(/^---\n([\s\S]*?)\n---/)?.[1] || "";
		const image = fm.match(/^image:\s*["']?([^"'\n]+)["']?/m)?.[1]?.trim() || "";
		assert.ok(image.startsWith("/uploads/cover-post-"), `post missing explicit illustrated cover: ${file} -> "${image}"`);
		assert.ok(existsSync(new URL(`public${image}`, root)), `missing post cover on disk: ${image}`);
		assert.ok(mediaSrcs.has(image), `post cover not registered in media-library.json: ${image}`);
		assert.equal(seenPostCovers.has(image), false, `duplicate post cover across articles: ${image}`);
		assert.equal(seenZones.has(image), false, `post cover duplicates hero/sidebar asset: ${image}`);
		seenPostCovers.add(image);
	}

	// Category fallback covers remain valid for future posts without frontmatter images
	for (const asset of [...Object.values(CATEGORY_EDITORIAL_COVERS), DEFAULT_EDITORIAL_COVER]) {
		assert.ok(existsSync(new URL(`public${asset.src}`, root)), `missing category cover: ${asset.src}`);
		assert.equal(seenZones.has(asset.src), false);
		assert.equal(gallerySrcs.includes(asset.src), false);
	}

	const explicit = resolvePostCardCover("/uploads/cover-post-courage.webp", "demo", "生活手账");
	assert.equal(explicit.src, "/uploads/cover-post-courage.webp");
	assert.equal(explicit.position, "50% 42%");
	assert.equal(explicit.isFallbackPool, false);

	const fallback = resolvePostCardCover("", "future-post", "科研记录");
	assert.equal(fallback.isFallbackPool, true);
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

	const guestbookEnvelope = read("src/components/features/GuestbookEnvelope.astro");
	assert.doesNotMatch(guestbookEnvelope, /defaultDanmakuItems|data-fallback-danmaku|路过的旅人|夜航书签|水纹访客|清晨咖啡/);
});

test("homepage cinema hero uses subtitle-only framing, hides initial navbar, and removes flat haze", () => {
	const homeBanner = readJson("src/data/home-banner.json");
	assert.equal(homeBanner.wallpaper.dimOpacity, 0);
	assert.equal(homeBanner.wallpaper.wavesDesktop, false);
	assert.equal(homeBanner.wallpaper.wavesMobile, false);
	assert.equal(homeBanner.home.navigationOnDemand, true);

	const heroComponent = read("src/components/features/HomeHeroContent.astro");
	assert.doesNotMatch(heroComponent, /AZURE CORRIDOR/);
	assert.match(heroComponent, /home-hero-title sr-only/);
	assert.match(heroComponent, /data-hero-counter/);
	assert.match(heroComponent, /data-hero-goto/);
	assert.match(heroComponent, /data-hero-pause/);
	assert.doesNotMatch(heroComponent, /home-hero-links/);

	const layout = read("src/layouts/MainGridLayout.astro");
	assert.match(layout, /home-hero-cinema-scrim/);
	assert.match(layout, /hero:slide-change/);

	const heroCss = read("src/styles/immersive-home.css");
	assert.match(heroCss, /@keyframes hero-cinema-breathe/);
	assert.match(heroCss, /#banner-images-container \.slide-item\s*\{[^}]*inset:\s*-20px;[^}]*--hero-px/);
	assert.match(heroCss, /\.scroll-down-indicator\s*\{[^}]*left:\s*0;[^}]*right:\s*0;[^}]*width:\s*max-content;[^}]*margin-inline:\s*auto;[^}]*transform:\s*none;/);

	// 1:1 AIOVTUE homepage idle navbar: transparent bar with hidden center .nav-links until hover/scroll
	const portCss = read("src/styles/aiovtue-port.css");
	assert.match(portCss, /body\.is-home\.immersive-home\.home-navigation-demand:not\(\.home-nav-visible\)[\s\S]*?\.nav-links\s*\{[\s\S]*?visibility:\s*hidden !important;/);
	assert.match(portCss, /--navbar-collapse-duration-show:\s*0\.34s;/);
	assert.match(portCss, /--navbar-collapse-duration-hide:\s*0\.26s;/);
});

test("tools Research & Writing section uses exact 5 requested tools and inner routes resolve distinct banners", () => {
	const tools = readJson("src/data/tools.json");
	const rw = tools.sections.find((s) => s.title === "研究与写作");
	assert.ok(rw);
	assert.deepEqual(
		rw.items.map((i) => i.name),
		["ChatGPT", "Gemini", "Zotero", "Typora", "GitHub"],
	);

	const bannerRouteSource = ts.transpileModule(read("src/utils/banner-route.ts"), {
		compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
	}).outputText;
	const routeExports = {};
	vm.runInNewContext(bannerRouteSource, { exports: routeExports });
	const { resolveBannerSlideIndex } = routeExports;

	assert.equal(resolveBannerSlideIndex("/", 7), 0);
	const innerRoutes = ["/dynamic/", "/music/", "/archive/", "/changelog/", "/friends/", "/moments/", "/guestbook/", "/tools/", "/about/"];
	for (const route of innerRoutes) {
		const idx = resolveBannerSlideIndex(route, 7);
		assert.ok(idx >= 1 && idx < 7, `inner route must not fall back to homepage slide 0: ${route} -> ${idx}`);
	}
	assert.notEqual(resolveBannerSlideIndex("/friends/", 7), resolveBannerSlideIndex("/moments/", 7));
	assert.notEqual(resolveBannerSlideIndex("/friends/", 7), resolveBannerSlideIndex("/changelog/", 7));
	assert.notEqual(resolveBannerSlideIndex("/tools/", 7), resolveBannerSlideIndex("/about/", 7));

	// Guard against Swup contentReplaced flashing Slide 0 when no fixed wallpaper is selected
	const settingUtils = read("src/utils/setting-utils.ts");
	assert.match(settingUtils, /if \(hadStoredSelection \|\| hadDomSelection\)\s*\{\s*clearSelectedWallpaperFromDocument\(\);/);
	assert.match(read("src/styles/layout-styles.css"), /\.slide-item\.is-previous\s*\{/);
});
