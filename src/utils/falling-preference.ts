import { fallingConfig } from "@/config/effectsConfig";
import type { FallingMode } from "@/types/effectsConfig";

const key = "fallingEffect";
let override: FallingMode | undefined;

// Allow design comparisons on the real homepage in development only.
// Opening a preview link must never overwrite a visitor's saved preference.
function previewMode(): string | null {
	if (!import.meta.env.DEV) return null;
	return new URLSearchParams(window.location.search).get("previewSnow");
}

export function getFallingMode(): FallingMode {
	const { defaultMode, modes, switchable } = fallingConfig;
	if (!switchable || typeof window === "undefined") return defaultMode;
	if (override) return override;
	const preview = previewMode();
	if ((preview === "snow" || preview === "drift") && modes.includes(preview)) {
		override = preview;
		return preview;
	}
	try {
		const saved = localStorage.getItem(key) as FallingMode | null;
		if (saved) return modes.includes(saved) ? saved : defaultMode;
		// The old toggle only recorded on/off. Respect opt-outs and let all
		// other readers start with the site default until they pick a style.
		if (localStorage.getItem("sakuraEnabled") === "false") return "off";
	} catch {
		// Storage may be unavailable in a private tab.
	}
	return defaultMode;
}

export function setFallingMode(mode?: FallingMode): void {
	if (
		!fallingConfig.switchable ||
		(mode && !fallingConfig.modes.includes(mode))
	)
		return;
	override = mode ?? fallingConfig.defaultMode;
	try {
		if (mode) localStorage.setItem(key, mode);
		else localStorage.removeItem(key);
		localStorage.removeItem("sakuraEnabled");
	} catch {
		// In-memory selection still works.
	}
	window.dispatchEvent(new Event("falling-effect-change"));
}
