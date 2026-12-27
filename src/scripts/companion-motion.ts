export type Egg =
	| "foresight"
	| "staff"
	| "greet"
	| "brim"
	| "rain"
	| "book"
	| "quote"
	| "wind"
	| "night"
	| "craft"
	| "reveal"
	| "farewell"
	| "reply";
export type Cue = "hat" | "spell" | "wake" | Egg;

export const rudySheets = {
	everyday: "/uploads/rudy-motion-everyday.webp",
	magic: "/uploads/rudy-motion-magic.webp",
	flight: "/uploads/rudy-motion-flight.webp",
	journal: "/uploads/rudy-motion-journal.webp",
};

export type Reel = keyof typeof rudySheets;
export type Cel = {
	at: number;
	reel: Reel;
	cell: number;
	detail?: "eyes" | "hem";
};
export type Frame = [pose: number, holdMs: number, cue?: Cue, inserts?: Cel[]];

// Each numbered strip is one 4×4 drawing sheet. 1…16 follow reading order.
// 0 cuts back to the underlying key pose, never a blank or blended image.
// At 60 and 120 Hz each drawing lasts a whole number of display frames.
// Quiet gestures run at 12 fps, most movement at 15, short impacts at 20.
function strip(reel: Reel, startRow: number, fps: 12 | 15 | 20 = 15) {
	return (startMs: number, ...numbers: number[]): Cel[] =>
		numbers.map((n, index) => ({
			at: startMs + Math.round((1000 * index) / fps),
			reel,
			cell: n === 0 ? -1 : startRow * 4 + n - 1,
		}));
}

const idle = strip("everyday", 0);
const doze = strip("everyday", 4, 12);
const eye = strip("magic", 0);
const stone = strip("magic", 4);
const fire = strip("magic", 4, 20);
const lift = strip("flight", 0);
const land = strip("flight", 4);
const impact = strip("flight", 4, 20);
const map = strip("journal", 0, 12);
const clay = strip("journal", 4, 12);

// Keep the standing silhouette still during tiny gestures. The intermediate
// drawings have different framing, even where the clothes don't move.
const blink: Frame = [
	1,
	200,
	undefined,
	idle(0, 2, 3, 2).map((cel) => ({ ...cel, detail: "eyes" })),
];
const breeze: Frame = [
	0,
	840,
	undefined,
	[...idle(0, 1, 4), ...idle(570, 1, 0)].map((cel) => ({
		...cel,
		detail: "hem",
	})),
];
const sheepish = (ms: number, cue?: Cue): Frame => [
	3,
	ms,
	cue,
	[...idle(0, 13, 14, 16, 0), ...idle(ms - 200, 16, 14, 13)],
];
const bow = (ms: number, cue?: Cue): Frame => [
	31,
	ms,
	cue,
	[...land(0, 13, 14, 15, 0), ...land(ms - 200, 15, 14, 13)],
];
const touchdown: Frame = [11, 350, undefined, impact(0, 1, 3, 4, 0)];
const rise: Frame = [38, 200, undefined, land(0, 6, 7, 8)];
const dustOff: Frame = [
	28,
	520,
	undefined,
	[...land(0, 9, 10, 0), ...land(350, 11, 12)],
];
const glance: Frame = [2, 400, undefined, idle(0, 5, 7, 8, 0)];
const lookBack: Frame = [0, 325, undefined, idle(0, 8, 7, 5, 0)];
const predict: Frame = [4, 365, undefined, eye(0, 2, 4, 5, 7, 8)];
const point: Frame = [7, 780, undefined, stone(550, 14, 3, 2)];
const startled: Frame = [41, 290, undefined, doze(0, 10, 11, 0)];
const catchStaff: Frame = [15, 330, undefined, doze(75, 13, 14, 16)];
const pullMap: Frame = [32, 250, undefined, map(0, 2, 3, 6)];
const foldMap: Frame = [32, 300, undefined, map(0, 6, 3, 1)];
const hideGift: Frame = [23, 520, undefined, clay(0, 9, 12, 13, 0)];

// Keep dialogue on the narrative beats, independent of fast drawings inside them.
export type CompanionAction =
	| "blink"
	| "inspect"
	| "breeze"
	| "count"
	| "lift"
	| "land"
	| "greet"
	| "hat"
	| "brim"
	| "staff"
	| "wind"
	| "quote"
	| "book"
	| "spell"
	| "rain"
	| "sleep"
	| "wake"
	| "night"
	| "smile"
	| "craft"
	| "farewell"
	| "share"
	| "reply";
export const rudySequences: Record<CompanionAction, Frame[]> = {
	blink: [blink],
	breeze: [breeze],
	inspect: [glance, [2, 630], lookBack, blink],
	count: [
		[12, 580, undefined, idle(0, 5, 6, 0)],
		[43, 1100, undefined, idle(0, 13, 0)],
		sheepish(730),
	],
	// One strong kick, a pause, then a smaller one. The grip itself still
	// follows every pointer movement, even when a pose is held.
	lift: [
		[8, 215, undefined, lift(0, 1, 3, 4)],
		[36, 190, undefined, lift(0, 5, 6)],
		[9, 400, undefined, lift(0, 7, 9, 0)],
		[37, 270, undefined, lift(0, 11, 12, 0)],
		[10, 365, undefined, lift(0, 14, 15, 0)],
		[9, 530, undefined, lift(0, 8, 9, 10, 0)],
		[37, 245, undefined, lift(0, 11, 13, 0)],
		[10, 265, undefined, lift(0, 14, 15)],
		[37, 260, undefined, lift(0, 13, 11, 16)],
		[9, 0],
	],
	land: [touchdown, rise, dustOff, [0, 155], sheepish(735)],
	greet: [
		touchdown,
		rise,
		[28, 245, undefined, land(0, 9, 0, 12)],
		bow(1100, "greet"),
		sheepish(1010),
	],
	hat: [
		predict,
		[5, 1110, "hat"],
		[4, 245, undefined, eye(0, 9, 10, 11)],
		point,
	],
	brim: [
		predict,
		[5, 450, undefined, eye(300, 9, 13)],
		[6, 410, undefined, eye(0, 14, 15, 0)],
		[38, 315, undefined, [...eye(0, 16, 0), ...land(160, 7, 8)]],
		sheepish(1400, "brim"),
	],
	staff: [
		glance,
		[29, 1470, "staff", [...idle(0, 9, 10, 12, 0), ...idle(1250, 12, 10, 9)]],
		[2, 285],
		lookBack,
		blink,
	],
	wind: [
		[38, 260, undefined, land(0, 3, 6, 8)],
		[39, 640, undefined, map(380, 13, 14, 15)],
		[44, 1460, "wind", map(1200, 15, 14, 13)],
		[39, 385, undefined, eye(230, 10, 11)],
		point,
	],
	quote: [
		[38, 260, undefined, land(0, 3, 6, 8)],
		[12, 375, undefined, map(105, 1, 3, 6)],
		[30, 1260, "quote"],
		[43, 535, undefined, idle(0, 13, 0)],
		[30, 985],
		foldMap,
	],
	book: [
		[12, 340, undefined, map(165, 1, 2)],
		[32, 245, undefined, map(0, 3, 6)],
		[13, 595, undefined, map(415, 7, 8)],
		[33, 680, undefined, map(475, 9, 10)],
		[34, 585, "book", map(385, 11, 12)],
		[35, 1050],
		foldMap,
		[7, 810, undefined, [...eye(0, 10, 12, 0), ...stone(590, 14, 3, 2)]],
	],
	spell: [
		[24, 715, undefined, [...stone(0, 1, 3, 4, 0), ...stone(455, 6, 7, 8)]],
		[25, 945, "spell", fire(835, 9, 10)],
		[26, 365, undefined, fire(105, 12, 13)],
		[7, 505, undefined, stone(265, 14, 3, 2)],
		blink,
	],
	rain: [
		[24, 415, undefined, stone(0, 1, 3, 4, 6, 7, 8)],
		[25, 570, undefined, fire(455, 9, 10)],
		[26, 150, undefined, fire(0, 11, 12, 13)],
		[27, 1440, "rain", stone(1260, 15, 16)],
		dustOff,
		sheepish(950),
	],
	sleep: [
		[1, 370, undefined, doze(0, 1, 2, 0)],
		[40, 940, undefined, doze(0, 3, 4, 0)],
		[2, 510, undefined, [...doze(0, 3, 0), ...doze(325, 3, 5)]],
		[40, 655, undefined, doze(295, 6, 7, 8, 9)],
		[14, 0],
	],
	wake: [
		startled,
		catchStaff,
		[42, 1080, "wake", doze(900, 16, 14)],
		sheepish(990),
	],
	night: [
		startled,
		catchStaff,
		[39, 620],
		pullMap,
		[13, 1490, "night"],
		foldMap,
	],
	smile: [bow(675), blink],
	craft: [
		[16, 345, "craft", clay(145, 1, 2)],
		[17, 390, undefined, clay(0, 2, 3, 0, 4)],
		[18, 415, undefined, clay(95, 5, 0, 6)],
		[19, 585, undefined, clay(110, 6, 7, 0)],
		[20, 795, undefined, clay(505, 7, 8, 9)],
		[21, 560, undefined, clay(0, 9, 0)],
		[22, 2250, "reveal"],
	],
	farewell: [
		[23, 875, "farewell", [...clay(0, 9, 12, 0), ...clay(690, 13, 14)]],
		[47, 1400, undefined, map(1215, 2, 1)],
		blink,
	],
	share: [
		hideGift,
		[
			46,
			2020,
			undefined,
			[...clay(0, 13, 15, 10, 11, 16, 0), ...land(1860, 16, 14)],
		],
		bow(600),
		sheepish(650),
	],
	reply: [
		[45, 1760, "reply", map(0, 1, 3, 6, 0)],
		[30, 680, undefined, map(490, 3, 1)],
		bow(725),
	],
};

// Use the absolute start of the action. Late frames skip obsolete drawings
// instead of accumulating timer delays or firing a burst of old gestures.
export function runCompanionClip(
	frames: Frame[],
	paint: (pose: number, cel?: Cel) => void,
	say: (cue: Cue) => void,
	done: () => void,
): () => void {
	const origin = performance.now();
	let timer: number | undefined;
	let raf: number | undefined;
	let beat = 0;
	let offset = 0;
	let paintedBeat = -1;
	let paintedCel = -1;
	let cancelled = false;
	const request = () => {
		if (!cancelled) raf = window.requestAnimationFrame(tick);
	};
	function tick() {
		if (cancelled) return;
		const now = performance.now() - origin;
		while (frames[beat]?.[1] && now >= offset + frames[beat][1]) {
			offset += frames[beat++][1];
		}
		if (beat >= frames.length) return done();
		const [pose, hold, cue, inserts] = frames[beat];
		const age = now - offset;
		let index = -1;
		while (inserts?.[index + 1] && inserts[index + 1].at <= age) index++;
		if (beat !== paintedBeat || index !== paintedCel) {
			paint(pose, inserts?.[index]);
			if (beat !== paintedBeat && cue) say(cue);
			paintedBeat = beat;
			paintedCel = index;
		}
		if (!hold) return;
		const delay = (inserts?.[index + 1]?.at ?? hold) - age;
		// Let long acting holds sleep. Wake just before the next display frame.
		if (!window.requestAnimationFrame) timer = window.setTimeout(tick, delay);
		else if (delay > 60) timer = window.setTimeout(request, delay - 32);
		else request();
	}
	tick();
	return () => {
		cancelled = true;
		clearTimeout(timer);
		if (raf !== undefined) window.cancelAnimationFrame(raf);
	};
}

// A rigid figure can shift its weight between drawings. The stage, hit target
// and speech bubble never change scale or follow the secondary movement.
// [time in ms, horizontal %, vertical %, angle in degrees]
export type WeightKey = [number, number, number, number];
export type WeightShifts = Partial<Record<CompanionAction, WeightKey[]>>;
const landWeight: WeightKey[] = [
	[0, 0, -2.75, -1.6],
	[95, 0, -3.2, -2.1],
	[155, 0, 1.3, 0.8],
	[280, 0, 0, 0],
	[495, 0, -0.7, 0.65],
	[620, 0, 0, 0],
];
const weight: WeightShifts = {
	lift: [
		[0, 0, 0, 0],
		[205, 0, -1.8, -1.5],
		[450, 0, -0.5, 1.7],
		[915, 0, -1, -1.6],
		[1180, 0, -2.5, 1.35],
		[1650, 0, -0.75, -0.95],
		[2080, 0, -1.35, -0.7],
		[2310, 0, -1.9, 0.85],
		[2740, 0, 0, 0],
	],
	land: landWeight,
	greet: [
		...landWeight,
		[795, 0, 0, 0],
		[1040, 0, 0, -2.1],
		[1650, 0, 0, -1.75],
		[1895, 0, 0, 0],
	],
	inspect: [
		[0, 0, 0, 0],
		[375, 0, 0, 1.1],
		[910, 0, 0, 1.4],
		[1355, 0, 0, 0],
	],
	breeze: [
		[0, 0, 0, 0],
		[260, 0, 0, 1.1],
		[590, 0, 0, -0.4],
		[825, 0, 0, 0],
	],
	count: [
		[0, 0, 0, 0],
		[425, 0, 0, -1.1],
		[1130, 0, 0, -0.6],
		[1840, 0, 0, 0.85],
		[2380, 0, 0, 0],
	],
	hat: [
		[0, 0, 0, 0],
		[315, 0, 0, -1.25],
		[520, 0, 0, -0.55],
		[1400, 0, 0, -0.75],
		[1590, 0, 0, 0.85],
		[1750, 0, 0, -1.9],
		[2030, 0, 0, -0.85],
		[2500, 0, 0, 0],
	],
	brim: [
		[0, 0, 0, 0],
		[350, 0, 0, -1],
		[700, 0, 0, -1.55],
		[915, 3.1, -1.8, 4.5],
		[1105, 1.6, -0.5, 2.4],
		[1285, 0, 0.5, -1.3],
		[1540, 0, 0, 0],
	],
	staff: [
		[0, 0, 0, 0],
		[400, 0, 0, 0.8],
		[685, 0, 0, 2],
		[1550, 0, 0, 1.75],
		[2480, 0, 0, 0],
	],
	book: [
		[0, 0, 0, 0],
		[360, 0, 0, -0.95],
		[725, 0, 0, 0.6],
		[1260, 0, 0, -1],
		[1690, 0, 0, -2.15],
		[2190, 0, 0, 1.55],
		[2475, 0, -0.8, 0.5],
		[2840, 0, 0, 0],
		[3670, 0, 0, 1],
		[3960, 0, 0, -1.45],
		[4605, 0, 0, 0],
	],
	spell: [
		[0, 0, 0, 0],
		[380, 0, 0, -1.55],
		[755, 0, 0, 0.65],
		[1270, 0, 0, 1.2],
		[1545, 0, 0, 2.7],
		[1660, -1, 0, -2.85],
		[1850, 0, 0, -0.65],
		[2060, 0, 0, -1.3],
		[2530, 0, 0, 0],
	],
	rain: [
		[0, 0, 0, 0],
		[315, 0, 0, -1.5],
		[875, 0, 0, 2.2],
		[985, -1, 0, -2.6],
		[1135, 1, -1.5, 4.1],
		[1330, 0, 0, -1.4],
		[1640, 0, 0, 0],
	],
	wind: [
		[0, 0, 0, 0],
		[470, 0, 0, -1],
		[925, 0, 0, -2.15],
		[2150, 0, 0, -1.65],
		[2640, 0, 0, 0.65],
		[2820, 0, 0, -1.85],
		[3525, 0, 0, 0],
	],
	quote: [
		[0, 0, 0, 0],
		[715, 0, 0, -1.5],
		[1650, 0, 0, -0.75],
		[2150, 0, 0, 0.5],
		[2670, 0, 0, -1.1],
		[3715, 0, 0, 0],
	],
	sleep: [
		[0, 0, 0, 0],
		[850, 0, 0, 1.45],
		[1275, 0, 0, 2.2],
		[1500, 0, 0, -0.5],
		[2270, 0, 0, 1.55],
		[2475, 0, 0, 0],
	],
	wake: [
		[0, 0, 0, 0],
		[245, 0, 0, 2.7],
		[360, 0, -1.8, -1.8],
		[560, 0, 0.3, 1],
		[880, 0, 0, 0],
	],
	craft: [
		[0, 0, 0, 0],
		[540, 0, 0, -1.1],
		[1050, 0, 0, 0.5],
		[1720, 0, 0, -1.2],
		[2360, 0, 0, -0.7],
		[2730, 0, 0, 0.55],
		[3090, 0, -1.1, -0.2],
		[3540, 0, 0, 0],
		[4510, 0, -0.5, 0],
		[5340, 0, 0, 0],
	],
	share: [
		[0, 0, 0, 0],
		[235, 0, 0, 1.6],
		[520, 0, 0, 0.8],
		[970, 0, 0, -3.1],
		[1880, 0, 0, -2.1],
		[2540, 0, 0, 0],
	],
	farewell: [
		[0, 0, 0, 0],
		[265, 0, 0, 1.55],
		[530, 0, 0, 0.85],
		[950, 0, 0, -1.1],
		[2220, 0, 0, 0],
	],
	reply: [
		[0, 0, 0, 0],
		[415, 0, -1, -1.4],
		[715, 0, 0, -0.65],
		[1190, 0, 0, -1.6],
		[2040, 0, 0, -0.85],
		[2440, 0, 0, 0],
	],
};

export function shiftWeight(
	figure: HTMLElement,
	action: CompanionAction,
	right: boolean,
	shifts: WeightShifts = weight,
): Animation | undefined {
	const keys = shifts[action];
	if (!keys || !figure.animate) return;
	const duration = keys[keys.length - 1][0];
	const direction = right ? -1 : 1;
	return figure.animate(
		keys.map(([ms, x, y, angle]) => ({
			offset: ms / duration,
			easing: "ease-in-out",
			transform: `translate3d(${x * direction}%,${y}%,0) rotate(${angle * direction}deg)`,
		})),
		duration,
	);
}

// Damped pendulum about the grip. Integrating the analytic solution keeps
// inertia consistent on 60/120 Hz displays and after a delayed paint.
export function gripSwing(figure: HTMLElement): {
	push: (dx: number) => void;
	stop: () => void;
} {
	let angle = 0;
	let velocity = 0;
	let last = 0;
	let raf: number | undefined;
	const stop = () => {
		if (raf !== undefined) window.cancelAnimationFrame(raf);
		raf = undefined;
		angle = velocity = 0;
		figure.style.rotate = "";
	};
	const step = (now: number) => {
		const dt = Math.max(0, now - last) / 1000;
		last = now;
		const decay = Math.exp(-8 * dt);
		const cosine = Math.cos(12 * dt);
		const sine = Math.sin(12 * dt);
		const next =
			decay * (angle * cosine + ((velocity + 8 * angle) / 12) * sine);
		velocity =
			decay * (velocity * cosine - ((8 * velocity + 208 * angle) / 12) * sine);
		angle = next;
		if (Math.abs(angle) < 0.015 && Math.abs(velocity) < 0.18) return stop();
		figure.style.rotate = `${(8 * Math.tanh(angle / 8)).toFixed(3)}deg`;
		raf = window.requestAnimationFrame(step);
	};
	return {
		stop,
		push(dx) {
			if (!dx || !window.requestAnimationFrame) return;
			velocity = Math.max(-200, Math.min(200, velocity + dx * 1.55));
			if (raf === undefined) {
				last = performance.now();
				raf = window.requestAnimationFrame(step);
			}
		},
	};
}
