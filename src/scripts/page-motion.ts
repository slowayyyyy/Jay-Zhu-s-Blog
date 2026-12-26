import type appearance from "@/data/site-appearance.json";

type Options = typeof appearance.motion;
type Visit = {
	to: { url: string };
	from: { url: string };
	animation: { animate: boolean; wait: boolean };
	history: { popstate: boolean };
	trigger: { event?: Event; el?: Element };
};
const path = (url: string) =>
	new URL(url, location.href).pathname.replace(/\/+$/, "");

function effectFor(visit: Visit, options: Options) {
	const from = path(visit.from.url);
	const to = path(visit.to.url);
	if (from === to || visit.history.popstate || !visit.animation.animate) return;
	if (to === "/dynamic") return options.dynamic;
	if (to === "/music" && from !== "/music/room") return options.music;
	if (to === "/music/room" && options.room) return "room";
	if (to === "/about" && options.about) return "about";
}

function setupMotion(layer: HTMLElement) {
	const options: Options = JSON.parse(layer.dataset.settings || "{}");
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const veil = layer.querySelector<HTMLElement>(".veil");
	if (!veil) return;
	// Swup re-evaluates Astro's inlined modules after every content swap.
	// This layer lives outside the swapped containers. A second controller
	// would cancel the first controller's newly started CSS animations.
	if (layer.dataset.motionBound) return;
	layer.dataset.motionBound = "true";
	let owner: Visit | undefined;
	let timer: number | undefined;
	let effect: string | undefined;
	let started = 0;
	let router: typeof window.swup;
	let passage: Promise<void> | undefined;
	let release: (() => void) | undefined;
	const complete = options.timing === "complete";
	const runMs = Math.min(
		3200,
		Math.max(1200, Number(options.runDuration) || 1900),
	);
	const pulseMs = Math.min(
		2600,
		Math.max(900, Number(options.pulseDuration) || 1450),
	);
	const roomMs = Math.min(
		2600,
		Math.max(850, Number(options.roomDuration) || 1400),
	);
	// Keep each left/right cycle close to 530 ms, even when the editor extends the journey.
	layer.style.setProperty("--cycles", String(Math.round((runMs * 0.84) / 530)));
	const runner = layer.querySelector<HTMLImageElement>(".steps img");
	runner?.decode?.().catch(() => {});

	const clear = () => {
		clearTimeout(timer);
		release?.();
		passage = undefined;
		owner = undefined;
		const wasVisible = !!layer.dataset.effect;
		delete layer.dataset.effect;
		delete layer.dataset.ready;
		delete layer.dataset.complete;
		delete layer.dataset.linger;
		// Hiding the layer resets the CSS poses; only our two exit fades need
		// explicit cancellation. Flush the hidden state for back-to-back visits.
		if (wasVisible) {
			for (const animation of layer.getAnimations({ subtree: true }))
				animation.cancel();
		}
	};
	// Track the actual CSS timeline, not the network or a separate sleep after fetching.
	// Clearing a superseded visit must always release its own Swup hook.
	const fullPass = (duration: number) => {
		layer.dataset.complete = "";
		layer.style.setProperty("--passage", `${duration}ms`);
		const selector =
			effect === "room"
				? ".tide"
				: effect === "about"
					? ".curtain"
					: `.${effect}`;
		const animation = layer.querySelector(selector)?.getAnimations?.()[0];
		passage = new Promise<void>((resolve) => {
			const finish = () => {
				if (release !== finish) return;
				clearTimeout(guard);
				release = undefined;
				layer.dataset.linger = "";
				resolve();
			};
			release = finish;
			const guard = window.setTimeout(
				finish,
				animation ? duration + 280 : duration,
			);
			animation?.finished.then(finish, finish);
		});
	};
	const reveal = () => {
		if (
			!owner ||
			!effect ||
			layer.dataset.effect ||
			reduced.matches ||
			document.hidden
		)
			return;
		started = performance.now();
		layer.dataset.effect = effect;
		if (complete) {
			if (effect === "run") fullPass(runMs);
			else if (effect === "pulse") fullPass(pulseMs);
			else if (effect === "about") fullPass(460);
			else if (effect === "room") fullPass(roomMs);
		}
	};
	const begin = (visit: Visit) => {
		clear();
		if (reduced.matches || document.hidden) return;
		effect = effectFor(visit, options);
		if (!effect || effect === "fade") return;
		if (effect === "run" && runner?.complete && !runner.naturalWidth)
			effect = "pulse";
		owner = visit;
		// The network proceeds while the passage plays. Only content replacement waits.
		visit.animation.wait = true;
		if (effect === "run" || effect === "pulse") {
			if (!complete) timer = window.setTimeout(reveal, options.delay || 500);
		} else if (effect === "room") {
			const event = visit.trigger.event;
			const rect = visit.trigger.el?.getBoundingClientRect();
			const pointer = event instanceof MouseEvent && event.detail > 0;
			const x = pointer
				? event.clientX
				: rect
					? rect.left + rect.width / 2
					: innerWidth / 2;
			const y = pointer
				? event.clientY
				: rect
					? rect.top + rect.height / 2
					: innerHeight / 2;
			layer.style.setProperty("--x", `${x}px`);
			layer.style.setProperty("--y", `${y}px`);
			// The ripple should reach the far corner on its last beat, even when
			// the entry button is near the middle of a portrait screen.
			const radius = Math.hypot(
				Math.max(x, innerWidth - x),
				Math.max(y, innerHeight - y),
			);
			layer.style.setProperty("--ripple-size", `${Math.ceil(radius * 2)}px`);
		}
		if (complete) reveal();
	};
	const leave = (visit: Visit) => {
		if (visit !== owner) return;
		if (options.timing !== "slow" || effect === "room" || effect === "about")
			reveal();
	};
	const ready = (visit: Visit) => {
		if (visit !== owner) return;
		clearTimeout(timer);
		if (!layer.dataset.effect) return clear();
		layer.dataset.ready = "";
		if (effect === "about") {
			timer = window.setTimeout(clear, complete ? 710 : 590);
			return;
		}
		if (complete) {
			// The destination is in place. Reveal it under the settling afterglow.
			const room = effect === "room";
			const duration = room ? Math.min(1100, Math.round(roomMs * 0.6)) : 360;
			layer.animate([{ opacity: 1 }, { opacity: 0 }], {
				duration,
				easing: room
					? "cubic-bezier(.37,.04,.26,1)"
					: "cubic-bezier(.34,0,.17,1)",
				fill: "forwards",
			});
			timer = window.setTimeout(clear, duration + 20);
			return;
		}
		const elapsed = performance.now() - started;
		const room = effect === "room";
		const tail = room
			? 0
			: Math.max(0, (effect === "run" ? 550 : 495) - elapsed);
		// The wash clears before the drawing, so text comes back first.
		veil.animate([{ opacity: 0.84 }, { opacity: 0 }], {
			duration: room ? 315 : 260,
			easing: "ease-out",
			fill: "forwards",
		});
		if (room) {
			timer = window.setTimeout(clear, 840);
			return;
		}
		layer.animate([{ opacity: 1 }, { opacity: 0 }], {
			delay: tail,
			duration: 220,
			easing: "ease-out",
			fill: "forwards",
		});
		timer = window.setTimeout(clear, tail + 235);
	};
	const abort = (visit: Visit) => {
		if (owner === visit) clear();
	};
	const bind = () => {
		if (!window.swup?.hooks || router === window.swup) return;
		router = window.swup;
		router.hooks.before("visit:start", begin);
		// Keep the foyer visible under the first ripple. Otherwise Swup's 100 ms
		// fade removes it before the water has had time to darken the scene.
		router.hooks.before("visit:transition", (visit: Visit) => {
			if (owner === visit && effect === "room") return passage;
		});
		router.hooks.on("animation:out:start", leave);
		router.hooks.on("animation:out:end", (visit: Visit) => {
			if (owner === visit && effect !== "room") return passage;
		});
		router.hooks.on("page:view", ready);
		router.hooks.on("visit:abort", abort);
		router.hooks.on("fetch:error", abort);
		router.hooks.on("fetch:timeout", abort);
	};
	document.addEventListener("swup:enable", bind);
	window.addEventListener("pagehide", clear);
	window.addEventListener("keydown", (event) => {
		if (owner && event.key === "Escape") clear();
	});
	document.addEventListener("visibilitychange", () => {
		if (document.hidden) clear();
	});
	reduced.addEventListener("change", clear);
	bind();
}

const layer = document.getElementById("route-motion");
if (layer) setupMotion(layer);
