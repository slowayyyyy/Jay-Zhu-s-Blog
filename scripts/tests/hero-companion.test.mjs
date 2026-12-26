import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import * as math from "../../src/lib/companion-position.mjs";
import {
	dragPosition,
	fromPercent,
	limitPosition,
	toPercent,
} from "../../src/lib/companion-position.mjs";

const room = { x: 326, y: 780 };
const start = { x: 62, y: 810 };
const origin = { x: 32, y: 780 };
const drag = { start, origin, moved: false };

test("release is authoritative even without intervening pointermove", () => {
	for (const pos of [
		{ x: 180, y: 645 },
		{ x: 210, y: 765 },
		{ x: 130, y: 749 },
		{ x: 20, y: 19 },
	]) {
		const sample = { x: pos.x + 30, y: pos.y + 30 };
		assert.deepEqual(dragPosition(drag, sample, room), pos);
		assert.deepEqual(dragPosition({ ...drag, moved: true }, sample, room), pos);
	}
});

test("clamp only at the four outer edges, with no dock or subtitle exclusion", () => {
	assert.deepEqual(limitPosition({ x: -5, y: -20 }, room), { x: 0, y: 0 });
	assert.deepEqual(limitPosition({ x: 440, y: 900 }, room), room);
	assert.deepEqual(limitPosition({ x: 112, y: 764 }, room), { x: 112, y: 764 });
});

test("movement tolerance preserves taps, but never swallows a return trip", () => {
	assert.equal(dragPosition(drag, { x: 63, y: 812 }, room), null);
	assert.deepEqual(dragPosition({ ...drag, moved: true }, start, room), origin);
});

test("saved position survives resize, including transient zero-sized stages", () => {
	const point = { x: 163, y: 650 };
	const saved = toPercent(point, room, { x: 10, y: 100 });
	const restored = fromPercent(saved, room);
	assert.ok(Math.hypot(restored.x - point.x, restored.y - point.y) < 1e-9);
	const scaled = fromPercent(saved, { x: 1000, y: 600 });
	assert.ok(Math.hypot(scaled.x - 500, scaled.y - 500) < 1e-9);
	assert.deepEqual(toPercent({ x: 0, y: 0 }, { x: 0, y: 0 }, saved), saved);
});

// Exercise the shipped event handlers. In particular, pointerup can be delivered
// on window with no final move, and cancel events can contain (0, 0).
const code = ts.transpileModule(
	readFileSync(
		new URL("../../src/scripts/hero-companion.ts", import.meta.url),
		"utf8",
	),
	{
		compilerOptions: {
			module: ts.ModuleKind.CommonJS,
			target: ts.ScriptTarget.ES2022,
		},
	},
).outputText;
function mount({ eggs, reduced = false, hour = 14 } = {}) {
	const win = new EventTarget();
	let now = 0;
	const timers = new Map();
	win.setTimeout = (fn, ms) => {
		timers.set(fn, now + ms);
		return fn;
	};
	const step = (ms) => {
		const end = now + ms;
		while (timers.size) {
			const [fn, at] = [...timers].sort((a, b) => a[1] - b[1])[0];
			if (at > end) break;
			now = at;
			timers.delete(fn);
			fn();
		}
		now = end;
	};
	const button = new EventTarget();
	button.hasPointerCapture = () => false;
	button.setPointerCapture = () => {
		throw new Error("capture unavailable");
	};
	const image = { style: {} };
	const bubble = {
		textContent: "",
		style: { setProperty() {} },
		offsetWidth: 220,
		offsetHeight: 65,
		toggleAttribute() {},
	};
	const storage = new Map();
	let Actor;
	const Observer = class {
		observe() {}
		disconnect() {}
	};
	const context = {
		require: () => math,
		exports: {},
		AbortController,
		clearTimeout: (fn) => timers.delete(fn),
		performance: { now: () => now },
		Date: class {
			getHours() {
				return hour;
			}
		},
		HTMLElement: class extends EventTarget {},
		customElements: {
			get: () => null,
			define: (_, cls) => {
				Actor = cls;
			},
		},
		window: win,
		document: new EventTarget(),
		localStorage: {
			getItem: (key) => storage.get(key),
			setItem: (key, value) => storage.set(key, value),
			removeItem: (key) => storage.delete(key),
		},
		matchMedia: () => Object.assign(new EventTarget(), { matches: reduced }),
		ResizeObserver: Observer,
		IntersectionObserver: Observer,
	};
	vm.runInNewContext(code, context);
	const actor = Object.assign(new Actor(), {
		style: {},
		dataset: {
			x: "10",
			y: "100",
			interactive: "true",
			sleep: "45",
			eggs: JSON.stringify(eggs),
			hat: "一\n\n二",
			spell: "三\n四",
			wake: "醒了",
		},
		offsetWidth: 64,
		offsetHeight: 64,
		parentElement: {
			clientWidth: 390,
			clientHeight: 844,
			querySelector: () => ({
				getBoundingClientRect: () => ({
					top: 400,
					bottom: 480,
					left: 60,
					right: 330,
					width: 270,
					height: 80,
				}),
			}),
		},
		querySelector: (sel) =>
			sel === "button" ? button : sel === "img" ? image : bubble,
	});
	button.getBoundingClientRect = () => {
		const [, x, y] = actor.style.transform.match(
			/translate3d\(([\d.]+)px,([\d.]+)px/,
		);
		return { top: +y, left: +x, bottom: +y + 64, right: +x + 64, height: 64 };
	};
	actor.connectedCallback();
	const send = (name, x = 0, y = 0, id = 1) => {
		const target = ["pointerdown", "lostpointercapture", "dblclick"].includes(
			name,
		)
			? button
			: win;
		const event = Object.assign(new Event(name), {
			pointerId: id,
			button: 0,
			buttons: name === "pointermove" ? 1 : 0,
			isPrimary: true,
			pageX: x,
			pageY: y,
			clientX: x,
			clientY: y,
		});
		Object.defineProperty(event, "timeStamp", { value: now });
		target.dispatchEvent(event);
	};
	const tap = (y = 825) => {
		send("pointerdown", 63, y);
		send("pointerup", 63, y);
	};
	return {
		actor,
		send,
		tap,
		step,
		bubble,
		saved: () => JSON.parse([...storage.values()][0]),
	};
}

const eggs = {
	brim: "帽檐",
	rain: "下雨了",
	book: "书签一\n书签二",
	wind: "风",
	quote: "念给我听",
	night: "晚安",
};

test("each repeated gesture has its own lines, with a third-tap surprise and normal double-click reset", () => {
	for (const [y, lines] of [
		[790, ["一", "二", "帽檐"]],
		[825, ["三", "四", "下雨了"]],
	]) {
		const { tap, step, bubble, actor } = mount({ eggs });
		for (const line of lines) {
			tap(y);
			step(1400);
			assert.equal(bubble.textContent, line);
		}
		step(3400);
		assert.equal(bubble.textContent, "");
		tap(y);
		step(120);
		tap(y);
		assert.equal(actor.dataset.pose, "smile");
	}
});

test("reading on hold does not cast on release, and a drag can interrupt it at any time", () => {
	const { send, step, actor, bubble, saved } = mount({ eggs });
	for (const message of ["书签一", "书签二"]) {
		send("pointerdown", 63, 825);
		step(699);
		assert.notEqual(actor.dataset.pose, "book");
		step(301);
		assert.equal(bubble.textContent, message);
		send("pointerup", 63, 825);
		assert.equal(actor.dataset.pose, "book");
		step(3100);
		assert.equal(actor.dataset.pose, "rest");
		assert.equal(bubble.textContent, message);
	}
	send("pointerdown", 63, 825);
	step(1050);
	send("pointermove", 200, 50);
	send("pointerup", 200, 50);
	assert.equal(actor.dataset.pose, "wind");
	assert.equal(fromPercent(saved(), room).y, 5);
	step(610);
	assert.equal(bubble.textContent, "风");
	assert.ok(Number.parseFloat(bubble.style.top) > 0);
});

test("dropping on a caption preserves the exact endpoint and cancels the hold", () => {
	const { send, step, actor, bubble, saved } = mount({ eggs });
	send("pointerdown", 63, 825);
	send("pointermove", 200, 435);
	step(950);
	assert.equal(actor.dataset.pose, "lift");
	send("pointerup", 200, 435);
	step(400);
	assert.equal(bubble.textContent, "念给我听");
	assert.equal(fromPercent(saved(), room).y, 390);
});

test("empty settings, expired series, reduced motion and late-night wake-ups", () => {
	for (const hour of [0, 4, 5, 22, 23]) {
		const { tap, step, actor, bubble } = mount({
			eggs: { ...eggs, rain: "  " },
			reduced: true,
			hour,
		});
		actor.dataset.pose = "sleep";
		tap();
		assert.equal(bubble.textContent, hour >= 23 || hour < 5 ? "晚安" : "醒了");
		for (let i = 0; i < 3; i++) {
			step(500);
			tap();
			assert.equal(actor.dataset.pose, "spell");
		}
		step(500);
		tap(790);
		step(500);
		tap(790);
		step(8300);
		tap(790);
		assert.equal(actor.dataset.pose, "hat");
		actor.disconnectedCallback();
		step(5000);
		assert.equal(bubble.textContent, "");
	}
});

test("a capture failure followed by a quick release stores the actual endpoint, even on double-click", () => {
	const { actor, send, saved } = mount();
	send("pointerdown", 63, 810);
	send("pointerup", 211, 675);
	send("dblclick");
	assert.equal(actor.dataset.pose, "land");
	const point = fromPercent(saved(), room);
	assert.ok(Math.abs(point.x - 180.6) < 1e-8);
	assert.equal(point.y, 645);
	actor.disconnectedCallback();
	actor.connectedCallback();
	assert.match(actor.style.transform, /645px/);
});

test("lost capture keeps tracking the real release and ignores unrelated pointers", () => {
	const { send, saved } = mount();
	send("pointerdown", 63, 810);
	send("pointermove", 145, 720);
	send("lostpointercapture");
	assert.equal(fromPercent(saved(), room).y, 690);
	send("pointerup", 120, 50, 2);
	send("pointerup", 211, 675);
	assert.equal(fromPercent(saved(), room).y, 645);
});

test("cancel, window blur and navigation persist the last valid sample", () => {
	for (const reason of ["pointercancel", "blur", "pagehide", "detach"]) {
		const { send, saved, actor } = mount();
		send("pointerdown", 63, 810);
		send("pointermove", 145, 720);
		if (reason === "detach") actor.disconnectedCallback();
		else send(reason);
		assert.equal(fromPercent(saved(), room).y, 690);
	}
});

test("both homepage wallpaper modes keep the companion visible and its atlas uncropped", () => {
	const source = (file) =>
		readFileSync(new URL(`../../src/${file}`, import.meta.url), "utf8");
	const companion = source("components/features/HeroCompanion.astro");
	const rules = companion
		.split("hero-companion {")
		.filter((_, index, all) =>
			all[index + 1]?.split("}")[0].includes("height: var("),
		);
	assert.equal(rules.length, 2, "desktop and mobile placement rules");
	for (const rule of rules) {
		const selector = rule.split("}").at(-1);
		assert.match(selector, /data-wallpaper-mode="banner"/);
		assert.match(selector, /data-wallpaper-mode="fullscreen"/);
		assert.doesNotMatch(selector, /\.enable-banner/);
	}
	for (const file of ["layouts/Layout.astro", "styles/layout-styles.css"]) {
		const styles = source(file);
		assert.doesNotMatch(styles, /\.wallpaper-fullscreen\s+img\b/);
		assert.match(
			styles,
			/\.wallpaper-fullscreen [^{}]*#banner-images-container[^{}]* img/,
		);
	}
});
