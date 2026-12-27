import type {
	CompanionAction,
	Frame,
	WeightKey,
	WeightShifts,
} from "./companion-motion";

// The last row continues the sliding stop, keeping the other poses in place.
export const erisAtlas = { columns: 8, rows: 11 } as const;

// Keep the draw and the recovery readable on either side of the quick cut.
const drawSword: Frame[] = [
	[16, 100],
	[17, 100],
	[18, 185],
	[19, 130],
	[20, 84],
	[21, 125],
];
const cut: Frame[] = [
	[22, 100],
	[23, 185],
	[24, 50],
	[25, 67],
	[26, 183],
];
const sheathe: Frame[] = [
	[27, 150],
	[28, 150],
	[29, 116],
	[30, 100],
	[31, 425],
	[16, 100],
];
// Catch the scabbard in midair, land on the leading boot, then let the
// trailing leg slide out. Hold the guard while the cloak catches up.
const slideStop: Frame[] = [
	[40, 67],
	[41, 67],
	[42, 50],
	[43, 67],
	[44, 67],
	[45, 67],
	[46, 84],
	[80, 225],
	[81, 100],
	[82, 84],
	[83, 84],
	[84, 84],
];
const ridingWind: Frame[] = [
	[37, 235],
	[39, 350],
	[36, 450],
];
const hideKitten: Frame[] = [
	[60, 134],
	[61, 450],
	[62, 240],
	[63, 740],
];

export const erisSequences: Record<
	Exclude<CompanionAction, "staff" | "quote" | "night" | "count" | "reply">,
	Frame[]
> = {
	blink: [[1, 125]],
	inspect: [
		[3, 320],
		[4, 575],
		[3, 183],
		[2, 116],
	],
	breeze: [
		[5, 375],
		[3, 165],
		[2, 100],
	],
	sleep: [
		[64, 650],
		[65, 480],
		[64, 280],
		[65, 600],
		[66, 0],
	],
	wake: [
		[67, 230],
		[6, 150],
		[68, 280],
		[7, 420],
		[14, 460],
	],
	smile: [
		[8, 350],
		[15, 400],
		[47, 480],
	],

	hat: [
		[5, 160],
		[6, 190],
		[9, 95],
		[10, 250],
		[11, 365],
		[9, 125],
		[12, 380],
		[13, 180],
		[7, 460],
	],
	// Three taps on the ears. One quick look around before trying the pose.
	brim: [
		[7, 220],
		[4, 310],
		[76, 285],
		[77, 175],
		[78, 430],
		[77, 150],
		[78, 355],
		[76, 130],
		[79, 590],
		[63, 540],
	],
	book: [
		[16, 115],
		[72, 460],
		[73, 320],
		[74, 145],
		[73, 200],
		[74, 160],
		[75, 760],
		[15, 410],
	],
	spell: [...drawSword, ...cut, ...sheathe],
	rain: [
		...drawSword,
		...cut,
		[27, 120],
		[23, 115],
		[24, 50],
		[25, 67],
		[26, 250],
		...sheathe,
		[47, 590],
	],
	lift: [
		[32, 84],
		[33, 84],
		[34, 67],
		[35, 100],
		[36, 270],
		[37, 180],
		[39, 155],
		[38, 180],
		[39, 0],
	],
	land: [...slideStop, [85, 134], [86, 167], [87, 480]],
	wind: [...ridingWind, ...slideStop, [85, 134], [8, 550]],
	greet: [...slideStop, [68, 120], [69, 100], [70, 780], [71, 530], [63, 490]],

	// Stay cheek to cheek while held. On release, check where Rudy is now.
	craft: [
		[48, 175],
		[49, 165],
		[50, 265],
		[51, 300],
		[52, 130],
		[53, 155],
		[54, 420],
		[55, 310],
		[56, 230],
		[57, 870],
	],
	farewell: [
		[56, 200],
		[58, 665],
		[54, 320],
		[52, 184],
		[51, 166],
		[50, 180],
		[49, 115],
		[15, 460],
	],
	share: [[59, 330], ...hideKitten],
};

// Rigid motion only. The pivot is at her soles, or the grip during a drag.
const swordWeight: WeightKey[] = [
	[0, 0, 0, 0],
	[375, 0, 0, 1.2],
	[510, 0, 0.6, -1],
	[720, 0, 0, 0],
	[965, 0, -0.6, 2.1],
	[1060, -1.5, 0, -2.2],
	[1250, 0, 0, -0.8],
	[1390, 0, 0, 0],
];
// Once the sole touches down the drawings supply the knee bend. No bounce
// or movement of the actual drop target.
const braking: WeightKey[] = [
	[0, 0, 0, 0],
	[120, 1.3, 0, 0.9],
	[245, 0, 0, 0],
	[418, -1.4, 0, -0.65],
	[685, -1.2, 0, -0.35],
	[1020, 0, 0, 0],
];
const windLead = ridingWind.reduce((duration, [, hold]) => duration + hold, 0);
export const erisWeight: WeightShifts = {
	spell: swordWeight,
	rain: [
		...swordWeight,
		[1515, 0, -0.6, 2],
		[1600, -1.8, 0, -2.4],
		[1900, 0, 0, 0],
	],
	lift: [
		[0, 0, 0, 0],
		[180, 0, 0, -0.7],
		[300, 0, -3, 0],
		[625, 0, -1.2, 2],
		[950, 0, -2.3, -2],
		[1250, 0, 0, 0],
	],
	land: braking,
	wind: [
		[0, 0, 0, 0],
		...braking.map(
			([ms, x, y, angle]): WeightKey => [ms + windLead, x, y, angle],
		),
	],
	greet: [...braking, [1310, -1, 0, -1.2], [2070, 0, 0, 0]],
	hat: [
		[0, 0, 0, 0],
		[235, 0, 0, -2],
		[600, 0, 0, 0],
		[1260, 0, 0, 1.4],
		[1550, 0, 0, 0],
	],
	brim: [
		[0, 0, 0, 0],
		[815, 0, 0, 0],
		[1180, 0, -1.1, 2.6],
		[1740, 0, -1.1, -2.6],
		[1990, 0, 0, 0],
	],
	craft: [
		[0, 0, 0, 0],
		[980, 0, 0, -1],
		[1580, 0, 0, 0],
		[2450, 0, -0.75, -2],
		[3020, 0, 0, 0],
	],
};
