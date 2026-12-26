import {
	dragPosition,
	fromPercent,
	limitPosition,
	toPercent,
} from "@/lib/companion-position.mjs";

type Point = { x: number; y: number };
type Drag = {
	id: number;
	start: Point;
	origin: Point;
	moved: boolean;
	reading: boolean;
};
type Egg = "brim" | "rain" | "book" | "quote" | "wind" | "night";
type Cue = "hat" | "spell" | "wake" | Egg;
type Frame = [index: number, holdMs: number, cue?: Cue];

// Hold the key poses. Only the small in-between drawings run at full speed.
const sequences = {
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
} satisfies Record<string, Frame[]>;

function restore(key: string, fallback: Point): Point {
	try {
		const saved = JSON.parse(localStorage.getItem(key) || "null");
		if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) return saved;
	} catch {
		// Storage may be disabled or contain an older setting.
	}
	return fallback;
}

class HeroCompanion extends HTMLElement {
	private bindings?: AbortController;

	connectedCallback() {
		const stage = this.parentElement;
		const button = this.querySelector("button");
		const bubble = this.querySelector<HTMLElement>(".speech");
		const atlas = this.querySelector("img");
		if (!stage || !button || !bubble || !atlas) return;
		const interactive = this.dataset.interactive === "true";
		const eggs: Partial<Record<Egg, string>> = JSON.parse(
			this.dataset.eggs || "{}",
		);
		const has = (egg: Egg) => Boolean(eggs[egg]?.trim());
		const nextLine = new Map<Cue, number>();
		const initial = { x: Number(this.dataset.x), y: Number(this.dataset.y) };
		const key = `home.companion.xy.${initial.x}.${initial.y}`;
		const sleep = Number(this.dataset.sleep) * 1000;
		const reduced = matchMedia("(prefers-reduced-motion: reduce)");
		let preferred = restore(key, initial);
		let room = { x: 0, y: 0 };
		let placed: Point = { x: 0, y: 0 };
		let drag: Drag | undefined;
		let tap: { x: number; y: number; time: number } | undefined;
		let series:
			| { which: "hat" | "spell"; start: number; count: number }
			| undefined;
		let timer: number | undefined;
		let speechTimer: number | undefined;
		let holdTimer: number | undefined;
		let visible = false;
		let sleepAt = 0;
		this.bindings = new AbortController();
		const { signal } = this.bindings;

		const alignSpeech = () => {
			if (!bubble.textContent) return;
			const w = bubble.offsetWidth;
			const h = bubble.offsetHeight;
			const x = placed.x + (this.offsetWidth - w) / 2;
			const left =
				Math.max(8, Math.min(x, stage.clientWidth - w - 8)) - placed.x;
			const below = placed.y < h + 14;
			bubble.style.left = `${left}px`;
			bubble.style.top = `${below ? this.offsetHeight + 11 : -h - 11}px`;
			bubble.style.setProperty("--tip", `${this.offsetWidth / 2 - left}px`);
			bubble.toggleAttribute("data-below", below);
		};
		const hush = () => {
			clearTimeout(speechTimer);
			bubble.textContent = "";
		};
		// Let the reader finish the sentence even after the drawing returns to rest.
		const say = (cue: Cue) => {
			const text =
				cue === "hat" || cue === "spell" || cue === "wake"
					? this.dataset[cue]
					: eggs[cue];
			const lines = text
				?.split(/\r?\n/)
				.map((line) => line.trim())
				.filter(Boolean);
			if (!lines?.length) return;
			const index = nextLine.get(cue) ?? 0;
			const line = lines[index];
			nextLine.set(cue, (index + 1) % lines.length);
			bubble.textContent = line;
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
		};
		const resize = () => {
			if (!this.offsetWidth || !stage.clientWidth || !stage.clientHeight)
				return;
			room = {
				x: Math.max(0, stage.clientWidth - this.offsetWidth),
				y: Math.max(0, stage.clientHeight - this.offsetHeight),
			};
			place(drag ? placed : fromPercent(preferred, room));
			alignSpeech();
		};
		const store = (reset = false) => {
			preferred = reset ? initial : toPercent(placed, room, preferred);
			try {
				if (reset) localStorage.removeItem(key);
				else localStorage.setItem(key, JSON.stringify(preferred));
			} catch {
				// Dragging still works with storage disabled.
			}
		};

		const draw = (frame: number) => {
			this.dataset.frame = String(frame);
			if (atlas.parentElement?.classList.contains("legacy")) {
				const old = [0, 0, 0, 1, 0, 2, 2, 2, 3, 3, 3, 4, 5, 5, 5, 0][frame];
				atlas.style.transform = `translate3d(${(-100 * (old % 3)) / 3}%,${old >= 3 ? -50 : 0}%,0)`;
			} else {
				atlas.style.transform = `translate3d(${-25 * (frame % 4)}%,${-25 * Math.floor(frame / 4)}%,0)`;
			}
		};
		const rest = (restart = true) => {
			clearTimeout(timer);
			if (!interactive) return;
			this.dataset.pose = "rest";
			draw(0);
			if (!visible || document.hidden || drag) return;
			if (restart)
				sleepAt = sleep ? performance.now() + sleep : Number.POSITIVE_INFINITY;
			const blinkIn = reduced.matches
				? Number.POSITIVE_INFINITY
				: 3100 + Math.random() * 3700;
			const sleepIn = sleepAt - performance.now();
			if (Number.isFinite(Math.min(sleepIn, blinkIn))) {
				timer = window.setTimeout(
					() => play(sleepIn <= blinkIn ? "sleep" : "blink"),
					Math.min(sleepIn, blinkIn),
				);
			}
		};
		const play = (action: keyof typeof sequences) => {
			if (!interactive) return;
			clearTimeout(timer);
			if (action !== "blink") hush();
			this.dataset.pose = action;
			const frames: Frame[] = sequences[action];
			const step = (i: number) => {
				if (i === frames.length) return rest(action !== "blink");
				const [frame, duration, cue] = frames[i];
				draw(frame);
				if (cue) say(cue);
				if (duration) timer = window.setTimeout(() => step(i + 1), duration);
			};
			if (reduced.matches) {
				const [frame, , cue] =
					frames.find((f) => f[2]) ?? frames[frames.length - 1];
				draw(frame);
				if (cue) say(cue);
				if (frames[frames.length - 1][1]) timer = window.setTimeout(rest, 1600);
			} else step(0);
		};
		const respond = (which: "hat" | "spell") => {
			if (this.dataset.pose === "sleep") {
				series = undefined;
				const hour = new Date().getHours();
				return play(
					(hour >= 23 || hour < 5) && has("night") ? "night" : "wake",
				);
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
			play(which);
		};
		const read = () => {
			tap = series = undefined;
			if (drag) drag.reading = true;
			play("book");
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
			play(
				has("wind") && room.y > 0 && placed.y <= room.y * 0.12
					? "wind"
					: "land",
			);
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
				clearTimeout(holdTimer);
				tap = series = undefined;
				play("lift");
			}
			place(point);
		};
		const finish = (up?: PointerEvent) => {
			if (!drag) return;
			clearTimeout(holdTimer);
			if (up) move(up);
			const { moved, id, reading } = drag;
			drag = undefined;
			if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
			if (moved) {
				store();
				if (up) land();
				else play("land");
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
				if (interactive)
					respond(now.y < box.top + box.height * 0.36 ? "hat" : "spell");
			} else rest();
		};
		button.addEventListener(
			"pointerdown",
			(e) => {
				if (!e.isPrimary || e.button !== 0) return;
				// An interrupted OS drag can lose its final up event entirely.
				if (drag) finish();
				e.preventDefault();
				resize();
				drag = {
					id: e.pointerId,
					moved: false,
					reading: false,
					origin: placed,
					start: sample(e),
				};
				if (has("book") && this.dataset.pose !== "sleep")
					holdTimer = window.setTimeout(read, 700);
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
				else if (e.key.toLowerCase() === "h" && interactive && !e.repeat)
					respond("hat");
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
			if (!visible) hush();
			if (!drag) rest();
		});
		visibility.observe(this);
		document.addEventListener(
			"visibilitychange",
			() => {
				if (document.hidden) {
					finish();
					hush();
				}
				rest();
			},
			{ signal },
		);
		reduced.addEventListener("change", () => rest(), { signal });
		signal.addEventListener("abort", () => {
			if (drag?.moved) store();
			observer.disconnect();
			visibility.disconnect();
			clearTimeout(timer);
			clearTimeout(holdTimer);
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
