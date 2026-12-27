import type {
	CompanionAction,
	Frame,
	WeightKey,
	WeightShifts,
} from "./companion-motion";

export const sylphyAtlas = { columns: 8, rows: 12 } as const;

// Six 16-cell passages. The action names are the shared input slots, so
// keyboard, touch and the CMS can drive completely different choreography.
const restoreFlower: Frame[] = [
	[16, 190],
	[17, 133],
	[18, 300],
	[19, 133],
	[20, 215],
	[21, 350],
	[22, 166],
	[23, 117],
	[24, 166],
	[25, 300],
	[26, 284],
];
const turn: Frame[] = [
	[40, 116],
	[41, 100],
	[42, 84],
	[43, 67],
	[44, 67],
	[45, 84],
	[46, 150],
	[47, 420],
];
const hover: Frame[] = [
	[37, 280],
	[38, 625],
	[39, 200],
];
const release: Frame[] = [
	[76, 334],
	[78, 466],
	[77, 550],
];
const releaseMs = release.reduce((sum, [, ms]) => sum + ms, 0);

export const sylphySequences: Record<
	Exclude<CompanionAction, "staff" | "quote" | "night" | "count" | "reply">,
	Frame[]
> = {
	blink: [[1, 117]],
	inspect: [
		[2, 240],
		[3, 480],
		[2, 150],
	],
	breeze: [
		[80, 200],
		[81, 285],
		[82, 520],
		[83, 330],
		[15, 200],
	],
	smile: [
		[15, 215],
		[14, 400],
		[15, 220],
	],
	// Her ear is awake before she is.
	sleep: [
		[84, 500],
		[85, 320],
		[86, 420],
		[87, 0],
	],
	wake: [
		[88, 340],
		[89, 180],
		[90, 390],
		[89, 160],
		[91, 420],
	],

	hat: [
		[2, 130],
		[3, 166],
		[4, 110],
		[5, 240],
		[6, 520],
		[5, 150],
		[7, 350],
		[4, 125],
	],
	brim: [
		[9, 225],
		[10, 215],
		[11, 117],
		[12, 530],
		[13, 315],
		[12, 185],
		[11, 116],
		[14, 415],
		[8, 300],
	],
	spell: [...restoreFlower, [27, 680], [26, 183], [15, 250]],
	rain: [
		...restoreFlower,
		[28, 335],
		[29, 185],
		[30, 217],
		[31, 940],
		[30, 167],
		[29, 150],
		[28, 167],
		[15, 300],
	],
	// The small pause after adjusting the glasses separates the shy glance
	// from the sudden step into Fitz's watchful stance.
	book: [
		[48, 160],
		[49, 200],
		[50, 150],
		[51, 100],
		[52, 167],
		[53, 117],
		[54, 100],
		[55, 150],
		[56, 300],
		[57, 300],
		[58, 100],
		[59, 83],
		[60, 680],
		[57, 130],
		[61, 300],
		[62, 250],
		[63, 200],
	],
	lift: [
		[32, 67],
		[33, 100],
		[34, 100],
		[35, 150],
		[36, 184],
		[37, 215],
		[38, 375],
		[39, 0],
	],
	land: turn,
	wind: [...hover, ...turn],
	greet: [...turn, [92, 245], [93, 234], [94, 750], [93, 200], [95, 420]],
	// The last drawing waits for release. A new drag can interrupt the
	// flight, but never changes the coordinates that were saved on drop.
	craft: [
		[64, 180],
		[65, 200],
		[66, 215],
		[67, 167],
		[68, 166],
		[69, 365],
		[70, 150],
		[71, 220],
		[72, 150],
		[73, 100],
		[74, 225],
		[73, 115],
		[75, 600],
	],
	farewell: [...release, [79, 450]],
	share: [...release, [95, 525]],
};

const landing: WeightKey[] = [
	[0, 0, -2.5, 0],
	[190, -1.1, 0, -1.6],
	[350, 0, 0, 0],
	[560, 1.2, 0, 1.4],
	[812, 0, 0, 0],
];
const floatMs = hover.reduce((sum, [, ms]) => sum + ms, 0);
export const sylphyWeight: WeightShifts = {
	hat: [
		[0, 0, 0, 0],
		[365, 0, 0, -0.8],
		[780, 0, 0, -2.4],
		[1240, 0, 0, -1.4],
		[1710, 0, 0, 0],
	],
	lift: [
		[0, 0, 0, 0],
		[190, 0, -0.4, 0],
		[540, 0, -4, 1.2],
		[900, 0, -2.6, -0.8],
		[1190, 0, 0, 0],
	],
	land: landing,
	wind: [
		[0, 0, 0, 0],
		[450, 0.75, -3.5, 2.3],
		...landing.map(
			([ms, x, y, angle]): WeightKey => [ms + floatMs, x, y, angle],
		),
	],
	greet: [...landing, [1250, 0, 0, 0], [1680, -1, 0, -1.6], [2470, 0, 0, 0]],
	book: [
		[0, 0, 0, 0],
		[1680, 0, 0, 0],
		[1830, 0, 0, 1],
		[1930, -2, 0, -2],
		[2210, -0.8, 0, -0.5],
		[2570, 0, 0, 0],
	],
};

// The winged leaf detaches from the fingertip in cell 76. Its own element
// can cross the portrait clip without changing the size of the button.
export function flyLeaf(
	leaf: HTMLElement,
	actor: DOMRect,
	stage: DOMRect,
	right: boolean,
	friend?: DOMRect,
): Animation | undefined {
	if (!leaf.animate) return;
	const size = actor.width;
	const direction = right ? 1 : -1;
	const startX = size * (right ? 0.78 : 0.22);
	const startY = size * 0.36;
	const left = actor.left - stage.left;
	const top = actor.top - stage.top;
	const nearEdge = (right ? stage.width - left - size : left) < size * 0.6;
	const endX = friend
		? friend.left - actor.left + friend.width / 2
		: startX + direction * size * (nearEdge ? -1.28 : 0.72);
	const endY = friend
		? friend.top - actor.top + friend.height * 0.09
		: startY - size * 0.92;
	// If she has passed the recipient, arc above her hair instead of
	// crossing her eyes. At the banner edge, take the open side.
	const across = direction * (endX - startX) < 0;
	const clearance = across ? Math.max(0.4, (endY - startY) / size + 0.45) : 0;
	const inset = size * 0.12;
	const clamp = (v: number, span: number) =>
		Math.min(span - inset, Math.max(inset, v));
	const at = (
		offset: number,
		t: number,
		lift: number,
		tilt: number,
		opacity = 1,
	): Keyframe => {
		const x = startX + (endX - startX) * t;
		const y = startY + (endY - startY) * t - size * lift;
		const dx = clamp(left + x, stage.width) - left;
		const dy = clamp(top + y, stage.height) - top;
		return {
			offset,
			opacity,
			transform: `translate3d(${dx}px,${dy}px,0) translate(-50%,-50%) rotate(${tilt * direction}deg)`,
			easing: "ease-in-out",
		};
	};
	return leaf.animate(
		[
			at(0, 0, 0, 0),
			at(0.25, across ? 0.12 : 0.28, 0.25 + clearance * 0.7, 28),
			at(0.47, 0.55, 0.16 + clearance, -6),
			at(0.68, 0.93, 0.18, 17),
			at(0.82, 1, 0, 0),
			at(0.93, 1, 0.015, -9),
			at(1, 1, 0.05, 0, 0),
		],
		releaseMs,
	);
}
