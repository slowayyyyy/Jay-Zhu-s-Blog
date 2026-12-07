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

test("category editorial covers exist locally, respect explicit frontmatter images, and never duplicate hero or sidebar assets", () => {
	const {
		CATEGORY_EDITORIAL_COVERS,
		DEFAULT_EDITORIAL_COVER,
		resolvePostCardCover,
	} = loadCoverPoolModule();

	const homeBanner = readJson("src/data/home-banner.json");
	const sidebarWidgets = readJson("src/data/sidebar-widgets.json");
	const forbiddenOverlap = new Set([
		...homeBanner.visuals.desktopWallpapers.map((item) => item.crop.src),
		...homeBanner.visuals.mobileWallpapers.map((item) => item.crop.src),
		...sidebarWidgets.timeGreeting.images.map((item) => item.crop.src),
	]);

	const allFallbackAssets = [
		...Object.values(CATEGORY_EDITORIAL_COVERS),
		DEFAULT_EDITORIAL_COVER,
	];
	for (const asset of allFallbackAssets) {
		assert.ok(
			existsSync(new URL(`public${asset.src}`, root)),
			`missing category cover asset: ${asset.src}`,
		);
		assert.equal(
			forbiddenOverlap.has(asset.src),
			false,
			`article fallback cover must not duplicate hero/sidebar asset: ${asset.src}`,
		);
	}

	const explicit = resolvePostCardCover(
		"/uploads/custom.webp",
		"demo-post",
		"科研记录",
	);
	assert.equal(explicit.src, "/uploads/custom.webp");
	assert.equal(explicit.position, "50% 25%");
	assert.equal(explicit.isFallbackPool, false);

	const research = resolvePostCardCover("", "post-a", "科研记录");
	const notes = resolvePostCardCover("", "post-b", "学习笔记");
	const life = resolvePostCardCover("", "post-c", "生活手账");
	assert.equal(research.isFallbackPool, true);
	assert.notEqual(research.src, notes.src);
	assert.notEqual(notes.src, life.src);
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
