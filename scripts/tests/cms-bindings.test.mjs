import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import {
	listeningNotes,
	musicLibrary,
	selectTracks,
} from "../../src/lib/music-library.mjs";
import {
	ADMIN_ACTIVITY_TYPES,
	ADMIN_COLOR_OPTIONS,
	ADMIN_ICON_OPTIONS,
} from "../../src/scripts/admin-choice-options.js";
import {
	ADMIN_QUICK_ROUTES,
	ADMIN_SIDEBAR_SECTIONS,
	filterQuickRoutes,
} from "../../src/scripts/admin-studio-ui.js";

const root = new URL("../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const readJson = (path) => JSON.parse(read(path));

const siteAppearanceData = readJson("src/data/site-appearance.json");
const homeBannerData = readJson("src/data/home-banner.json");
const sidebarWidgetsData = readJson("src/data/sidebar-widgets.json");
const navigationPagesData = readJson("src/data/navigation-pages.json");
const musicPlaylistData = readJson("src/data/music-playlist.json");
const integrationsData = readJson("src/data/integrations.json");
const sponsorData = readJson("src/data/sponsor.json");

const yaml = createRequire(import.meta.resolve("astro/package.json"))("yaml");
const cms = yaml.parse(read("public/admin/config.yml"));

const findCmsFile = (collectionName, fileName) =>
	cms.collections
		.find((c) => c.name === collectionName)
		?.files?.find((f) => f.name === fileName);

// Simulate changed CMS JSON in memory, without saving fake data to the user's files.
function config(path, overrides = {}) {
	const source = ts.transpileModule(read(path), {
		compilerOptions: {
			module: ts.ModuleKind.CommonJS,
			target: ts.ScriptTarget.ES2022,
			esModuleInterop: true,
		},
	}).outputText;
	const exports = {};
	const defaults = {
		"site-appearance.json": siteAppearanceData,
		"home-banner.json": homeBannerData,
		"sidebar-widgets.json": sidebarWidgetsData,
		"navigation-pages.json": navigationPagesData,
		"music-playlist.json": musicPlaylistData,
		"integrations.json": integrationsData,
		"sponsor.json": sponsorData,
	};
	vm.runInNewContext(source, {
		exports,
		require(specifier) {
			if (specifier.endsWith("music-library.mjs")) return { musicLibrary };
			if (specifier.endsWith("navBarConfig")) {
				return { NavBarSearchMethod: { PageFind: 0, MeiliSearch: 1 } };
			}
			const matched = Object.keys(defaults).find((key) =>
				specifier.endsWith(key),
			);
			assert.ok(matched, `unexpected require in ${path}: ${specifier}`);
			return overrides[matched] ?? defaults[matched];
		},
	});
	return exports;
}

test("changed CMS title, short quotes, wallpaper mode and video reach backgroundWallpaper, with an empty-pool fallback", () => {
	const homeBanner = structuredClone(homeBannerData);
	const siteAppearance = structuredClone(siteAppearanceData);
	homeBanner.hero.title = "测试横幅";
	homeBanner.hero.subtitle = "备用短句";
	homeBanner.home.momentQuotes = [" 第一条 ", "", "第二条"];
	homeBanner.wallpaper.mode = "fullscreen";
	homeBanner.wallpaper.carouselEffect = "fade";
	siteAppearance.theme.navbarTransparentMode = "semi";

	let actual = config("src/config/backgroundWallpaper.ts", {
		"home-banner.json": homeBanner,
		"site-appearance.json": siteAppearance,
	}).backgroundWallpaper;
	assert.equal(actual.mode, "fullscreen");
	assert.equal(actual.common.carousel.transitionEffect, "fade");
	assert.equal(actual.common.navbar.transparentMode, "semi");
	assert.equal(actual.common.homeText.title, "测试横幅");
	assert.deepEqual(Array.from(actual.common.homeText.subtitle), [
		"第一条",
		"第二条",
	]);

	homeBanner.home.momentQuotes = [];
	homeBanner.visuals.backgroundVideo = "";
	actual = config("src/config/backgroundWallpaper.ts", {
		"home-banner.json": homeBanner,
		"site-appearance.json": siteAppearance,
	}).backgroundWallpaper;
	assert.equal(actual.common.homeText.subtitle, "备用短句");
	assert.equal(actual.playerEnable, false);

	delete homeBanner.home.momentQuotes;
	assert.equal(
		config("src/config/backgroundWallpaper.ts", {
			"home-banner.json": homeBanner,
			"site-appearance.json": siteAppearance,
		}).backgroundWallpaper.common.homeText.subtitle,
		"备用短句",
	);
});

test("siteConfig, navBarConfig, sidebarConfig, effectsConfig, licenseConfig, sponsorConfig, commentConfig and coverImageConfig all reflect CMS changes", () => {
	const sa = structuredClone(siteAppearanceData);
	sa.site.title = "测试回廊";
	sa.theme.hue = 185;
	sa.theme.defaultMode = "dark";
	sa.theme.pageWidth = 88;
	sa.theme.navbarTitle = "自定义导航名";
	sa.effects.sakuraEnable = false;
	sa.effects.sakuraNum = 12;
	sa.license.enable = false;
	sa.license.name = "MIT";

	const np = structuredClone(navigationPagesData);
	np.pages.sponsor = true;
	np.pages.anime = false;
	np.navLabels.home = "首页测试";
	np.navLabels.articlesGroup = "文集";
	np.postList.defaultMode = "list";
	np.postList.postsPerPage = 8;
	np.postDetail.enableCoverInPost = false;

	const sw = structuredClone(sidebarWidgetsData);
	sw.layout.position = "left";
	sw.layout.widgets.announcement = false;
	sw.layout.widgets.timeGreeting = false;
	sw.layout.buildPlatform = "自定义构建平台";
	sw.layout.categoriesCollapseThreshold = 9;

	const ig = structuredClone(integrationsData);
	ig.bilibiliUid = "123456";
	ig.bangumi.userId = "bgm-user";
	ig.bangumi.mode = "static";
	ig.comment.type = "waline";
	ig.comment.walineServerUrl = "https://waline.example.com";
	ig.randomCover.enable = true;

	const sp = structuredClone(sponsorData);
	sp.title = "请我喝咖啡";
	sp.showSponsorsList = true;

	const siteOut = config("src/config/siteConfig.ts", {
		"site-appearance.json": sa,
		"navigation-pages.json": np,
		"integrations.json": ig,
	}).siteConfig;
	assert.equal(siteOut.title, "测试回廊");
	assert.equal(siteOut.themeColor.hue, 185);
	assert.equal(siteOut.themeColor.defaultMode, "dark");
	assert.equal(siteOut.pageWidth, 88);
	assert.equal(siteOut.navbar.title, "自定义导航名");
	assert.equal(siteOut.pages.sponsor, true);
	assert.equal(siteOut.pages.anime, false);
	assert.equal(siteOut.postListLayout.defaultMode, "list");
	assert.equal(siteOut.pagination.postsPerPage, 8);
	assert.equal(siteOut.anime.bilibili.uid, "123456");
	assert.equal(siteOut.bangumi.userId, "bgm-user");
	assert.equal(siteOut.bangumi.mode, "static");

	const navOut = config("src/config/navBarConfig.ts", {
		"navigation-pages.json": np,
	}).navBarConfig;
	assert.equal(navOut.links[0].name, "首页测试");
	assert.equal(navOut.links[3].name, "文集");

	const sidebarOut = config("src/config/sidebarConfig.ts", {
		"sidebar-widgets.json": sw,
	}).sidebarLayoutConfig;
	assert.equal(sidebarOut.position, "left");
	assert.equal(
		sidebarOut.leftComponents.find((c) => c.type === "announcement").enable,
		false,
	);
	assert.equal(
		sidebarOut.leftComponents.find((c) => c.type === "categories")
			.specificConfig.collapseThreshold,
		9,
	);
	assert.equal(
		sidebarOut.rightComponents.find((c) => c.type === "timeGreeting").enable,
		false,
	);
	assert.equal(
		sidebarOut.rightComponents.find((c) => c.type === "siteInfo").specificConfig
			.siteInfo.buildPlatform,
		"自定义构建平台",
	);

	const effectsOut = config("src/config/effectsConfig.ts", {
		"site-appearance.json": sa,
	}).sakuraConfig;
	assert.equal(effectsOut.enable, false);
	assert.equal(effectsOut.sakuraNum, 12);

	const licenseOut = config("src/config/licenseConfig.ts", {
		"site-appearance.json": sa,
	}).licenseConfig;
	assert.equal(licenseOut.enable, false);
	assert.equal(licenseOut.name, "MIT");

	const sponsorOut = config("src/config/sponsorConfig.ts", {
		"sponsor.json": sp,
	}).sponsorConfig;
	assert.equal(sponsorOut.title, "请我喝咖啡");
	assert.equal(sponsorOut.showSponsorsList, true);

	const commentOut = config("src/config/commentConfig.ts", {
		"integrations.json": ig,
	}).commentConfig;
	assert.equal(commentOut.type, "waline");
	assert.equal(commentOut.waline.serverURL, "https://waline.example.com");

	const coverOut = config("src/config/coverImageConfig.ts", {
		"navigation-pages.json": np,
		"integrations.json": ig,
	}).coverImageConfig;
	assert.equal(coverOut.enableInPost, false);
	assert.equal(coverOut.randomCoverImage.enable, true);
});

test("music configuration excludes empty sources without disturbing track/cover/lyrics/translation pairing", () => {
	const content = structuredClone(musicPlaylistData);
	content.playlist.forEach((track) => delete track.hidden);
	content.playlist[0].src = "";
	content.player.volume = 80;
	content.player.playMode = "random";
	const playerCfg = config("src/config/musicConfig.ts", {
		"music-playlist.json": content,
	}).musicPlayerConfig;
	assert.equal(playerCfg.volume, 0.8);
	assert.equal(playerCfg.playMode, "random");
	const tracks = playerCfg.local.playlist;
	assert.equal(tracks.length, musicPlaylistData.playlist.length - 1);
	assert.equal(tracks[0].url, musicPlaylistData.playlist[1].src);
	assert.equal(tracks[0].cover, musicPlaylistData.playlist[1].cover);
	assert.equal(tracks[0].lrc, musicPlaylistData.playlist[1].lrc);
	assert.deepEqual(tracks[0].translations, content.playlist[1].translations);
	content.playlist = [];
	assert.equal(
		config("src/config/musicConfig.ts", { "music-playlist.json": content })
			.musicPlayerConfig.local.playlist.length,
		0,
	);
});

test("hiding songs filters every public selection and playback queue with matching indices, and restores without data loss", () => {
	const content = structuredClone(musicPlaylistData);
	content.playlist.forEach((track) => delete track.hidden);
	const original = structuredClone(content);
	content.playlist[0].hidden = true;
	content.playlist[3].hidden = true;
	content.playlist.at(-1).hidden = true;
	content.playlist[0].note = { text: "Hidden note" };
	content.playlist[1].note = { text: "Visible note" };
	const snapshot = structuredClone(content);
	const visible = musicLibrary(content.playlist);
	const queue = config("src/config/musicConfig.ts", {
		"music-playlist.json": content,
	}).musicPlayerConfig.local.playlist;
	assert.equal(queue.length, original.playlist.length - 3);
	assert.deepEqual(
		Array.from(queue, (track) => track.url),
		visible.map((track) => track.src),
	);
	for (const [index, track] of visible.entries()) {
		assert.equal(track.index, index);
		assert.equal(queue[index].cover, track.cover);
		assert.equal(queue[index].lrc, track.lrc);
		assert.deepEqual(queue[index].translations, track.translations);
	}
	const ids = content.playlist.map((track) => track.id);
	assert.deepEqual(
		selectTracks(visible, ids).map((track) => track.id),
		visible.map((track) => track.id),
	);
	assert.deepEqual(
		listeningNotes(visible)
			.filter((note) => [ids[0], ids[1]].includes(note.id))
			.map((note) => note.id),
		[ids[1]],
	);
	assert.deepEqual(
		content,
		snapshot,
		"filtering must never delete or mutate stored music data",
	);
	for (const track of content.playlist) delete track.hidden;
	assert.deepEqual(
		musicLibrary(content.playlist).map((track) => track.id),
		original.playlist.map((track) => track.id),
	);
	const playlistFile = findCmsFile("music_studio", "music_playlist");
	const hiddenField = playlistFile.fields
		.find((field) => field.name === "playlist")
		.fields.find((field) => field.name === "hidden");
	assert.equal(hiddenField.widget, "boolean");
	assert.equal(hiddenField.default, false);
	assert.equal(hiddenField.required, false);
});

test("all songs may be hidden safely while legacy songs remain visible by default", () => {
	const content = structuredClone(musicPlaylistData);
	content.playlist.forEach((track) => (track.hidden = true));
	assert.equal(musicLibrary(content.playlist).length, 0);
	assert.equal(
		config("src/config/musicConfig.ts", { "music-playlist.json": content })
			.musicPlayerConfig.local.playlist.length,
		0,
	);
	assert.equal(listeningNotes(musicLibrary(content.playlist)).length, 0);
	content.playlist[2].hidden = false;
	assert.deepEqual(
		musicLibrary(content.playlist).map((track) => track.index),
		[0],
	);
	delete content.playlist[2].hidden;
	assert.equal(musicLibrary(content.playlist)[0].id, content.playlist[2].id);
	assert.doesNotMatch(
		read("src/components/features/MusicPlayer.astro"),
		/musicPlaylist\.playlist\[0\]/,
	);
});

test("YOASOBI たぶん keeps audio, cover, karaoke timing and translation lines paired", () => {
	const track = musicPlaylistData.playlist.find(
		(item) => item.name === "たぶん (大概)",
	);
	assert.ok(track);
	assert.equal(track.src, "/media/audio/20260919-yoasobi-tabun.mp3");
	assert.equal(track.cover, "/assets/images/music-covers/10-yoasobi-tabun.png");
	assert.equal(track.lrc, "/lyrics/yoasobi-tabun.json");
	const karaoke = JSON.parse(read(`public${track.lrc}`));
	assert.equal(karaoke.format, "karaoke-v1");
	assert.equal(karaoke.lines.length, 62);
	assert.equal(track.translations.length, karaoke.lines.length);
	assert.equal(karaoke.lines[0].text, "涙流すことすら無いまま");
	assert.equal(karaoke.lines.at(-1).text, "少し冷えた朝だ");
	assert.ok(karaoke.lines.every((line) => line.words.length > 0));
});

test("蔡健雅 下一次爱情来的时候 keeps its audio and timed KRC lyrics paired", () => {
	const track = musicPlaylistData.playlist.find(
		(item) => item.name === "下一次爱情来的时候",
	);
	assert.ok(track);
	assert.equal(track.artist, "蔡健雅");
	assert.equal(track.src, "/media/audio/20261009-tanya-next-love.mp3");
	assert.equal(
		track.cover,
		"/assets/images/music-covers/11-tanya-next-love.png",
	);
	assert.equal(track.lrc, "/lyrics/tanya-next-love.json");
	const karaoke = JSON.parse(read(`public${track.lrc}`));
	assert.equal(karaoke.format, "karaoke-v1");
	assert.equal(karaoke.lines.length, 36);
	assert.equal(karaoke.lines[0].text, "下一次爱情来的时候");
	assert.equal(karaoke.lines.at(-1).text, "我会等待 下一次爱情再来");
	assert.ok(karaoke.lines.every((line) => line.words.length > 0));
	assert.ok(
		karaoke.lines.every((line) =>
			line.words.every((word) => word.start >= line.time && word.start < line.end),
		),
	);
});

test("Umami public ID and script address use CMS settings; blank ID disables collection", () => {
	const ig = structuredClone(integrationsData);
	ig.umami.websiteId = " test-id ";
	ig.umami.scriptUrl = "https://stats.example.com/script.js";
	ig.umami.showSiteStats = true;
	let actual = config("src/config/analyticsConfig.ts", {
		"integrations.json": ig,
	}).analyticsConfig.umamiAnalytics;
	assert.equal(actual.websiteId, "test-id");
	assert.equal(actual.scriptUrl, "https://stats.example.com/script.js");
	assert.equal(actual.showSiteStats, true);
	ig.umami.websiteId = "";
	actual = config("src/config/analyticsConfig.ts", {
		"integrations.json": ig,
	}).analyticsConfig.umamiAnalytics;
	assert.equal(actual.websiteId, "");
});

test("inactive opening and branch fields are hidden in home_banner but still preserved in JSON", () => {
	const homeBannerFields = findCmsFile("site_appearance", "home_banner").fields;
	assert.equal(
		homeBannerFields.find((f) => f.name === "opening").widget,
		"hidden",
	);
	assert.ok(homeBannerData.opening);
	for (const name of ["hero", "home"]) {
		for (const field of homeBannerFields
			.find((f) => f.name === name)
			.fields.filter((f) => f.widget === "hidden")) {
			assert.ok(
				Object.hasOwn(homeBannerData[name], field.name),
				`${name}.${field.name}`,
			);
		}
	}
});

test("image crop lists bind the same nested values used by the frontend", () => {
	const homeVisualsField = findCmsFile("site_appearance", "home_banner").fields.find(
		(field) => field.name === "visuals",
	);
	for (const name of ["desktopWallpapers", "mobileWallpapers"]) {
		const cmsField = homeVisualsField.fields.find((field) => field.name === name);
		assert.equal(cmsField.widget, "list");
		assert.equal(cmsField.fields.length, 1);
		assert.equal(cmsField.fields[0].name, "crop");
		assert.equal(cmsField.fields[0].widget, "image-crop");
		for (const item of homeBannerData.visuals[name]) {
			assert.equal(typeof item.crop.src, "string");
			assert.ok(item.crop.src.startsWith("/"));
			assert.equal(typeof item.crop.positionX, "number");
			assert.equal(typeof item.crop.positionY, "number");
			assert.equal(typeof item.crop.zoom, "number");
		}
	}

	const timeGreetingField = findCmsFile(
		"site_appearance",
		"sidebar_widgets",
	).fields.find((field) => field.name === "timeGreeting");
	const imagesField = timeGreetingField.fields.find((f) => f.name === "images");
	assert.equal(imagesField.widget, "list");
	assert.equal(imagesField.fields[0].name, "crop");
	assert.equal(imagesField.fields[0].widget, "image-crop");
	for (const item of sidebarWidgetsData.timeGreeting.images) {
		assert.equal(typeof item.crop.src, "string");
		assert.ok(item.crop.src.startsWith("/"));
	}
});

test("visual CMS fields use understandable pickers and preserve every current value", () => {
	const profile = findCmsFile("pages_content", "profile");
	const changelog = findCmsFile("pages_content", "changelog");
	const tools = findCmsFile("pages_content", "tools");
	const sponsor = findCmsFile("pages_content", "sponsor");
	const profileData = readJson("src/data/profile.json");
	const changelogData = readJson("src/data/changelog.json");
	const toolsData = readJson("src/data/tools.json");
	const iconValues = new Set(ADMIN_ICON_OPTIONS.map((option) => option.value));
	const colorValues = new Set(
		ADMIN_COLOR_OPTIONS.map((option) => option.value),
	);

	const links = profile.fields.find((field) => field.name === "links");
	const projects = profile.fields.find((field) => field.name === "projects");
	const activity = profile.fields.find(
		(field) => field.name === "recentActivity",
	);
	const entries = changelog.fields.find((field) => field.name === "entries");
	const toolItems = tools.fields
		.find((field) => field.name === "sections")
		.fields.find((field) => field.name === "items");
	const sponsorMethods = sponsor.fields.find((field) => field.name === "methods");

	for (const field of [links, projects, entries, toolItems, sponsorMethods]) {
		assert.equal(
			field.fields.find((item) => item.name === "icon").widget,
			"icon-picker",
		);
	}
	for (const field of [entries, toolItems]) {
		assert.equal(
			field.fields.find((item) => item.name === "accent").widget,
			"color-palette",
		);
	}
	assert.equal(
		projects.fields.find((field) => field.name === "tone").widget,
		"select",
	);
	const activityType = activity.fields.find((field) => field.name === "kind");
	assert.equal(activityType.widget, "select");
	assert.deepEqual(activityType.options, ADMIN_ACTIVITY_TYPES);

	for (const icon of [
		siteAppearanceData.theme.navbarLogoIcon,
		...profileData.links.map((item) => item.icon),
		...profileData.projects.map((item) => item.icon),
		...changelogData.entries.map((item) => item.icon),
		...toolsData.sections.flatMap((section) =>
			section.items.map((item) => item.icon),
		),
		...sponsorData.methods.map((item) => item.icon),
	]) {
		assert.ok(iconValues.has(icon), `missing current icon option: ${icon}`);
	}
	for (const accent of [
		...changelogData.entries.map((item) => item.accent),
		...toolsData.sections.flatMap((section) =>
			section.items.map((item) => item.accent),
		),
	]) {
		assert.ok(
			colorValues.has(accent),
			`missing current color option: ${accent}`,
		);
	}
	for (const item of profileData.recentActivity) {
		assert.ok(
			ADMIN_ACTIVITY_TYPES.includes(item.kind),
			`missing activity type: ${item.kind}`,
		);
	}
});

test("all CMS file collections point to real files with 1:1 JSON key parity; about and guestbook metadata are consumed", () => {
	for (const collection of cms.collections) {
		for (const file of collection.files || []) {
			assert.ok(existsSync(new URL(file.file, root)), file.file);
			if (file.format === "json") {
				const json = readJson(file.file);
				const checkObject = (obj, fields, prefix = "") => {
					for (const key of Object.keys(obj)) {
						const field = fields.find((f) => f.name === key);
						assert.ok(
							field,
							`unmapped JSON key in ${file.file}: ${prefix}${key}`,
						);
						if (field.widget === "object" && field.fields) {
							checkObject(obj[key], field.fields, `${prefix}${key}.`);
						}
					}
				};
				checkObject(json, file.fields);
			}
		}
	}

	const about = findCmsFile("pages_content", "about");
	const schema = read("src/content.config.ts");
	const aboutPage = read("src/pages/about.astro");
	for (const field of about.fields.filter((f) => f.name !== "body")) {
		assert.ok(
			schema.includes(`${field.name}: z.string().optional()`),
			`${field.name} schema`,
		);
		assert.ok(
			aboutPage.includes(`aboutData.${field.name}`),
			`${field.name} rendering`,
		);
	}

	const guestbook = findCmsFile("pages_content", "guestbook");
	const guestbookPage = read("src/pages/guestbook.astro");
	for (const field of guestbook.fields.filter((f) => f.name !== "body")) {
		assert.ok(
			schema.includes(`${field.name}: z.string().optional()`),
			`guestbook ${field.name} schema`,
		);
		assert.ok(
			guestbookPage.includes(`guestbookPost.data.${field.name}`),
			`guestbook ${field.name} rendering`,
		);
	}
});

test("quick-finder routes and sidebar groups align with real CMS collections and files", () => {
	const collectionMap = new Map(cms.collections.map((c) => [c.name, c]));
	const sidebarNames = ADMIN_SIDEBAR_SECTIONS.flatMap((s) =>
		s.collections.map((c) => c.name),
	);
	assert.deepEqual(
		sidebarNames.sort(),
		cms.collections.map((c) => c.name).sort(),
	);

	for (const route of ADMIN_QUICK_ROUTES) {
		const col = collectionMap.get(route.collection);
		assert.ok(col, `quick route missing collection: ${route.collection}`);
		if (route.entry) {
			assert.ok(
				col.files?.some((f) => f.name === route.entry),
				`quick route missing entry ${route.collection}/${route.entry}`,
			);
		}
	}
	assert.ok(filterQuickRoutes("页脚").some((r) => r.entry === "site_core"));
	assert.ok(filterQuickRoutes("留言板").some((r) => r.entry === "guestbook"));
	assert.ok(filterQuickRoutes("歌单").some((r) => r.entry === "music_playlist"));
});

test("admin styles stay strictly scoped and never leak global html/body rules to the blog", () => {
	for (const path of [
		"src/pages/admin/index.astro",
		"src/pages/admin/typora.astro",
		"public/admin/studio.css",
	]) {
		const content = read(path);
		assert.doesNotMatch(content, /:global\s*\(\s*body\s*\)/);
		assert.doesNotMatch(content, /:global\s*\(\s*\*\s*\)/);
		assert.doesNotMatch(content, /(^|\n)\s*html\s*,\s*body\s*\{/);
	}
	assert.match(read("src/pages/admin/index.astro"), /href="\/admin\/studio\.css"/);
	assert.match(read("src/pages/admin/typora.astro"), /href="\/admin\/studio\.css"/);
});

test("bundled songs retain existing local cover and lyric file paths", () => {
	for (const track of musicPlaylistData.playlist || []) {
		for (const path of [track.cover, track.lrc]) {
			if (
				path?.startsWith("/") &&
				!path.startsWith("//") &&
				!path.startsWith("/media/")
			) {
				assert.ok(
					existsSync(new URL(`public${path}`, root)),
					`${track.name} ${path}`,
				);
			}
		}
	}
});

test("optional custom CMS widgets do not block saving empty values and audited bindings stay wired", () => {
	assert.match(
		read("src/scripts/admin-image-crop.js"),
		/readFieldOption\(this\.props\.field,\s*"required",\s*true\)\s*!==\s*false/,
	);
	assert.match(
		read("src/scripts/admin-choice-widgets.js"),
		/this\.props\.field\?\.get\?\.\('required'\)\s*!==\s*false/,
	);
	assert.match(
		read("src/components/features/HomeHeroContent.astro"),
		/--banner-subtitle-size/,
	);
	assert.match(
		read("src/styles/immersive-home.css"),
		/var\(--banner-subtitle-size/,
	);
	const wallpaperFields = findCmsFile("site_appearance", "home_banner").fields.find(
		(f) => f.name === "wallpaper",
	).fields;
	assert.equal(
		wallpaperFields.find((f) => f.name === "bannerPosition")?.widget,
		"hidden",
	);
	assert.match(read("src/pages/sponsor.astro"), /sponsor\.message/);
	assert.doesNotMatch(
		read("src/components/pages/AdvancedSearch.svelte"),
		/RAIN'S ARCHIVE/i,
	);
	assert.match(read("src/pages/search.astro"), /siteTitle=\{siteConfig\.title\}/);
});

test("poetry uses one visible selection on desktop and mobile, preserving line breaks", () => {
	const sw = structuredClone(sidebarWidgetsData);
	const load = () =>
		config("src/config/sidebarConfig.ts", { "sidebar-widgets.json": sw });
	sw.dailyQuotes.items = [
		{ text: "旧句", hidden: true },
		{ text: "上句\n下句" },
		{ text: "  " },
	];
	const { dailyPoems, sidebarLayoutConfig } = load();
	assert.equal(dailyPoems.length, 1);
	assert.equal(dailyPoems[0].text, "上句\n下句");
	assert.equal(dailyPoems[0].author, "");
	const enabled = (layout, group) =>
		layout[group].find((item) => item.type === "quoteOfTheDay").enable;

	sw.layout.widgets.quoteOfTheDay = false;
	const switchedOff = load().sidebarLayoutConfig;
	sw.layout.widgets.quoteOfTheDay = true;
	sw.dailyQuotes.items[1].hidden = true;
	const empty = load().sidebarLayoutConfig;
	for (const group of ["leftComponents", "mobileBottomComponents"]) {
		assert.equal(enabled(sidebarLayoutConfig, group), true);
		assert.equal(enabled(switchedOff, group), false);
		assert.equal(enabled(empty, group), false);
	}
});

test("CMS controls permitted effects, snow scope and safe limits, including old data", () => {
	const sa = structuredClone(siteAppearanceData);
	const load = () =>
		config("src/config/effectsConfig.ts", {
			"site-appearance.json": sa,
		}).fallingConfig;
	sa.effects = { sakuraEnable: true, sakuraSwitchable: true };
	assert.equal(load().defaultMode, "sakura");
	assert.deepEqual([...load().modes], ["off", "sakura"]);
	Object.assign(sa.effects, {
		sakuraEnable: false,
		snowEnable: true,
		fallingDefault: "drift",
		snowDensity: 1000,
		snowSpeed: -3,
		snowScope: "site",
	});
	const settings = load();
	assert.deepEqual([...settings.modes], ["off", "snow", "drift"]);
	assert.equal(settings.defaultMode, "drift");
	assert.equal(settings.snowScope, "site");
	assert.equal(settings.density, 2);
	assert.equal(settings.speed, 0.4);
	sa.effects.snowEnable = false;
	assert.equal(load().defaultMode, "off");
	assert.equal(load().switchable, false);
	const fields = findCmsFile("site_appearance", "site_core").fields.find(
		(item) => item.name === "effects",
	).fields;
	for (const key of Object.keys(sa.effects)) {
		assert.ok(fields.some((item) => item.name === key), key);
	}
});
