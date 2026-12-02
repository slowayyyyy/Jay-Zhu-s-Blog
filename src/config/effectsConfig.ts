import siteAppearance from "../data/site-appearance.json";
import type { SakuraConfig } from "../types/effectsConfig";

const effects = siteAppearance.effects;

export const sakuraConfig: SakuraConfig = {
	enable: effects.sakuraEnable !== false,
	switchable: effects.sakuraSwitchable !== false,
	sakuraNum: Number.isFinite(effects.sakuraNum)
		? Math.max(5, Math.min(60, effects.sakuraNum))
		: 21,
	limitTimes: -1,
	size: {
		min: 0.5,
		max: 1.1,
	},
	opacity: {
		min: 0.3,
		max: 0.9,
	},
	speed: {
		horizontal: {
			min: -1.7,
			max: -1.2,
		},
		vertical: {
			min: 1.5,
			max: 2.2,
		},
		rotation: 0.03,
		fadeSpeed: 0.03,
	},
	zIndex: 100,
};
