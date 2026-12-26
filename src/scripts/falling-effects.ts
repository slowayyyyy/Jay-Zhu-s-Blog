import { fallingConfig } from "@/config/effectsConfig";
import type { FallingMode } from "@/types/effectsConfig";
import { getFallingMode } from "@/utils/falling-preference";
import { startSnow } from "@/utils/snowfall";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let portalOpen = false;
let current: FallingMode = "off";
let parent: HTMLElement | null = null;
let stop: (() => void) | undefined;

function setPetals(enabled: boolean) {
	window.dispatchEvent(
		new CustomEvent("sakuraToggle", { detail: { enabled } }),
	);
}

function refresh() {
	let mode = getFallingMode();
	const hasOwnScene = document.querySelector(
		'[data-music-page="room"], .immersive-room, #scene-panel > :is(jay-intro, .memory-shelf)',
	);
	if (document.hidden || reduced.matches || portalOpen || hasOwnScene)
		mode = "off";
	const heroOnly =
		(mode === "snow" || mode === "drift") && fallingConfig.snowScope === "hero";
	const host = heroOnly
		? document.querySelector<HTMLElement>(
				'html:is([data-wallpaper-mode="banner"], [data-wallpaper-mode="fullscreen"]) body.is-home #wallpaper-wrapper',
			)
		: document.body;
	if (!host) mode = "off";
	if (current === mode && parent === host) return;
	stop?.();
	stop = undefined;
	parent = host;
	current = mode;
	if (mode === "sakura") {
		setPetals(true);
		stop = () => setPetals(false);
	} else if (host && (mode === "snow" || mode === "drift")) {
		stop = startSnow(host, mode, fallingConfig);
	}
}

// Astro bundles this module once. The wallpaper may be replaced on a Swup visit.
const bindings = new AbortController();
const { signal } = bindings;
for (const event of [
	"falling-effect-change",
	"wallpaperModeChange",
	"pageshow",
]) {
	window.addEventListener(event, refresh, { signal });
}
for (const event of [
	"visibilitychange",
	"swup:page:view",
	"swup:content:replace",
]) {
	document.addEventListener(event, refresh, { signal });
}
for (const event of ["friends-portal-open", "friends-portal-close"]) {
	window.addEventListener(
		event,
		() => {
			portalOpen = event === "friends-portal-open";
			refresh();
		},
		{ signal },
	);
}
reduced.addEventListener("change", refresh, { signal });
refresh();
if (import.meta.hot) {
	import.meta.hot.dispose(() => {
		bindings.abort();
		stop?.();
	});
}
