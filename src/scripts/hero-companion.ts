import {
	dragPosition,
	fromPercent,
	limitPosition,
	toPercent,
} from "@/lib/companion-position.mjs";

import {
	type Cel,
	type Cue,
	type Egg,
	type Frame,
	gripSwing,
	type Reel,
	rudySequences,
	runCompanionClip,
	shiftWeight,
} from "./companion-motion";
import { erisAtlas, erisSequences, erisWeight } from "./eris-motion";
import {
	flyLeaf,
	sylphyAtlas,
	sylphySequences,
	sylphyWeight,
} from "./sylphy-motion";

type Point = { x: number; y: number };
type Drag = {
	id: number;
	start: Point;
	origin: Point;
	moved: boolean;
	reading: boolean;
	story?: "playing" | "waiting";
};
// Hold the key poses. Only the small in-between drawings run at full speed.
const roxySequences = {
	blink: [[1, 105]],
	lift: [
		[4, 80],
		[5, 105],
		[6, 0],
	],
	land: [
		[5, 75],
		[4, 85],
		[3, 590],
		[2, 130],
	],
	hat: [
		[4, 80],
		[5, 75],
		[6, 140, "hat"],
		[7, 780],
		[6, 170],
		[4, 95],
		[3, 520],
	],
	brim: [
		[6, 155],
		[7, 1400, "brim"],
		[6, 180],
		[7, 310],
		[4, 175],
		[3, 680],
	],
	wind: [
		[6, 150],
		[7, 410],
		[6, 870, "wind"],
		[5, 150],
		[4, 100],
		[2, 520],
	],
	quote: [
		[4, 150],
		[2, 215],
		[8, 510, "quote"],
		[9, 340],
		[8, 1000],
		[3, 650],
	],
	book: [
		[8, 280],
		[9, 360, "book"],
		[8, 1320],
		[9, 270],
		[8, 620],
		[3, 470],
	],
	rain: [
		[8, 165],
		[9, 145],
		[10, 190],
		[11, 370],
		[2, 220],
		[5, 120],
		[6, 415, "rain"],
		[7, 875],
		[6, 170],
		[4, 190],
		[3, 650],
	],
	spell: [
		[2, 120],
		[8, 420],
		[9, 220],
		[10, 310],
		[11, 1600, "spell"],
		[10, 125],
		[9, 105],
		[8, 185],
		[2, 95],
	],
	sleep: [
		[1, 220],
		[12, 370],
		[13, 650],
		[12, 230],
		[14, 0],
	],
	wake: [
		[15, 345, "wake"],
		[12, 295],
		[1, 110],
		[2, 210],
		[3, 650],
	],
	night: [
		[15, 480],
		[12, 395],
		[8, 940, "night"],
		[9, 330],
		[1, 190],
		[3, 860],
	],
	smile: [[3, 650]],
	// 16–23 are the eight extra poses for each character. The reveal waits for release.
	craft: [
		[16, 460, "craft"],
		[17, 440],
		[18, 550],
		[19, 620],
		[20, 570],
		[21, 530],
		[22, 2250, "reveal"],
	],
	farewell: [
		[23, 2100, "farewell"],
		[3, 590],
	],
	share: [
		[23, 2250],
		[3, 650],
	],
	reply: [
		[2, 460, "reply"],
		[4, 320],
		[3, 1600],
	],
} satisfies Record<string, Frame[]>;

type Action = keyof typeof roxySequences | keyof typeof rudySequences;

function restore(key: string): Point | undefined {
	try {
		const saved = JSON.parse(localStorage.getItem(key) || "null");
		if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) return saved;
	} catch {
		// Storage may be disabled or contain an older setting.
	}
}

class HeroCompanion extends HTMLElement {
	private bindings?: AbortController;
	private receive?: () => boolean;
	private quiet?: () => void;

	connectedCallback() {
		const stage = this.parentElement;
		const button = this.querySelector("button");
		const bubble = this.querySelector<HTMLElement>(".speech");
		const atlas = this.querySelector("img");
		if (!stage || !button || !atlas) return;
		const rudy = this.dataset.actor === "rudy";
		const eris = this.dataset.actor === "eris";
		const sylphy = this.dataset.actor === "sylphy";
		const sheet = sylphy ? sylphyAtlas : eris ? erisAtlas : undefined;
		const shifts = sylphy ? sylphyWeight : eris ? erisWeight : undefined;
		const butterfly =
			sylphy && this.querySelector<HTMLElement>(".leaf-butterfly");
		const interactive = this.dataset.interactive === "true";
		const actions: Partial<Record<Action, Frame[]>> = sylphy
			? sylphySequences
			: eris
				? erisSequences
				: rudy
					? rudySequences
					: roxySequences;
		const idleActions: Action[] = sheet
			? ["blink", "inspect", "blink", "breeze"]
			: rudy
				? ["blink", "inspect", "breeze", "count", "blink"]
				: ["blink"];
		let idleIndex = 0;
		const dragAfter = Number(this.dataset.dragAfter || 0) * 1000;
		const story =
			!sheet && dragAfter > 0
				? this.querySelector<HTMLImageElement>("img.story")
				: null;
		const hasStory = interactive && dragAfter > 0 && !!(sheet || story);
		const eggs: Partial<Record<Egg, string>> = JSON.parse(
			this.dataset.eggs || "{}",
		);
		const enabledActions = new Set(this.dataset.actions?.split(" "));
		const has = (egg: Egg) => enabledActions.has(egg);
		const nextLine = new Map<Cue, number>();
		let lastPreview = "";
		const mobile = matchMedia("(max-width: 767px)");
		const initial = (el: HTMLElement): Point => ({
			x: Number(
				mobile.matches ? (el.dataset.mobileX ?? el.dataset.x) : el.dataset.x,
			),
			y: Number(el.dataset.y),
		});
		// Keep the original key so existing visitors don't lose Roxy's position.
		const prefix = rudy || sheet ? `${this.dataset.actor}.` : "";
		const key = `home.companion.${prefix}xy.${this.dataset.x}.${this.dataset.y}`;
		const sleep = Number(this.dataset.sleep) * 1000;
		const reduced = matchMedia("(prefers-reduced-motion: reduce)");
		const figure =
			(rudy || sheet) && interactive
				? this.querySelector<HTMLElement>(".figure")
				: null;
		const suspension = figure && this.querySelector<HTMLElement>(".suspension");
		const swing = suspension ? gripSwing(suspension) : undefined;
		let weight: Animation | undefined;
		let flight: Animation | undefined;
		let preferred = restore(key);
		let room = { x: 0, y: 0 };
		let placed: Point = { x: 0, y: 0 };
		let drag: Drag | undefined;
		let tap: { x: number; y: number; time: number } | undefined;
		let series:
			| { which: "hat" | "spell"; start: number; count: number }
			| undefined;
		let timer: number | undefined;
		let stopClip: (() => void) | undefined;
		let speechTimer: number | undefined;
		let holdTimer: number | undefined;
		let bookWarmup: number | undefined;
		let dragTimer: number | undefined;
		let visible = false;
		let sleepAt = 0;
		this.bindings = new AbortController();
		const { signal } = this.bindings;

		const peer = () =>
			stage.querySelector<HeroCompanion>(
				rudy
					? 'hero-companion[data-actor="roxy"]'
					: 'hero-companion[data-actor="rudy"]',
			);
		// Follow configured neighbours back to the first seat. Never follow a
		// visitor's drag or use another actor's saved position as the anchor.
		const defaultSeat = () => {
			const row: HTMLElement[] = [this];
			while (row[0].dataset.beside) {
				let previous = row[0].parentElement?.querySelector<HTMLElement>(
					`hero-companion[data-actor="${row[0].dataset.beside}"]`,
				);
				// On phones the preceding character may be switched off independently.
				if (sylphy && row[0] === this && !previous?.offsetWidth) {
					previous = [...stage.querySelectorAll<HTMLElement>("hero-companion")]
						.reverse()
						.find((el) => el !== this && el.offsetWidth);
				}
				if (!previous?.offsetWidth || row.includes(previous)) break;
				row.unshift(previous);
			}
			const first = row[0];
			const seat = fromPercent(initial(first), {
				x: Math.max(0, stage.clientWidth - first.offsetWidth),
				y: Math.max(0, stage.clientHeight - first.offsetHeight),
			});
			let x = seat.x;
			let left = seat.x;
			let right = seat.x + first.offsetWidth;
			for (const actor of row.slice(1)) {
				if (right + actor.offsetWidth <= stage.clientWidth) {
					x = right;
					right += actor.offsetWidth;
				} else {
					left -= actor.offsetWidth;
					x = left;
				}
			}
			return { x, y: seat.y + first.offsetHeight - this.offsetHeight };
		};
		const clearance = rudy ? "--rudy-clearance" : "--roxy-clearance";
		let speechSize: { width: number; height: number } | undefined;
		const alignSpeech = () => {
			if (!bubble?.textContent) return;
			speechSize ??= { width: bubble.offsetWidth, height: bubble.offsetHeight };
			const { width: w, height: h } = speechSize;
			const x = placed.x + (this.offsetWidth - w) / 2;
			const left =
				Math.max(8, Math.min(x, stage.clientWidth - w - 8)) - placed.x;
			const below = placed.y < h + 80 && room.y - placed.y > h + 14;
			bubble.style.left = `${left}px`;
			bubble.style.top = `${below ? this.offsetHeight + 11 : -h - 11}px`;
			bubble.style.setProperty("--tip", `${this.offsetWidth / 2 - left}px`);
			bubble.toggleAttribute("data-below", below);
			// Make room for the conversation before the bubble fades in.
			const liftDock =
				!drag?.moved && mobile.matches && room.y - placed.y <= 48;
			bubble.toggleAttribute("data-lift-dock", liftDock);
			if (liftDock) {
				stage.style?.setProperty(
					clearance,
					`${stage.clientHeight - placed.y + h + 22}px`,
				);
			} else stage.style?.removeProperty(clearance);
		};
		const hush = () => {
			if (!bubble) return;
			clearTimeout(speechTimer);
			stage.style?.removeProperty(clearance);
			bubble.textContent = "";
		};
		this.quiet = hush;
		// Let the reader finish the sentence even after the drawing returns to rest.
		const say = (requested: Cue) => {
			if (!bubble) return;
			let cue = requested;
			let preview = "";
			if (rudy && cue === "hat" && has("foresight")) {
				const detail: { preview?: string } = {};
				const writer = stage.querySelector(
					".home-hero-quote-playing .typewriter",
				);
				writer?.dispatchEvent(new CustomEvent("hero:peek", { detail }));
				if (detail.preview && detail.preview !== lastPreview) {
					lastPreview = preview = detail.preview;
					cue = "foresight";
				}
			}
			const text =
				cue === "hat" || cue === "spell" || cue === "wake"
					? this.dataset[cue]
					: eggs[cue];
			const lines = text
				?.split(/\r?\n/)
				.map((line) => line.trim())
				.filter(Boolean);
			if (!lines?.length) return;
			peer()?.quiet?.();
			const index = nextLine.get(cue) ?? 0;
			const line = preview
				? lines[index].replaceAll("{下句}", () => preview)
				: lines[index];
			nextLine.set(cue, (index + 1) % lines.length);
			bubble.textContent = line;
			speechSize = undefined;
			alignSpeech();
			clearTimeout(speechTimer);
			speechTimer = window.setTimeout(
				hush,
				Math.min(8500, Math.max(3300, 1350 + line.length * 130)),
			);
		};
		const place = (point: Point) => {
			placed = limitPosition(point, room);
			this.style.transform = `translate3d(${placed.x}px,${placed.y}px,0)`;
			alignSpeech();
		};
		const resize = () => {
			if (!this.offsetWidth || !stage.clientWidth || !stage.clientHeight)
				return;
			room = {
				x: Math.max(0, stage.clientWidth - this.offsetWidth),
				y: Math.max(0, stage.clientHeight - this.offsetHeight),
			};
			speechSize = undefined;
			place(
				drag
					? placed
					: preferred
						? fromPercent(preferred, room)
						: defaultSeat(),
			);
		};
		const store = (reset = false) => {
			preferred = reset
				? undefined
				: toPercent(placed, room, preferred ?? initial(this));
			try {
				if (reset) localStorage.removeItem(key);
				else localStorage.setItem(key, JSON.stringify(preferred));
			} catch {
				// Dragging still works with storage disabled.
			}
		};

		// Both characters share one extra sheet, requested only on the first drag.
		const prepareStory = () => {
			if (story?.dataset.src && !story.hasAttribute("src"))
				story.src = story.dataset.src;
		};
		// These optional sheets must never block the first portrait. Decode ahead
		// of a gesture where possible, falling back to its original key poses.
		const reels = new Map<Reel, HTMLImageElement>();
		for (const image of this.querySelectorAll<HTMLImageElement>(
			"img[data-reel]",
		)) {
			reels.set(image.dataset.reel as Reel, image);
		}
		const readiness = new Map<HTMLImageElement, "loading" | "ready">();
		const prepare = (name: Reel) => {
			const image = reels.get(name);
			if (!image?.dataset.src || reduced.matches || readiness.has(image))
				return;
			readiness.set(image, "loading");
			image.src = image.dataset.src;
			image.decode().then(
				() => {
					if (signal.aborted) return;
					if (image.naturalWidth) readiness.set(image, "ready");
					else readiness.delete(image);
				},
				() => readiness.delete(image),
			);
		};
		let warmup: number | undefined;
		const connection = (
			window.navigator as Navigator & { connection?: { saveData?: boolean } }
		)?.connection;
		const warm = () => {
			clearTimeout(warmup);
			if (!reels.size || !visible || document.hidden || reduced.matches) return;
			if (connection?.saveData) return;
			warmup = window.setTimeout(() => {
				prepare("everyday");
				prepare("magic");
			}, 950);
		};
		if (reels.size) {
			const anticipate = () => {
				if (connection?.saveData) return;
				prepare("magic");
				prepare("flight");
			};
			button.addEventListener("pointerenter", anticipate, { signal });
			button.addEventListener("focus", anticipate, { signal });
		}
		let currentReel: HTMLImageElement | undefined;
		let currentCel: Cel | undefined;
		const draw = (pose: number, cel?: Cel) => {
			if (sheet) {
				this.dataset.frame = String(pose);
				const { columns, rows } = sheet;
				const x = (-100 * (pose % columns)) / columns;
				const y = (-100 * Math.floor(pose / columns)) / rows;
				atlas.style.transform = `translate3d(${x}%,${y}%,0)`;
				return;
			}
			currentCel = cel;
			const image = cel && cel.cell >= 0 ? reels.get(cel.reel) : undefined;
			const insert =
				image && readiness.get(image) === "ready" ? image : undefined;
			if (insert !== currentReel) {
				currentReel?.removeAttribute("data-show");
				currentReel = insert;
				if (insert) {
					this.dataset.insert = insert.dataset.reel;
					insert.dataset.show = "true";
				} else delete this.dataset.insert;
			}
			if (insert && cel) {
				insert.dataset.strip = cel.cell < 16 ? "first" : "second";
				insert.style.transform = `translate3d(${-25 * (cel.cell % 4)}%,${-12.5 * Math.floor(cel.cell / 4)}%,0)`;
			}
			const detail = insert && cel?.detail;
			if (detail) this.dataset.detail = detail;
			else if (this.dataset.detail) delete this.dataset.detail;
			const frame = detail ? 0 : pose;
			// The key pose stays underneath so a slow sheet never flashes blank.
			const keepsake = frame >= 16 && frame < 24;
			const showStory = keepsake && !!story?.naturalWidth;
			if (
				this.dataset.frame === String(frame) &&
				!!this.dataset.story === showStory
			)
				return;
			this.dataset.frame = String(frame);
			if (showStory && story) {
				this.dataset.story = "true";
				const cell = frame - 16 + (rudy ? 0 : 8);
				story.style.transform = `translate3d(${-25 * (cell % 4)}%,${-25 * Math.floor(cell / 4)}%,0)`;
				return;
			}
			delete this.dataset.story;
			// A slow or failed image request must never show a blank square.
			// Rudy's ten-row sheet skips the eight cells stored on the shared sheet.
			const base = keepsake
				? (rudy
						? [12, 12, 24, 22, 22, 1, 3, 12]
						: [6, 8, 9, 10, 10, 11, 11, 3])[frame - 16]
				: frame >= 24
					? frame - 8
					: frame;
			if (rudy) {
				// The traveler's last six rows use a brighter palette.
				if (base >= 16) this.dataset.lightSheet = "true";
				else delete this.dataset.lightSheet;
			}
			if (atlas.parentElement?.classList.contains("legacy")) {
				const old = [0, 0, 0, 1, 0, 2, 2, 2, 3, 3, 3, 4, 5, 5, 5, 0][base];
				atlas.style.transform = `translate3d(${(-100 * (old % 3)) / 3}%,${old >= 3 ? -50 : 0}%,0)`;
			} else {
				const row = Math.floor(base / 4);
				atlas.style.transform = `translate3d(${-25 * (base % 4)}%,${(rudy ? -10 : -25) * row}%,0)`;
			}
		};
		story?.addEventListener(
			"load",
			() => {
				const frame = Number(this.dataset.frame);
				if (frame >= 16 && frame < 24) draw(frame, currentCel);
			},
			{ signal },
		);
		const stop = (keepSwing = false) => {
			clearTimeout(timer);
			stopClip?.();
			stopClip = undefined;
			weight?.cancel();
			weight = undefined;
			flight?.cancel();
			flight = undefined;
			if (!keepSwing) swing?.stop();
		};
		const rest = (restart = true) => {
			stop();
			if (!interactive) return;
			this.dataset.pose = "rest";
			delete this.dataset.faceRight;
			draw(0);
			if (!visible || document.hidden || drag) return;
			if (restart)
				sleepAt = sleep ? performance.now() + sleep : Number.POSITIVE_INFINITY;
			const idleIn = reduced.matches
				? Number.POSITIVE_INFINITY
				: 3100 + Math.random() * 3700;
			const sleepIn = sleepAt - performance.now();
			if (Number.isFinite(Math.min(sleepIn, idleIn))) {
				timer = window.setTimeout(
					() =>
						play(
							sleepIn <= idleIn
								? "sleep"
								: idleActions[idleIndex++ % idleActions.length],
						),
					Math.min(sleepIn, idleIn),
				);
			}
		};
		const play = (
			action: Action,
			complete?: () => void,
			listenRight = false,
		) => {
			const frames = actions[action];
			if (!interactive || !frames) return;
			// Keep the last sideways impulse through touchdown. Its pivot stays
			// at the grip while the separate landing motion pivots at the feet.
			stop(this.dataset.pose === "lift" && !drag && !reduced.matches);
			const idle = idleActions.includes(action);
			if (!idle) hush();
			this.dataset.pose = action;
			// Directional reactions face the actual neighbour, even after swapping sides.
			const listener =
				(rudy || sheet) &&
				(action === "share" ||
					action === "reply" ||
					action === "greet" ||
					(sylphy && action === "craft" && has("greet")))
					? nearby()
					: undefined;
			const releasing = action === "farewell" || action === "share";
			// Keep the extended hand on the same side even if the drag crossed
			// another character. Only the butterfly changes course on release.
			if (!sylphy || !releasing) {
				const nearEdge =
					sylphy && action === "craft" && placed.x < this.offsetWidth * 0.6;
				if (listenRight || (listener?.right ?? nearEdge))
					this.dataset.faceRight = "true";
				else delete this.dataset.faceRight;
			}
			const end = complete ?? (() => rest(!idle));
			if (reduced.matches) {
				const last = frames[frames.length - 1];
				const [frame, , cue] =
					action === "craft" || (sheet && !last[1])
						? last
						: sheet
							? frames.reduce((a, b) => (a[1] >= b[1] ? a : b))
							: (frames.find((f) => f[2]) ?? last);
				draw(frame);
				if (cue) say(cue);
				if (frames[frames.length - 1][1])
					timer = window.setTimeout(end, complete ? 2400 : 1600);
			} else {
				if (figure)
					weight = shiftWeight(
						figure,
						action,
						!!this.dataset.faceRight,
						shifts,
					);
				if (butterfly && releasing) {
					flight = flyLeaf(
						butterfly,
						button.getBoundingClientRect(),
						stage.getBoundingClientRect(),
						!!this.dataset.faceRight,
						listener?.other.getBoundingClientRect(),
					);
				}
				for (const [, , , inserts] of frames) {
					for (const cel of inserts ?? []) prepare(cel.reel);
				}
				stopClip = runCompanionClip(frames, draw, say, end);
			}
		};
		this.receive = () => {
			if (
				!interactive ||
				!has("reply") ||
				drag ||
				this.dataset.pose === "craft"
			)
				return false;
			play("reply");
			return true;
		};
		const nearby = () => {
			// Sylphy can tend to the nearest visible friend. The apprentices'
			// gifts and Eris's kitten still have their original recipients.
			const friends = sylphy
				? stage.querySelectorAll<HeroCompanion>("hero-companion")
				: [peer()];
			const a = button.getBoundingClientRect();
			let closest:
				| { other: HeroCompanion; right: boolean; distance: number }
				| undefined;
			for (const other of friends) {
				if (other === this || !other?.offsetWidth) continue;
				const b = other.getBoundingClientRect();
				const dx = b.left + b.width / 2 - a.left - a.width / 2;
				const dy = b.top + b.height / 2 - a.top - a.height / 2;
				const distance = Math.hypot(dx, dy);
				if (
					distance < (a.width + b.width) * 0.82 &&
					(!closest || distance < closest.distance)
				)
					closest = { other, right: dx > 0, distance };
			}
			return closest;
		};
		const putAway = () => {
			if (sheet) return play(has("greet") && nearby() ? "share" : "farewell");
			play(nearby()?.other.receive?.() ? "share" : "farewell");
		};
		const craft = () => {
			tap = series = undefined;
			prepareStory();
			if (drag) drag.story = "playing";
			play("craft", () => {
				if (drag?.story) drag.story = "waiting";
				else putAway();
			});
		};
		const respond = (which: "hat" | "spell" | "staff", listenRight = false) => {
			if (this.dataset.pose === "sleep") {
				series = undefined;
				const hour = new Date().getHours();
				return play(
					(hour >= 23 || hour < 5) && has("night") ? "night" : "wake",
				);
			}
			if (which === "staff") {
				series = undefined;
				return play("staff");
			}
			const special = which === "hat" ? "brim" : "rain";
			const now = performance.now();
			if (
				!series ||
				series.which !== which ||
				now - series.start > (which === "hat" ? 8000 : 20000)
			) {
				series = { which, start: now, count: 0 };
			}
			if (++series.count === 3 && has(special)) {
				series = undefined;
				return play(special);
			}
			play(which, undefined, listenRight);
		};
		const read = () => {
			tap = series = undefined;
			if (drag) drag.reading = true;
			play("book");
		};
		const cancelHold = () => {
			clearTimeout(bookWarmup);
			clearTimeout(holdTimer);
		};
		const land = () => {
			// React to the actual caption at this breakpoint. Never move the visitor's drop.
			if (has("quote")) {
				const quote = stage
					.querySelector(".home-hero-quote")
					?.getBoundingClientRect();
				const box = button.getBoundingClientRect();
				if (
					quote?.width &&
					quote.height &&
					box.right > quote.left &&
					box.left < quote.right &&
					box.bottom > quote.top &&
					box.top < quote.bottom
				)
					return play("quote");
			}
			if (has("wind") && room.y > 0 && placed.y <= room.y * 0.12)
				return play("wind");
			play((rudy || sheet) && has("greet") && nearby() ? "greet" : "land");
		};
		const reset = () => {
			tap = series = undefined;
			store(true);
			resize();
			play("smile");
		};

		// Listen on the window as well as using pointer capture. A click on a moving
		// sprite can end outside the button, and some webviews drop capture early.
		const sample = (e: PointerEvent) => ({ x: e.pageX, y: e.pageY });
		const move = (e: PointerEvent) => {
			if (!drag || drag.id !== e.pointerId) return;
			const point = dragPosition(drag, sample(e), room);
			if (!point) return;
			if (!drag.moved) {
				drag.moved = true;
				cancelHold();
				tap = series = undefined;
				play("lift");
				if (hasStory) {
					prepareStory();
					prepare("journal");
					dragTimer = window.setTimeout(craft, dragAfter);
				}
			}
			if (swing && !drag.story && !reduced.matches)
				swing.push(point.x - placed.x);
			place(point);
		};
		const finish = (up?: PointerEvent) => {
			if (!drag) return;
			cancelHold();
			if (up) move(up);
			clearTimeout(dragTimer);
			const { moved, id, reading, story: phase } = drag;
			drag = undefined;
			delete this.dataset.dragging;
			if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
			if (moved) {
				store();
				// Commit the actual drop immediately. A triggered vignette can finish there.
				if (!up) play("land");
				else if (phase === "waiting") putAway();
				else if (!phase) land();
				else alignSpeech();
			} else if (reading) {
				if (this.dataset.pose === "rest") rest();
			} else if (up) {
				const now = { x: up.clientX, y: up.clientY, time: up.timeStamp };
				if (
					tap &&
					now.time - tap.time < 340 &&
					Math.hypot(now.x - tap.x, now.y - tap.y) < 10
				) {
					reset();
					return;
				}
				tap = now;
				const box = button.getBoundingClientRect();
				if (!interactive) return;
				const x = (now.x - box.left) / box.width;
				const y = (now.y - box.top) / box.height;
				// The sapphire sits to the right of his face. Include the edge for thumbs.
				if (rudy && has("staff") && x >= 0.64 && y <= 0.29) respond("staff");
				else if (sylphy) {
					if (y < 0.45) respond("hat", x >= 0.5);
					else respond("spell");
				} else
					respond(y < (eris ? 0.44 : rudy ? 0.41 : 0.36) ? "hat" : "spell");
			} else rest();
		};
		button.addEventListener(
			"pointerdown",
			(e) => {
				if (!e.isPrimary || e.button !== 0) return;
				// An interrupted OS drag can lose its final up event entirely.
				if (drag) finish();
				e.preventDefault();
				if (this.dataset.pose === "craft") {
					hush();
					rest();
				}
				this.dataset.dragging = "true";
				resize();
				drag = {
					id: e.pointerId,
					moved: false,
					reading: false,
					origin: placed,
					start: sample(e),
				};
				if (has("book") && this.dataset.pose !== "sleep") {
					// Allow half a second to decode the first unfold, without fetching
					// the journal on a quick tap or changing the long-press deadline.
					if (reels.size && !connection?.saveData && !reduced.matches)
						bookWarmup = window.setTimeout(() => prepare("journal"), 200);
					holdTimer = window.setTimeout(read, 700);
				}
				try {
					button.setPointerCapture(e.pointerId);
				} catch {
					// The window listeners still receive in-document movement.
				}
			},
			{ signal },
		);
		const capture = { signal, capture: true };
		window.addEventListener(
			"pointermove",
			(e) => {
				if (drag?.id !== e.pointerId) return;
				if (e.buttons === 0) finish();
				else move(e);
			},
			capture,
		);
		window.addEventListener(
			"pointerup",
			(e) => {
				if (drag?.id === e.pointerId) finish(e);
			},
			capture,
		);
		window.addEventListener(
			"pointercancel",
			(e) => {
				if (drag?.id === e.pointerId) finish();
			},
			capture,
		);
		button.addEventListener(
			"lostpointercapture",
			(e) => {
				if (drag?.id !== e.pointerId) return;
				// Keep following the same pointer on window until release. Capture
				// loss is not an up event and may carry zeroed coordinates.
				if (drag.moved) store();
			},
			{ signal },
		);
		window.addEventListener("blur", () => finish(), { signal });
		window.addEventListener("pagehide", () => finish(), { signal });
		button.addEventListener(
			"click",
			(e) => {
				// Physical taps are handled on release. Keyboard/assistive clicks have no pointer.
				if (e.detail === 0 && !drag && interactive) respond("spell");
			},
			{ signal },
		);
		button.addEventListener(
			"keydown",
			(e) => {
				if (drag || e.ctrlKey || e.metaKey || e.altKey) return;
				tap = undefined;
				const step = e.shiftKey ? 48 : 16;
				const movement: Record<string, Point> = {
					ArrowLeft: { x: -step, y: 0 },
					ArrowRight: { x: step, y: 0 },
					ArrowUp: { x: 0, y: -step },
					ArrowDown: { x: 0, y: step },
				};
				if (e.key === "Home") reset();
				else if (e.key === "Escape") {
					hush();
					rest();
				} else if (e.key.toLowerCase() === "b" && has("book") && !e.repeat)
					read();
				else if (e.key.toLowerCase() === "g" && hasStory && !e.repeat) craft();
				else if (e.key.toLowerCase() === "h" && interactive && !e.repeat)
					respond("hat");
				else if (
					e.key.toLowerCase() === "s" &&
					rudy &&
					has("staff") &&
					!e.repeat
				)
					respond("staff");
				else if (Object.hasOwn(movement, e.key)) {
					series = undefined;
					const delta = movement[e.key];
					place({ x: placed.x + delta.x, y: placed.y + delta.y });
					store();
					if (!e.repeat) land();
					else play("smile");
				} else return;
				e.preventDefault();
			},
			{ signal },
		);

		const observer = new ResizeObserver(resize);
		observer.observe(this);
		observer.observe(stage);
		const visibility = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			warm();
			if (!visible) {
				finish();
				hush();
			}
			if (!drag) rest();
		});
		visibility.observe(this);
		document.addEventListener(
			"visibilitychange",
			() => {
				warm();
				if (document.hidden) {
					finish();
					hush();
				}
				rest();
			},
			{ signal },
		);
		reduced.addEventListener(
			"change",
			() => {
				warm();
				if (drag?.story) craft();
				else if (drag?.moved) play("lift");
				else if (!drag) rest();
			},
			{ signal },
		);
		signal.addEventListener("abort", () => {
			if (drag?.moved) store();
			this.receive = undefined;
			this.quiet = undefined;
			delete this.dataset.dragging;
			observer.disconnect();
			visibility.disconnect();
			stop();
			clearTimeout(warmup);
			currentReel?.removeAttribute("data-show");
			delete this.dataset.insert;
			delete this.dataset.detail;
			delete this.dataset.lightSheet;
			cancelHold();
			clearTimeout(dragTimer);
			hush();
		});
		resize();
	}

	disconnectedCallback() {
		this.bindings?.abort();
	}
}

if (!customElements.get("hero-companion"))
	customElements.define("hero-companion", HeroCompanion);
