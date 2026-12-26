import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function run(file, context, dev = false) {
	const source = readFileSync(
		new URL(`../../src/${file}.ts`, import.meta.url),
		"utf8",
	)
		.replaceAll("import.meta.env.DEV", String(dev))
		.replaceAll("import.meta.hot", "false");
	const { outputText } = ts.transpileModule(source, {
		compilerOptions: {
			module: ts.ModuleKind.CommonJS,
			target: ts.ScriptTarget.ES2022,
		},
	});
	const exports = {};
	vm.runInNewContext(outputText, { exports, ...context });
	return exports;
}

function preferences(legacy, preview = "") {
	const settings = {
		modes: ["off", "sakura", "snow", "drift"],
		defaultMode: "snow",
		switchable: true,
	};
	const data = new Map([["sakuraEnabled", legacy]]);
	const window = Object.assign(new EventTarget(), {
		location: { search: preview },
	});
	const api = run(
		"utils/falling-preference",
		{
			require: () => ({ fallingConfig: settings }),
			window,
			Event,
			URLSearchParams,
			localStorage: {
				getItem: (key) => data.get(key) ?? null,
				setItem: (key, value) => data.set(key, value),
				removeItem: (key) => data.delete(key),
			},
		},
		Boolean(preview),
	);
	return { ...api, settings, data, window };
}

test("a previous opt-out survives; disallowed choices cannot restore effects", () => {
	const pref = preferences("false");
	assert.equal(pref.getFallingMode(), "off");
	pref.data.set("fallingEffect", "sakura");
	pref.settings.modes = ["off", "snow", "drift"];
	assert.equal(pref.getFallingMode(), "snow");
	pref.setFallingMode("drift");
	assert.equal(pref.getFallingMode(), "drift");
	pref.settings.switchable = false;
	assert.equal(pref.getFallingMode(), "snow");
	pref.settings.switchable = true;
	pref.setFallingMode();
	assert.equal(pref.data.size, 0);
});

test("old on switches use the new default but a chosen style takes precedence", () => {
	const pref = preferences("true");
	pref.settings.defaultMode = "drift";
	assert.equal(pref.getFallingMode(), "drift");
	pref.data.set("fallingEffect", "sakura");
	assert.equal(pref.getFallingMode(), "sakura");
	pref.setFallingMode();
	assert.equal(pref.getFallingMode(), "drift");
});

test("local comparison links follow in-page navigation without persisting", () => {
	const pref = preferences("false", "?previewSnow=drift");
	assert.equal(pref.getFallingMode(), "drift");
	pref.window.location.search = "";
	assert.equal(pref.getFallingMode(), "drift");
	assert.equal(pref.data.has("fallingEffect"), false);
	assert.equal(pref.data.get("sakuraEnabled"), "false");
});

test("density scales with viewport area and is capped on phones and ultrawides", () => {
	const { snowCount } = run("utils/snowfall", {});
	assert.equal(snowCount(0, 0, 1), 0);
	assert.ok(snowCount(390, 844, 1) < snowCount(1280, 800, 1));
	assert.ok(snowCount(1280, 800, 1) < snowCount(1280, 800, 1.5));
	assert.ok(snowCount(740, 1200, 2) <= 84);
	assert.ok(snowCount(7680, 4320, 2) <= 320);
});

test("only one renderer runs through mode changes, navigation, portals and reduced motion", () => {
	const window = new EventTarget();
	const reduced = new EventTarget();
	let home = true;
	let room = false;
	let wallpaper = "fullscreen";
	let selected = "snow";
	const hero = {};
	const document = Object.assign(new EventTarget(), {
		body: {},
		querySelector: (selector) => {
			if (selector.includes("music-page")) return room;
			return home && selector.includes(`[data-wallpaper-mode="${wallpaper}"]`)
				? hero
				: null;
		},
	});
	const seen = [];
	window.addEventListener("sakuraToggle", (e) =>
		seen.push(e.detail.enabled ? "petals" : "stop"),
	);
	const deps = {
		fallingConfig: { snowScope: "hero" },
		getFallingMode: () => selected,
		startSnow: (target, mode) => {
			assert.equal(target, hero);
			seen.push(mode);
			return () => seen.push("stop");
		},
	};
	run("scripts/falling-effects", {
		AbortController,
		CustomEvent,
		document,
		window,
		matchMedia: () => reduced,
		require: () => deps,
	});
	const visit = () => document.dispatchEvent(new Event("swup:page:view"));
	assert.deepEqual(seen, ["snow"]);
	const switchMode = (mode) => {
		wallpaper = mode;
		window.dispatchEvent(new Event("wallpaperModeChange"));
	};
	switchMode("overlay");
	switchMode("none");
	assert.deepEqual(seen, ["snow", "stop"]);
	seen.length = 0;
	switchMode("banner");
	switchMode("fullscreen");
	visit();
	home = false;
	visit();
	home = true;
	visit();
	window.dispatchEvent(new Event("friends-portal-open"));
	window.dispatchEvent(new Event("friends-portal-close"));
	assert.deepEqual(seen, ["snow", "stop", "snow", "stop", "snow"]);
	selected = "sakura";
	window.dispatchEvent(new Event("falling-effect-change"));
	room = true;
	visit();
	room = false;
	reduced.matches = true;
	visit();
	assert.deepEqual(seen.slice(5), ["stop", "petals", "stop"]);
	reduced.matches = false;
	reduced.dispatchEvent(new Event("change"));
	document.hidden = true;
	document.dispatchEvent(new Event("visibilitychange"));
	assert.deepEqual(seen.slice(8), ["petals", "stop"]);
});
