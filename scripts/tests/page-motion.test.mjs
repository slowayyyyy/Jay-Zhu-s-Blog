import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const code = ts
	.transpileModule(
		readFileSync(
			new URL("../../src/scripts/page-motion.ts", import.meta.url),
			"utf8",
		),
		{
			compilerOptions: {
				module: ts.ModuleKind.ESNext,
				target: ts.ScriptTarget.ES2022,
			},
		},
	)
	.outputText.replace("export {};", "");

function mount(
	timing = "adaptive",
	reduced = false,
	config = {},
	animation = null,
) {
	const hooks = new Map();
	const register = (name, callback) => hooks.set(name, callback);
	const events = new Map();
	const listen = (name, callback) => events.set(name, callback);
	const properties = new Map();
	const timers = new Map();
	const fades = [];
	let time = 0;
	const animate = (_, options) => fades.push(options);
	const layer = {
		dataset: {
			settings: JSON.stringify({
				timing,
				music: "run",
				dynamic: "pulse",
				about: true,
				room: true,
				...config,
			}),
		},
		querySelector: () => ({
			animate,
			getAnimations: () => (animation ? [animation] : []),
		}),
		animate,
		getAnimations: () => [],
		style: { setProperty: (key, value) => properties.set(key, value) },
	};
	const document = {
		getElementById: () => layer,
		addEventListener: listen,
		hidden: false,
	};
	const context = {
		URL,
		location: { href: "http://localhost/" },
		document,
		MouseEvent: class {},
		innerWidth: 1200,
		innerHeight: 800,
		matchMedia: () => ({ matches: reduced, addEventListener: listen }),
		performance: { now: () => time },
		clearTimeout: (fn) => timers.delete(fn),
		window: {
			addEventListener: listen,
			swup: { hooks: { before: register, on: register } },
			setTimeout(fn, delay) {
				timers.set(fn, time + delay);
				return fn;
			},
		},
	};
	vm.runInNewContext(code, context);
	return {
		replayInlineModule() {
			const original = hooks.get("visit:start");
			vm.runInNewContext(code, { ...context });
			assert.equal(hooks.get("visit:start"), original);
		},
		data: layer.dataset,
		fades,
		properties,
		interrupt(event) {
			if (event === "visibilitychange") document.hidden = true;
			events.get(event)({ key: "Escape" });
		},
		step(ms) {
			time += ms;
			for (const [fn, due] of timers)
				if (due <= time) {
					timers.delete(fn);
					fn();
				}
		},
		fire: (event, visit) => hooks.get(event)(visit),
		start(url, from = "/", popstate = false) {
			const visit = {
				animation: { animate: true },
				history: { popstate },
				trigger: {},
				to: { url },
				from: { url: from },
			};
			hooks.get("visit:start")(visit);
			return visit;
		},
	};
}

test("Swup script replays reuse the same controller across routes", async () => {
	const app = mount("complete");
	for (const [url, motif] of [
		["/music", "run"],
		["/dynamic", "pulse"],
		["/music", "run"],
	]) {
		const visit = app.start(url);
		const gate = app.fire("animation:out:end", visit);
		assert.equal(app.data.effect, motif);
		app.step(2000);
		await gate;
		app.replayInlineModule();
		app.fire("page:view", visit);
		app.step(420);
		assert.equal(app.data.effect, undefined);
	}
});

test("complete mode holds cached content until the last beat, including custom timing", async () => {
	for (const [url, duration] of [
		["/music/", 1900],
		["/dynamic/", 1450],
		["/about/", 460],
		["/music/", 3000],
		["/dynamic/", 900],
	]) {
		const app = mount("complete", false, {
			runDuration: duration,
			pulseDuration: duration,
		});
		const visit = app.start(url);
		assert.equal(visit.animation.wait, true);
		assert.equal(app.properties.get("--passage"), `${duration}ms`);
		app.step(110);
		app.fire("animation:out:start", visit);
		let entered = false;
		const gate = app.fire("animation:out:end", visit).then(() => {
			entered = true;
		});
		app.step(duration - 111);
		await Promise.resolve();
		assert.equal(entered, false);
		app.step(1);
		await gate;
		assert.equal(entered, true);
		app.fire("page:view", visit);
		app.step(720);
		assert.equal(app.data.effect, undefined);
	}
});

test("the room keeps its foyer until both ripples finish, then opens gradually", async () => {
	for (const [setting, wait, fade] of [
		[undefined, 1400, 840],
		[1750, 1750, 1050],
		[50, 850, 510],
		[9000, 2600, 1100],
	]) {
		const app = mount("complete", false, { roomDuration: setting });
		const visit = app.start("/music/room/", "/music/");
		assert.equal(app.data.effect, "room");
		assert.equal(app.properties.get("--ripple-size"), "1443px");
		assert.equal(app.properties.get("--passage"), `${wait}ms`);
		let leaving = false;
		const gate = app.fire("visit:transition", visit).then(() => {
			leaving = true;
		});
		app.step(wait - 1);
		await Promise.resolve();
		assert.equal(leaving, false);
		app.step(1);
		await gate;
		assert.equal(leaving, true);
		assert.equal(app.fire("animation:out:end", visit), undefined);
		app.fire("page:view", visit);
		assert.equal(app.fades[0].duration, fade);
		app.step(fade + 21);
		assert.equal(app.data.effect, undefined);
	}
});

test("room entry supports Escape, reduced motion and separate switch-off", async () => {
	const app = mount("complete");
	const visit = app.start("/music/room/");
	const gate = app.fire("visit:transition", visit);
	app.interrupt("keydown");
	await gate;
	app.fire("animation:out:start", visit);
	app.fire("page:view", visit);
	assert.equal(app.data.effect, undefined);
	for (const skip of [
		mount("complete", true),
		mount("complete", false, { room: false }),
		mount("adaptive"),
	]) {
		const next = skip.start("/music/room/");
		assert.equal(skip.fire("visit:transition", next), undefined);
	}
});

test("CSS completion is authoritative and slow loading does not incur a second wait", async () => {
	const animation = Promise.withResolvers();
	const app = mount("complete", false, {}, { finished: animation.promise });
	const visit = app.start("/music/");
	app.step(1900);
	assert.equal(app.data.linger, undefined);
	animation.resolve();
	await Promise.resolve();
	assert.equal(app.data.linger, "");
	app.step(2200);
	app.fire("animation:out:start", visit);
	await app.fire("animation:out:end", visit);
	app.fire("page:view", visit);
	assert.equal(app.data.ready, "");
	assert.equal(app.fades.length, 1);
});

test("interruption releases the pending navigation and cannot clear a later visit", async () => {
	for (const event of [
		"visit:abort",
		"fetch:error",
		"fetch:timeout",
		"visibilitychange",
		"pagehide",
		"change",
		"keydown",
	]) {
		const animation = Promise.withResolvers();
		const app = mount("complete", false, {}, { finished: animation.promise });
		const visit = app.start("/music");
		const gate = app.fire("animation:out:end", visit);
		if (event.includes(":")) app.fire(event, visit);
		else app.interrupt(event);
		await gate;
		assert.equal(app.data.effect, undefined);
	}
	const app = mount("complete");
	const old = app.start("/music");
	const gate = app.fire("animation:out:end", old);
	app.start("/dynamic");
	await gate;
	app.fire("page:view", old);
	assert.equal(app.data.effect, "pulse");
	assert.equal(app.data.ready, undefined);
});

test("a stalled animation has a bounded fallback and reduced motion never waits", async () => {
	const app = mount(
		"complete",
		false,
		{ runDuration: 99999 },
		{ finished: new Promise(() => {}) },
	);
	const visit = app.start("/music");
	assert.equal(app.properties.get("--passage"), "3200ms");
	const gate = app.fire("animation:out:end", visit);
	app.step(3500);
	await gate;
	const reduced = mount("complete", true);
	assert.equal(
		reduced.fire("animation:out:end", reduced.start("/music")),
		undefined,
	);
});

test("cached pages can enter while a single pulse completes, without a router delay", () => {
	const app = mount();
	const visit = app.start("/dynamic/");
	assert.equal(visit.animation.wait, true);
	assert.equal(app.fire("animation:out:start", visit), undefined);
	app.step(108);
	assert.equal(app.fire("page:view", visit), undefined);
	assert.equal(app.data.effect, "pulse");
	assert.equal(app.fades[0].delay, undefined);
	app.step(670);
	assert.equal(app.data.effect, undefined);
});

test("slow-only mode never flashes on a cache hit or restarts after abort", () => {
	const app = mount("slow");
	const visit = app.start("/music/");
	app.fire("animation:out:start", visit);
	app.step(120);
	app.fire("page:view", visit);
	app.step(800);
	assert.equal(app.data.effect, undefined);
	const old = app.start("/dynamic");
	app.step(480);
	app.fire("visit:abort", old);
	const current = app.start("/music/");
	app.step(499);
	assert.equal(app.data.effect, undefined);
	app.step(1);
	assert.equal(app.data.effect, "run");
	app.fire("fetch:error", old);
	assert.equal(app.data.effect, "run");
	app.step(2000);
	app.fire("page:view", current);
	assert.equal(app.fades.at(-1).delay, 0);
	app.step(250);
	assert.equal(app.data.effect, undefined);
});

test("a second navigation cleans up the previous motion, including an interrupted fade", () => {
	const app = mount();
	const visit = app.start("/music");
	app.fire("animation:out:start", visit);
	app.fire("page:view", visit);
	const current = app.start("/about/");
	app.fire("animation:out:start", current);
	app.step(800);
	assert.equal(app.data.effect, "about");
	app.fire("fetch:timeout", current);
	assert.equal(app.data.effect, undefined);
});

test("returning from the room, anchors, history and reduced motion skip the motif", () => {
	for (const [to, from, history, reduced] of [
		["/music/", "/music/room/"],
		["/dynamic/#x", "/dynamic/"],
		["/dynamic/", "/", true],
		["/music/", "/", false, true],
	]) {
		const app = mount("adaptive", reduced);
		app.fire("animation:out:start", app.start(to, from, history));
		app.step(800);
		assert.equal(app.data.effect, undefined);
	}
});
