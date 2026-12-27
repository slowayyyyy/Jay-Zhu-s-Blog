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
const compile = (file) =>
	ts.transpileModule(
		readFileSync(
			new URL(`../../src/scripts/${file}.ts`, import.meta.url),
			"utf8",
		),
		{
			compilerOptions: {
				module: ts.ModuleKind.CommonJS,
				target: ts.ScriptTarget.ES2022,
			},
		},
	).outputText;
const animationCode = compile("companion-motion");
const code = compile("hero-companion");
const erisMotion = {};
vm.runInNewContext(compile("eris-motion"), { exports: erisMotion });
const sylphyMotion = {};
vm.runInNewContext(compile("sylphy-motion"), { exports: sylphyMotion });
function mount({
	eggs,
	speech = true,
	reduced = false,
	hour = 14,
	name = "roxy",
	dragAfter = 0,
	partner,
	friends = partner ? [partner] : [],
	writer,
	visible = false,
	reels = [],
	storage = new Map(),
	mobile = false,
} = {}) {
	const win = new EventTarget();
	let now = 0;
	const timers = new Map();
	win.setTimeout = (fn, ms) => {
		// A fractional idle deadline can leave a sub-millisecond remainder.
		// Even that timer must advance the simulated clock.
		timers.set(fn, now + Math.max(1, Math.ceil(ms)));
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
	const flights = [];
	const butterfly = {
		animate(keys, ms) {
			const clip = {
				keys,
				ms,
				cancelled: false,
				cancel() {
					this.cancelled = true;
				},
			};
			flights.push(clip);
			return clip;
		},
	};
	const story = Object.assign(new EventTarget(), {
		dataset: { src: "/uploads/apprentice-keepsakes.webp" },
		style: {},
		hasAttribute: () => !!story.src,
		naturalWidth: 1024,
	});
	const bubble = {
		textContent: "",
		style: { setProperty() {} },
		offsetWidth: 220,
		offsetHeight: 65,
		toggleAttribute() {},
	};
	const vars = new Map();
	let Actor;
	const Observer = class {
		observe() {}
		disconnect() {}
	};
	const motion = {};
	const context = {
		require: (name) =>
			({
				"./eris-motion": erisMotion,
				"./sylphy-motion": sylphyMotion,
				"./companion-motion": motion,
			})[name] ?? math,
		exports: {},
		AbortController,
		CustomEvent,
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
		matchMedia: (q) =>
			Object.assign(new EventTarget(), {
				matches: q.includes("width") ? mobile : reduced,
			}),
		ResizeObserver: Observer,
		IntersectionObserver: class extends Observer {
			constructor(callback) {
				super();
				if (visible) callback([{ isIntersecting: true }]);
			}
		},
	};
	vm.runInNewContext(animationCode, { ...context, exports: motion });
	vm.runInNewContext(code, context);
	const actor = Object.assign(new Actor(), {
		style: {},
		dataset: {
			actor: name,
			beside: partner ? partner.dataset.actor : undefined,
			dragAfter: String(dragAfter),
			x: "10",
			y: "100",
			interactive: "true",
			sleep: "45",
			actions: Object.entries(eggs ?? {})
				.filter(
					([key, value]) =>
						key !== "enabled" &&
						(value === true || (typeof value === "string" && value.trim())),
				)
				.map(([key]) => key)
				.join(" "),
			eggs: speech ? JSON.stringify(eggs) : undefined,
			hat: speech ? "一\n\n二" : undefined,
			spell: speech ? "三\n四" : undefined,
			wake: speech ? "醒了" : undefined,
		},
		offsetWidth: 64,
		offsetHeight: 64,
		parentElement: {
			clientWidth: 390,
			clientHeight: 844,
			getBoundingClientRect: () => ({
				left: 0,
				top: 0,
				width: 390,
				height: 844,
			}),
			querySelectorAll: () => [...friends, actor],
			style: {
				setProperty: vars.set.bind(vars),
				removeProperty: vars.delete.bind(vars),
			},
			querySelector: (sel) =>
				sel.startsWith("hero-companion")
					? partner
					: sel === ".home-hero-quote-playing .typewriter"
						? writer
						: {
								getBoundingClientRect: () => ({
									top: 400,
									bottom: 480,
									left: 60,
									right: 330,
									width: 270,
									height: 80,
								}),
							},
		},
		querySelectorAll: (selector) =>
			selector === "img[data-reel]" ? reels : [],
		querySelector: (sel) =>
			sel === "button"
				? button
				: sel === "img"
					? image
					: sel === ".leaf-butterfly"
						? butterfly
						: sel === "img.story" && !["eris", "sylphy"].includes(name)
							? story
							: sel === ".speech" && !speech
								? null
								: bubble,
	});
	button.getBoundingClientRect = () => {
		const [, x, y] = actor.style.transform.match(
			/translate3d\(([\d.]+)px,([\d.]+)px/,
		);
		return {
			top: +y,
			left: +x,
			bottom: +y + 64,
			right: +x + 64,
			height: 64,
			width: 64,
		};
	};
	actor.getBoundingClientRect = button.getBoundingClientRect;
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
		image,
		flights,
		story,
		vars,
		key: (key) =>
			button.dispatchEvent(Object.assign(new Event("keydown"), { key })),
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

const storyEggs = {
	...eggs,
	craft: "开始",
	reveal: "完成",
	farewell: "收好",
	reply: "回答",
};

test("only time after movement counts, poses stay registered and the real drop wins", () => {
	for (const name of ["roxy", "rudy"]) {
		const { send, step, actor, story, bubble, saved } = mount({
			name,
			eggs: storyEggs,
			dragAfter: 3,
		});
		send("pointerdown", 63, 810);
		send("pointermove", 64, 811);
		step(3600);
		assert.equal(actor.dataset.pose, "book");
		assert.equal(story.src, undefined);
		send("pointermove", 190, 635);
		const first = actor.style.transform;
		step(2999);
		assert.equal(actor.dataset.pose, "lift");
		assert.equal(story.src, story.dataset.src);
		step(1);
		assert.equal(actor.dataset.pose, "craft");
		assert.equal(bubble.textContent, "开始");
		assert.equal(actor.style.transform, first);
		assert.equal(
			story.style.transform,
			name === "rudy" ? "translate3d(0%,0%,0)" : "translate3d(0%,-50%,0)",
		);
		step(3220);
		assert.equal(actor.dataset.frame, "22");
		assert.equal(bubble.textContent, "完成");
		assert.equal(
			story.style.transform,
			name === "rudy" ? "translate3d(-50%,-25%,0)" : "translate3d(-50%,-75%,0)",
		);
		send("pointermove", 363, 40);
		assert.equal(bubble.style.left, "-164px");
		assert.ok(Number.parseFloat(bubble.style.top) > 0);
		step(12000);
		assert.equal(
			actor.dataset.frame,
			"22",
			"hold the last picture without retriggering",
		);
		send("pointerup", 212, 698);
		assert.equal(actor.dataset.pose, "farewell");
		assert.equal(bubble.textContent, "收好");
		assert.equal(fromPercent(saved(), room).y, 668);
		const drop = actor.style.transform;
		step(3500);
		assert.equal(actor.style.transform, drop);
		assert.equal(actor.dataset.story, undefined);
		assert.equal(actor.dataset.pose, "rest");
	}
});

test("dropping just after the threshold preserves the reveal and loads late art in place", () => {
	const { send, step, actor, story, saved } = mount({
		eggs: storyEggs,
		dragAfter: 1,
	});
	story.naturalWidth = 0;
	send("pointerdown", 63, 810);
	send("pointermove", 110, 610);
	step(1100);
	send("pointerup", 210, 476);
	assert.equal(fromPercent(saved(), room).y, 446);
	assert.equal(actor.dataset.pose, "craft");
	assert.equal(actor.dataset.story, undefined);
	step(1200);
	story.naturalWidth = 1024;
	story.dispatchEvent(new Event("load"));
	assert.equal(actor.dataset.story, "true");
	step(2020);
	assert.equal(actor.dataset.frame, "22");
	step(2100);
	assert.equal(actor.dataset.pose, "farewell");
});

test("a short drag, cancellation, re-grab or detach never leaves a delayed story", () => {
	for (const reason of [
		"pointerup",
		"pointercancel",
		"blur",
		"pagehide",
		"detach",
		"regrab",
	]) {
		const { actor, send, step, bubble } = mount({
			eggs: storyEggs,
			dragAfter: 3,
		});
		send("pointerdown", 63, 810);
		send("pointermove", 145, 720);
		step(reason === "pointerup" ? 2999 : 3400);
		if (reason === "detach") actor.disconnectedCallback();
		else if (reason === "regrab") {
			send("pointerup", 145, 720);
			send("pointerdown", 145, 720);
			send("pointerup", 170, 660);
		} else send(reason, 145, 720);
		step(4100);
		assert.equal(bubble.textContent, "");
		if (reason !== "detach") assert.equal(actor.dataset.pose, "rest");
		assert.equal(actor.dataset.dragging, undefined);
	}
});

test("the two sit together, exchange a line only when near, and reset independently", () => {
	const storage = new Map();
	const teacher = mount({
		eggs: storyEggs,
		dragAfter: 3,
		storage,
		mobile: true,
	});
	const student = mount({
		eggs: storyEggs,
		dragAfter: 3,
		name: "rudy",
		partner: teacher.actor,
		storage,
		mobile: true,
	});
	assert.equal(
		student.actor.getBoundingClientRect().left,
		teacher.actor.getBoundingClientRect().right,
	);
	student.send("pointerdown", 127, 810);
	student.send("pointermove", 142, 803);
	student.step(3010);
	student.send("pointerup", 142, 803);
	student.step(5500);
	assert.equal(teacher.bubble.textContent, "回答");
	assert.equal(student.actor.dataset.pose, "share");
	assert.ok(teacher.vars.has("--roxy-clearance"));
	student.key("h");
	student.step(400);
	assert.equal(teacher.bubble.textContent, "");
	assert.equal(student.bubble.textContent, "一");
	teacher.step(5500);
	assert.equal(teacher.vars.size, 0);
	teacher.send("pointerdown", 63, 810);
	teacher.send("pointerup", 170, 314);
	assert.equal(storage.size, 2);
	student.key("g");
	student.step(5500);
	assert.equal(student.actor.dataset.pose, "farewell");
	student.key("Home");
	assert.equal(storage.size, 1);
	assert.ok(storage.has("home.companion.xy.10.100"));
	assert.equal(teacher.actor.getBoundingClientRect().top, 284);
});

test("motion preferences retain the result; zero seconds turns off stories only", () => {
	const actor = mount({ eggs: storyEggs, dragAfter: 3, reduced: true });
	actor.key("g");
	assert.equal(actor.actor.dataset.frame, "22");
	assert.equal(actor.bubble.textContent, "完成");
	actor.key("Escape");
	actor.step(5000);
	assert.equal(actor.actor.dataset.pose, "rest");
	const disabled = mount({ eggs: storyEggs });
	disabled.key("g");
	disabled.send("pointerdown", 63, 810);
	disabled.send("pointermove", 235, 606);
	disabled.step(20000);
	assert.equal(disabled.actor.dataset.pose, "lift");
	assert.equal(disabled.story.src, undefined);
});

const travelEggs = {
	...storyEggs,
	foresight: "下句是「{下句}」",
	staff: "蓝宝石",
	greet: "师父好",
	brim: "躲开了",
	rain: "没控制住",
	book: "地图倒了",
};
const traveler = (opts = {}) =>
	mount({ name: "rudy", eggs: travelEggs, ...opts });

test("silent companions retain gestures and gift exchanges without moving captions or reading ahead", () => {
	const writer = new EventTarget();
	let peeks = 0;
	writer.addEventListener("hero:peek", () => peeks++);
	const options = { speech: false, mobile: true, dragAfter: 3 };
	const teacher = mount({ ...options, eggs: storyEggs });
	const student = traveler({ ...options, writer, partner: teacher.actor });
	for (const actor of [student, teacher]) {
		actor.key("h");
		actor.step(390);
		assert.equal(actor.actor.dataset.pose, "hat");
		actor.key("b");
		actor.step(2000);
		assert.equal(actor.actor.dataset.pose, "book");
		assert.equal(actor.vars.size, 0);
		actor.key("Escape");
	}
	assert.equal(peeks, 0);
	student.send("pointerdown", 127, 810);
	student.send("pointermove", 141, 805);
	student.step(3000);
	assert.equal(student.actor.dataset.pose, "craft");
	student.step(3200);
	assert.equal(student.actor.dataset.frame, "22");
	student.send("pointerup", 141, 805);
	student.step(2300);
	assert.equal(student.actor.dataset.pose, "share");
	assert.equal(teacher.actor.dataset.pose, "reply");
	for (const actor of [student, teacher]) {
		assert.equal(actor.bubble.textContent, "");
		assert.equal(actor.vars.size, 0);
		actor.actor.disconnectedCallback();
	}
});

test("the forehead, sapphire and coat have separate hit areas and sequences", () => {
	const writer = new EventTarget();
	let preview = "短句$&";
	writer.addEventListener("hero:peek", ({ detail }) => {
		detail.preview = preview;
	});
	const { send, actor, image, bubble, step, tap, key, story } = traveler({
		writer,
	});
	tap(797);
	step(370);
	assert.equal(actor.dataset.frame, "5");
	assert.equal(bubble.textContent, "下句是「短句$&」");
	step(500);
	tap(797);
	step(500);
	assert.equal(bubble.textContent, "一");
	tap(797);
	step(900);
	assert.equal(actor.dataset.frame, "6");
	step(665);
	assert.equal(bubble.textContent, "躲开了");
	send("pointerdown", 81, 791);
	send("pointerup", 81, 791);
	step(410);
	assert.equal(actor.dataset.frame, "29");
	assert.equal(image.style.transform, "translate3d(-25%,-50%,0)");
	assert.equal(bubble.textContent, "蓝宝石");
	preview = "又一句";
	key("h");
	step(370);
	assert.equal(bubble.textContent, "下句是「又一句」");
	for (let i = 0; i < 3; i++) {
		tap();
		assert.equal(actor.dataset.frame, "24");
		step(1150);
		assert.equal(actor.dataset.frame, i === 2 ? "27" : "25");
	}
	assert.equal(bubble.textContent, "没控制住");
	assert.equal(story.src, undefined);
	assert.equal(actor.dataset.story, undefined);
	actor.disconnectedCallback();
});

test("Rudy unfolds a map, balances on his staff and takes out a spyglass on high ground", () => {
	const { send, step, actor, bubble, image, saved } = traveler();
	send("pointerdown", 63, 825);
	step(700);
	assert.equal(actor.dataset.frame, "12");
	step(1300);
	assert.equal(actor.dataset.frame, "33");
	step(600);
	assert.equal(actor.dataset.frame, "34");
	assert.equal(bubble.textContent, "地图倒了");
	send("pointermove", 180, 95);
	assert.equal(actor.dataset.frame, "8");
	step(490);
	assert.equal(actor.dataset.frame, "9");
	step(660);
	assert.equal(actor.dataset.frame, "10");
	send("pointerup", 200, 50);
	step(910);
	assert.equal(actor.dataset.frame, "44");
	assert.equal(image.style.transform, "translate3d(0%,-90%,0)");
	assert.equal(fromPercent(saved(), room).y, 5);
	assert.equal(bubble.textContent, "风");
	actor.disconnectedCallback();
});

test("Rudy returns to his teacher, sketches her whale and offers his own figurine in person", () => {
	const teacher = mount({ eggs: storyEggs, dragAfter: 3 });
	const { send, step, actor, key, bubble } = traveler({
		partner: teacher.actor,
		dragAfter: 3,
	});
	send("pointerdown", 127, 810);
	send("pointerup", 141, 805);
	step(800);
	assert.equal(actor.dataset.frame, "31");
	assert.equal(bubble.textContent, "师父好");
	assert.equal(actor.receive(), true);
	assert.equal(actor.dataset.frame, "45");
	key("g");
	step(5400);
	assert.equal(actor.dataset.frame, "23");
	assert.equal(teacher.bubble.textContent, "回答");
	step(500);
	assert.equal(actor.dataset.frame, "46");
	assert.equal(actor.dataset.story, undefined);
	key("ArrowRight");
	key("ArrowRight");
	key("ArrowRight");
	key("g");
	step(6300);
	assert.equal(actor.dataset.frame, "47");
	assert.equal(bubble.textContent, "收好");
	actor.disconnectedCallback();
	teacher.actor.disconnectedCallback();
});

test("independent idle gestures still allow standing sleep and a startled salute", () => {
	const { actor, step, tap, bubble } = traveler({ visible: true });
	step(50000);
	assert.equal(actor.dataset.frame, "14");
	tap();
	assert.equal(actor.dataset.frame, "41");
	step(625);
	assert.equal(actor.dataset.frame, "42");
	assert.equal(bubble.textContent, "醒了");
	actor.disconnectedCallback();
});

test("after swapping sides he bows and presents the gift toward Roxy without moving either anchor", () => {
	const teacher = mount({ eggs: storyEggs, dragAfter: 3 });
	const student = traveler({ partner: teacher.actor, dragAfter: 3 });
	teacher.send("pointerdown", 63, 810);
	teacher.send("pointerup", 196, 810);
	const here = student.actor.style.transform;
	const there = teacher.actor.style.transform;
	student.key("g");
	student.step(6100);
	assert.equal(student.actor.dataset.frame, "46");
	assert.equal(student.actor.dataset.faceRight, "true");
	assert.equal(student.actor.style.transform, here);
	assert.equal(teacher.actor.style.transform, there);
	student.key("h");
	assert.equal(student.actor.dataset.faceRight, undefined);
	teacher.actor.disconnectedCallback();
	student.actor.disconnectedCallback();
});

test("disabled and reduced-motion features keep the traveler on a valid cel", () => {
	const disabled = traveler({ eggs: undefined, reduced: true });
	disabled.key("s");
	disabled.key("g");
	assert.equal(disabled.bubble.textContent, "");
	disabled.tap();
	assert.equal(disabled.actor.dataset.frame, "25");
	assert.equal(disabled.image.style.transform, "translate3d(-25%,-40%,0)");
	disabled.actor.disconnectedCallback();
	const rudy = traveler({ dragAfter: 3, reduced: true });
	rudy.story.naturalWidth = 0;
	rudy.key("g");
	assert.equal(rudy.actor.dataset.frame, "22");
	assert.equal(rudy.image.style.transform, "translate3d(-75%,0%,0)");
	rudy.story.naturalWidth = 1024;
	rudy.story.dispatchEvent(new Event("load"));
	assert.equal(rudy.actor.dataset.story, "true");
	rudy.key("Escape");
	assert.equal(rudy.actor.dataset.story, undefined);
	rudy.actor.disconnectedCallback();
});

// Simulate the browser's paint clock separately from input and timeout delivery.
function clipClock(hz) {
	let now = 0;
	const tasks = new Map();
	const callbacks = new Map();
	let serial = 0;
	const animation = {};
	const cancel = (id) => {
		tasks.delete(id);
		callbacks.delete(id);
	};
	const env = {
		exports: animation,
		performance: { now: () => now },
		clearTimeout: cancel,
		window: {
			setTimeout(fn, ms) {
				tasks.set(++serial, { at: now + ms, fn });
				return serial;
			},
			requestAnimationFrame(fn) {
				callbacks.set(++serial, fn);
				return serial;
			},
			cancelAnimationFrame: cancel,
		},
	};
	vm.runInNewContext(animationCode, env);
	const paintAt = (t) => {
		now = t;
		for (const [id, { fn, at }] of [...tasks]) {
			if (at <= now) {
				tasks.delete(id);
				fn();
			}
		}
		const next = [...callbacks];
		for (const [id, fn] of next) if (callbacks.delete(id)) fn(t);
	};
	const play = (name) => {
		const samples = [];
		const lines = [];
		let end;
		const stop = animation.runCompanionClip(
			animation.rudySequences[name],
			(pose, cel) => samples.push({ at: now, pose, cel }),
			(cue) => lines.push(cue),
			() => {
				end = now;
			},
		);
		return { samples, lines, stop, end: () => end };
	};
	return {
		animation,
		paintAt,
		play,
		pending: () => tasks.size + callbacks.size,
		advance(ms) {
			const start = now;
			for (let i = 1; i <= Math.round((ms * hz) / 1000); i++)
				paintAt(start + (i * 1000) / hz);
		},
	};
}

test("the same drawings and dialogue land on the same beats on fast and slow displays", () => {
	const runs = [];
	for (const hz of [60, 120]) {
		const clock = clipClock(hz);
		const clip = clock.play("hat");
		clock.advance(3000);
		assert.equal(clock.pending(), 0);
		assert.deepEqual(clip.lines, ["hat"]);
		assert.ok(clip.end() >= 2500 && clip.end() <= 2500 + 1000 / hz);
		const focus = clip.samples.filter((s) => s.at < 365);
		assert.equal(new Set(focus.map((s) => s.cel.cell)).size, 5);
		for (let i = 1; i < focus.length; i++) {
			const interval = focus[i].at - focus[i - 1].at;
			assert.ok(interval >= 49 && interval <= 84);
		}
		runs.push(clip.samples.map((s) => [s.pose, s.cel?.cell]));
	}
	assert.deepEqual(runs[0], runs[1]);
});

test("no skipped cut backlog after a long frame and no stale callback after interruption", () => {
	const clock = clipClock(60);
	const clip = clock.play("craft");
	clock.paintAt(10);
	clock.paintAt(3180);
	assert.equal(clip.samples.at(-1).pose, 22);
	assert.deepEqual(clip.lines, ["craft", "reveal"]);
	assert.equal(clip.samples.length, 2);
	clip.stop();
	assert.equal(clock.pending(), 0);
	clock.advance(5000);
	assert.equal(clip.end(), undefined);
	const flying = clock.play("lift");
	clock.advance(3000);
	assert.equal(flying.samples.at(-1).pose, 9);
	assert.ok(flying.samples.length >= 24 && flying.samples.length <= 30);
	assert.equal(clock.pending(), 0);
});

test("the stone charges before the quick release, with time to read the pose before recovery", () => {
	for (const hz of [60, 120]) {
		const clock = clipClock(hz);
		const clip = clock.play("spell");
		clock.advance(700);
		assert.deepEqual(clip.lines, []);
		clock.advance(800);
		assert.deepEqual(clip.lines, ["spell"]);
		assert.equal(clip.samples.at(-1).pose, 25);
		clock.advance(300);
		const launch = clip.samples.find((sample) => sample.pose === 26);
		assert.ok(launch.at >= 1660 && launch.at <= 1660 + 1000 / hz);
		clock.advance(1200);
		assert.equal(clip.samples.length, 20);
		assert.ok(clip.end() >= 2730 && clip.end() <= 2730 + 1000 / hz);
		assert.equal(clock.pending(), 0);
	}
});

test("every selected drawing fits its sheet and holds at least 50 ms, even across pose changes", () => {
	const { animation } = clipClock(60);
	const reels = new Set();
	for (const [name, frames] of Object.entries(animation.rudySequences)) {
		for (const [pose, ms, , cuts = []] of frames) {
			let previous = 0;
			for (const [index, { at, reel, cell }] of cuts.entries()) {
				assert.ok(at >= 0 && at < ms, `${name} at pose ${pose}`);
				if (index > 0 || at > 0) assert.ok(at - previous >= 50, name);
				assert.ok(Object.hasOwn(animation.rudySheets, reel));
				assert.ok(cell >= -1 && cell < 32);
				if (cell >= 0) reels.add(reel);
				previous = at;
			}
			if (ms) assert.ok(ms - previous >= 50, `${name} at pose ${pose}`);
		}
	}
	assert.deepEqual(reels, new Set(Object.keys(animation.rudySheets)));
});

test("the suspended figure follows drag direction and settles independently of refresh rate", () => {
	const angles = [];
	for (const hz of [60, 120]) {
		const clock = clipClock(hz);
		const figure = { style: {} };
		const swing = clock.animation.gripSwing(figure);
		swing.push(115);
		clock.advance(100);
		const angle = Number.parseFloat(figure.style.rotate);
		assert.ok(angle > 2 && angle < 8);
		angles.push(angle);
		swing.push(-130);
		clock.advance(100);
		assert.ok(Number.parseFloat(figure.style.rotate) < 0);
		clock.advance(1300);
		assert.equal(clock.pending(), 0);
		assert.equal(figure.style.rotate, "");
	}
	assert.ok(Math.abs(angles[0] - angles[1]) < 0.01);
});

function mockReel(name) {
	return {
		dataset: { reel: name, src: `/uploads/rudy-motion-${name}.webp` },
		style: {},
		naturalWidth: 800,
		complete: false,
		decode: async () => {},
		removeAttribute() {
			delete this.dataset.show;
		},
	};
}

test("map drawings get a head start for a hold, but not for a tap or cancelled press", async () => {
	const reel = mockReel("journal");
	const r = traveler({ reels: [reel] });
	r.tap();
	r.step(760);
	assert.equal(reel.src, undefined);
	r.send("pointerdown", 63, 825);
	r.step(140);
	r.send("pointercancel");
	r.step(760);
	assert.equal(reel.src, undefined);
	r.send("pointerdown", 63, 825);
	r.step(210);
	assert.equal(reel.src, reel.dataset.src);
	reel.complete = true;
	await Promise.resolve();
	r.step(489);
	assert.notEqual(r.actor.dataset.pose, "book");
	r.step(1);
	assert.equal(r.actor.dataset.pose, "book");
	assert.equal(r.actor.dataset.frame, "12");
	r.step(165);
	assert.equal(r.actor.dataset.insert, "journal");
	r.actor.disconnectedCallback();
});

test("a downloaded sheet keeps the key pose until decoding finishes", async () => {
	const reel = mockReel("magic");
	let finishDecode;
	reel.decode = () =>
		new Promise((resolve) => {
			finishDecode = resolve;
		});
	const r = traveler({ reels: [reel] });
	assert.equal(reel.src, undefined);
	r.key("h");
	assert.equal(reel.src, reel.dataset.src);
	assert.equal(r.actor.dataset.insert, undefined);
	assert.equal(r.actor.dataset.frame, "4");
	reel.complete = true;
	r.step(75);
	assert.equal(r.actor.dataset.insert, undefined);
	finishDecode();
	await Promise.resolve();
	r.step(70);
	assert.equal(r.actor.dataset.insert, "magic");
	assert.equal(reel.dataset.show, "true");
	assert.equal(reel.style.transform, "translate3d(0%,-12.5%,0)");
	r.key("Escape");
	assert.equal(r.actor.dataset.insert, undefined);
	assert.equal(reel.dataset.show, undefined);
	r.step(3000);
	assert.equal(r.bubble.textContent, "");
	r.actor.disconnectedCallback();
	delete reel.src;
	const still = traveler({ reels: [reel], reduced: true });
	still.key("h");
	assert.equal(still.actor.dataset.frame, "5");
	assert.equal(reel.src, undefined);
	still.actor.disconnectedCallback();
});

test("Rudy keeps the standing silhouette throughout blinks and cape movement", async () => {
	const reel = mockReel("everyday");
	const r = traveler({ visible: true, reels: [reel] });
	r.step(1000);
	reel.complete = true;
	await Promise.resolve();
	const seen = new Set();
	for (let time = 0; time < 26000; time += 20) {
		r.step(20);
		const { pose, frame, detail, insert } = r.actor.dataset;
		if (pose === "blink" || pose === "breeze") {
			assert.equal(frame, "0");
			assert.equal(r.image.style.transform, "translate3d(0%,0%,0)");
			if (insert) {
				assert.equal(detail, pose === "blink" ? "eyes" : "hem");
				assert.equal(insert, "everyday");
				assert.equal(reel.dataset.strip, "first");
				seen.add(detail);
			}
		}
		if (!insert) assert.equal(detail, undefined);
		if (detail === "hem") break;
	}
	assert.deepEqual(seen, new Set(["eyes", "hem"]));
	r.key("h");
	assert.equal(r.actor.dataset.detail, undefined);
	assert.equal(r.actor.dataset.insert, undefined);
	r.actor.disconnectedCallback();
});

const erisSettings = JSON.parse(
	readFileSync(
		new URL("../../src/data/home-banner.json", import.meta.url),
		"utf8",
	),
).eris;
const swordswoman = (options = {}) =>
	mount({
		name: "eris",
		speech: false,
		dragAfter: erisSettings.eggs.dragSeconds,
		eggs: erisSettings.eggs,
		...options,
	});

test("Eris has an independent sheet for her hood, blade and warm-up without speech", () => {
	const e = swordswoman();
	const { actor, step, tap, key, image } = e;
	for (const y of [790, 826]) {
		const head = y === 790;
		for (let n = 1; n <= 3; n++) {
			tap(y);
			assert.equal(
				actor.dataset.pose,
				head ? (n === 3 ? "brim" : "hat") : n === 3 ? "rain" : "spell",
			);
			if (!head && n === 1) {
				// Sword cells 16…23 must not show the apprentices' shared sheet.
				assert.equal(
					image.style.transform,
					`translate3d(0%,${-200 / erisMotion.erisAtlas.rows}%,0)`,
				);
				assert.equal(actor.dataset.story, undefined);
			}
			step(860);
		}
		step(3200);
		assert.equal(actor.dataset.pose, "rest");
	}
	e.send("pointerdown", 63, 812);
	step(715);
	e.send("pointerup", 63, 812);
	assert.equal(actor.dataset.pose, "book");
	step(460);
	assert.equal(actor.dataset.frame, "72");
	key("Home");
	assert.equal(actor.dataset.pose, "smile");
	assert.equal(e.story.src, undefined);
	assert.equal(e.bubble.textContent, "");
	actor.disconnectedCallback();
});

test("Eris slides into a sword guard on both regular and high drops without moving the anchor", () => {
	for (const [y, pose, delay] of [
		[510, "land", 0],
		[50, "wind", 1035],
	]) {
		const e = swordswoman();
		e.send("pointerdown", 63, 810);
		e.send("pointermove", 185, y);
		e.step(1200);
		const here = e.actor.style.transform;
		e.send("pointerup", 185, y);
		assert.equal(e.actor.dataset.pose, pose);
		e.step(delay + 550);
		assert.equal(e.actor.dataset.frame, "80");
		assert.equal(
			e.image.style.transform,
			`translate3d(0%,${-1000 / erisMotion.erisAtlas.rows}%,0)`,
		);
		e.step(1000);
		assert.equal(e.actor.dataset.frame, pose === "land" ? "87" : "8");
		e.step(800);
		assert.equal(e.actor.dataset.pose, "rest");
		assert.equal(e.actor.style.transform, here);
		e.actor.disconnectedCallback();
	}
});

test("the three default seats, facing and saved drops are independent", () => {
	const storage = new Map();
	const roxy = mount({ storage });
	const rudy = traveler({ storage, partner: roxy.actor });
	const e = swordswoman({ storage, partner: rudy.actor });
	assert.equal(
		e.actor.getBoundingClientRect().left,
		rudy.actor.getBoundingClientRect().right,
	);
	const start = e.actor.style.transform;
	const rudyPosition = rudy.actor.style.transform;
	e.send("pointerdown", 190, 810);
	e.send("pointerup", 74, 810);
	assert.equal(e.actor.dataset.pose, "greet");
	assert.equal(e.actor.dataset.faceRight, "true");
	e.step(550);
	assert.equal(e.actor.dataset.frame, "80");
	e.step(890);
	assert.equal(e.actor.dataset.frame, "70");
	assert.equal(rudy.actor.style.transform, rudyPosition);
	assert.ok(storage.has("home.companion.eris.xy.10.100"));
	const reload = swordswoman({ storage, partner: rudy.actor });
	assert.equal(reload.actor.style.transform, e.actor.style.transform);
	reload.key("Home");
	assert.equal(reload.actor.style.transform, start);
	assert.equal(storage.size, 0);
	for (const item of [reload, e, rudy, roxy]) item.actor.disconnectedCallback();
});

test("the kitten follows the drop, hides by Rudy and never triggers a gift exchange", () => {
	const rudy = traveler();
	const e = swordswoman({ partner: rudy.actor });
	const { actor, send, step } = e;
	send("pointerdown", 127, 810);
	send("pointermove", 214, 449);
	step(2990);
	assert.equal(actor.dataset.pose, "lift");
	step(30);
	assert.equal(actor.dataset.pose, "craft");
	step(3200);
	assert.equal(actor.dataset.frame, "57");
	send("pointerup", 130, 810);
	const atDrop = actor.style.transform;
	assert.equal(actor.dataset.pose, "share");
	assert.equal(actor.dataset.frame, "59");
	assert.notEqual(rudy.actor.dataset.pose, "reply");
	step(2300);
	assert.equal(actor.style.transform, atDrop);
	send("pointerdown", 130, 810);
	send("pointermove", 235, 446);
	step(3200);
	send("pointerup", 235, 446);
	const onCaption = actor.style.transform;
	step(3000);
	assert.equal(actor.dataset.pose, "farewell");
	step(2500);
	assert.equal(actor.style.transform, onCaption);
	assert.equal(e.story.src, undefined);
	rudy.actor.disconnectedCallback();
	actor.disconnectedCallback();
});

test("Eris honours disabled eggs, reduced motion, sleep and wake", () => {
	const e = swordswoman({ eggs: {}, dragAfter: 0, visible: true });
	e.key("g");
	e.key("b");
	assert.equal(e.actor.dataset.pose, "rest");
	for (let i = 0; i < 3; i++) {
		e.key("h");
		e.step(700);
	}
	assert.equal(e.actor.dataset.pose, "hat");
	e.step(52000);
	assert.equal(e.actor.dataset.pose, "sleep");
	e.key("h");
	assert.equal(e.actor.dataset.pose, "wake");
	e.actor.disconnectedCallback();
	const still = swordswoman({ reduced: true });
	still.key("g");
	assert.equal(still.actor.dataset.frame, "57");
	still.key("Escape");
	assert.equal(still.actor.dataset.frame, "0");
	still.actor.disconnectedCallback();
});

const sylphySettings = JSON.parse(
	readFileSync(
		new URL("../../src/data/home-banner.json", import.meta.url),
		"utf8",
	),
).sylphy;
const healer = (options = {}) =>
	mount({
		name: "sylphy",
		speech: false,
		dragAfter: sylphySettings.eggs.dragSeconds,
		eggs: sylphySettings.eggs,
		...options,
	});

test("Sylphy listens on the tapped side, hides her blush, blooms a crown and puts on Fitz's glasses", () => {
	const s = healer();
	const d = s.actor.dataset;
	for (const x of [45, 83, 45]) {
		s.send("pointerdown", x, 797);
		s.send("pointerup", x, 797);
		s.step(750);
		if (x === 83) assert.equal(d.faceRight, "true");
		else assert.equal(d.faceRight, undefined);
	}
	assert.equal(d.pose, "brim");
	assert.equal(d.frame, "12");
	for (let i = 1; i <= 3; i++) {
		s.tap(820);
		assert.equal(d.pose, i === 3 ? "rain" : "spell");
		s.step(i === 3 ? 3400 : 2700);
		assert.equal(d.frame, i === 3 ? "31" : "27");
	}
	s.send("pointerdown", 63, 820);
	s.step(701);
	s.send("pointerup", 63, 820);
	s.step(2200);
	assert.equal(d.pose, "book");
	assert.equal(d.frame, "60");
	assert.equal(
		s.image.style.transform,
		`translate3d(-50%,${-700 / sylphyMotion.sylphyAtlas.rows}%,0)`,
	);
	assert.equal(s.story.src, undefined);
	assert.equal(s.bubble.textContent, "");
	s.actor.disconnectedCallback();
});

test("the fourth seat is independent and a spin near a friend finishes with healing", () => {
	const storage = new Map();
	const roxy = mount({ storage });
	const rudy = traveler({ storage, partner: roxy.actor });
	const eris = swordswoman({ storage, partner: rudy.actor });
	const friends = [roxy.actor, rudy.actor, eris.actor];
	const start = friends.map((f) => f.style.transform);
	const s = healer({ storage, partner: eris.actor, friends });
	const home = s.actor.style.transform;
	assert.equal(
		s.actor.getBoundingClientRect().left,
		eris.actor.getBoundingClientRect().right,
	);
	// Between the first two, closer to Rudy on the right.
	s.send("pointerdown", 255, 812);
	s.send("pointerup", 105, 812);
	assert.equal(s.actor.dataset.faceRight, "true");
	assert.equal(s.actor.dataset.pose, "greet");
	s.step(400);
	assert.equal(s.actor.dataset.frame, "44");
	s.step(1450);
	assert.equal(s.actor.dataset.frame, "94");
	assert.deepEqual(
		friends.map((f) => f.style.transform),
		start,
	);
	assert.ok(storage.has("home.companion.sylphy.xy.10.100"));
	const reload = healer({ storage, partner: eris.actor, friends });
	assert.equal(reload.actor.style.transform, s.actor.style.transform);
	reload.key("Home");
	assert.equal(reload.actor.style.transform, home);
	assert.equal(storage.size, 0);
	for (const actor of [...friends, s.actor, reload.actor])
		actor.disconnectedCallback();
});

test("a leaf waits on her finger, flies to the nearest visible companion and can be interrupted", () => {
	const roxy = mount();
	const e = swordswoman({ partner: roxy.actor });
	const s = healer({ partner: e.actor, friends: [roxy.actor, e.actor] });
	s.send("pointerdown", 193, 812);
	s.send("pointermove", 250, 470);
	s.step(2999);
	assert.equal(s.actor.dataset.frame, "39");
	s.step(4000);
	assert.equal(s.actor.dataset.frame, "75");
	assert.equal(s.flights.length, 0);
	s.send("pointerup", 194, 812);
	const position = s.actor.style.transform;
	assert.equal(s.actor.dataset.pose, "share");
	assert.equal(s.flights.length, 1);
	assert.ok(s.flights[0].keys[4].transform.startsWith("translate3d(-33px,"));
	assert.equal(s.flights[0].cancelled, false);
	s.step(250);
	s.key("b");
	assert.equal(s.flights[0].cancelled, true);
	assert.equal(s.actor.style.transform, position);
	assert.equal(e.actor.dataset.pose, undefined);
	assert.equal(s.story.src, undefined);
	// Move away from friends and release during the fold. Complete at the real drop.
	s.send("pointerdown", 194, 812);
	s.send("pointermove", 210, 520);
	s.step(3300);
	const facing = s.actor.dataset.faceRight;
	s.send("pointerup", 40, 410);
	const dropped = s.actor.style.transform;
	s.step(2700);
	assert.equal(s.actor.dataset.pose, "farewell");
	assert.equal(s.actor.dataset.faceRight, facing);
	assert.equal(s.flights.length, 2);
	const flightX = s.flights[1].keys.map(({ transform }) =>
		Number.parseFloat(transform.slice("translate3d(".length)),
	);
	assert.ok(flightX[4] > flightX[0], "the butterfly leaves the screen edge");
	s.step(2400);
	assert.equal(s.actor.style.transform, dropped);
	for (const p of [s, e, roxy]) p.actor.disconnectedCallback();
});

test("crossing a companion does not switch hands when the butterfly takes off", () => {
	const e = swordswoman();
	const s = healer({ partner: e.actor });
	s.send("pointerdown", 128, 812);
	s.send("pointermove", 147, 812);
	s.step(6550);
	assert.equal(s.actor.dataset.frame, "75");
	assert.equal(s.actor.dataset.faceRight, undefined);
	s.send("pointerup", 32, 812);
	assert.equal(s.actor.dataset.pose, "share");
	assert.equal(s.actor.dataset.faceRight, undefined);
	const x = s.flights[0].keys.map(({ transform }) =>
		Number.parseFloat(transform.slice("translate3d(".length)),
	);
	assert.ok(x[0] < 32 && x[4] > 32);
	e.actor.disconnectedCallback();
	s.actor.disconnectedCallback();
});

test("Sylphy's reduced-motion holds and disabled extras still respect high drops, sleep and waking", () => {
	const off = healer({ eggs: {}, dragAfter: 0, visible: true });
	off.key("g");
	off.key("b");
	assert.equal(off.actor.dataset.pose, "rest");
	off.send("pointerdown", 60, 820);
	off.send("pointerup", 120, 45);
	assert.equal(off.actor.dataset.pose, "land");
	off.step(53000);
	assert.equal(off.actor.dataset.frame, "87");
	off.key("h");
	assert.equal(off.actor.dataset.frame, "88");
	off.actor.disconnectedCallback();
	const still = healer({ reduced: true });
	still.send("pointerdown", 65, 810);
	still.send("pointerup", 222, 60);
	assert.equal(still.actor.dataset.pose, "wind");
	assert.equal(still.actor.dataset.frame, "38");
	still.key("g");
	assert.equal(still.actor.dataset.frame, "75");
	still.step(2850);
	assert.equal(still.actor.dataset.pose, "farewell");
	assert.equal(still.flights.length, 0);
	still.actor.disconnectedCallback();
});
