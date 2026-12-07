import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const root = new URL("../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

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

test("post cover pool resolves verified local assets and respects explicit frontmatter images", () => {
	const { DEFAULT_POST_COVER_POOL, resolvePostCardCover } =
		loadCoverPoolModule();
	assert.ok(DEFAULT_POST_COVER_POOL.length >= 12);
	for (const asset of DEFAULT_POST_COVER_POOL) {
		assert.ok(
			existsSync(new URL(`public${asset.src}`, root)),
			`missing cover pool asset: ${asset.src}`,
		);
	}

	const explicit = resolvePostCardCover("/uploads/custom.webp", "demo-post", 0);
	assert.equal(explicit.src, "/uploads/custom.webp");
	assert.equal(explicit.isFallbackPool, false);

	const slot0 = resolvePostCardCover("", "post-a", 0);
	const slot1 = resolvePostCardCover("", "post-b", 1);
	assert.equal(slot0.isFallbackPool, true);
	assert.notEqual(slot0.src, slot1.src);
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
