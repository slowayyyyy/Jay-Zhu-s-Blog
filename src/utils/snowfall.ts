import type { FallingConfig } from "@/types/effectsConfig";

type SnowMode = "snow" | "drift";
type Flake = {
	x: number;
	y: number;
	phase: number;
	depth: number;
	radius: number;
	speed: number;
	opacity: number;
};

export function snowCount(
	width: number,
	height: number,
	density: number,
): number {
	const area = width * height;
	if (area <= 0) return 0;
	return Math.min(
		width < 768 ? 84 : 320,
		Math.max(12, Math.round((area * density) / 6800)),
	);
}

// A few nearby flakes go out of focus. Most stay small and further back.
function spawn(width: number, height: number, windy: boolean): Flake {
	const depth = windy ? Math.random() ** 1.65 : Math.random();
	return {
		x: Math.random() * width,
		y: Math.random() * height,
		phase: Math.random() * 2 * Math.PI,
		depth,
		radius: windy ? 1.25 + 11.5 * depth ** 4 : 1.1 + 3.65 * depth,
		speed:
			(windy ? 16 + 49 * depth : 20 + 31 * depth) * (0.8 + Math.random() * 0.4),
		opacity:
			windy && depth > 0.78
				? 0.3 + Math.random() * 0.31
				: 0.42 + Math.random() * 0.53,
	};
}

// Cache the two kernels once. No gradients, filter passes or DOM writes per frame.
function snowSprite(soft: boolean) {
	const tile = document.createElement("canvas");
	tile.width = tile.height = 48;
	const ctx = tile.getContext("2d");
	if (!ctx) return tile;
	const gradient = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
	gradient.addColorStop(0, "#fff");
	gradient.addColorStop(soft ? 0.18 : 0.6, soft ? "#fcfdffd0" : "#fffffff5");
	gradient.addColorStop(soft ? 0.52 : 0.78, soft ? "#e8f3ff64" : "#f1faffbe");
	gradient.addColorStop(1, "#cce4ff00");
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, 48, 48);
	return tile;
}

export function startSnow(
	host: HTMLElement,
	mode: SnowMode,
	config: FallingConfig,
): () => void {
	const canvas = document.createElement("canvas");
	const ctx = canvas.getContext("2d");
	if (!ctx) return () => {};
	const hero = host !== document.body;
	const windy = mode === "drift";
	canvas.setAttribute("aria-hidden", "true");
	canvas.id = "canvas_snow";
	canvas.dataset.snow = mode;
	Object.assign(canvas.style, {
		position: hero ? "absolute" : "fixed",
		inset: "0",
		width: "100%",
		height: "100%",
		zIndex: hero ? "14" : "70",
		pointerEvents: "none",
	});
	host.appendChild(canvas);
	const sharp = snowSprite(false);
	const soft = snowSprite(true);
	let width = 0;
	let height = 0;
	const flakes: Flake[] = [];
	const resize = () => {
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		if (!w || !h) return;
		// Cap the backing surface on retina displays and ultra-wide monitors.
		const ratio = Math.min(
			window.devicePixelRatio || 1,
			2,
			Math.sqrt(3600000 / (w * h)),
		);
		canvas.width = Math.round(w * ratio);
		canvas.height = Math.round(h * ratio);
		ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
		for (const f of flakes) {
			f.x *= w / width;
			f.y *= h / height;
		}
		width = w;
		height = h;
		const count = snowCount(w, h, config.density * (windy ? 1.25 : 1));
		while (flakes.length < count) flakes.push(spawn(w, h, windy));
		flakes.length = count;
	};

	let frame = 0;
	let last = 0;
	let elapsed = 0;
	let stopped = false;
	const draw = (now: number) => {
		if (stopped || !canvas.isConnected) return;
		const dt = last ? Math.min((now - last) / 1000, 0.05) * config.speed : 0;
		last = now;
		elapsed += dt;
		const wind = windy
			? -19 + 18 * Math.sin(elapsed * 0.39) + 9 * Math.sin(elapsed * 0.87)
			: -2 + 3 * Math.sin(elapsed * 0.32);
		ctx.clearRect(0, 0, width, height);
		for (const f of flakes) {
			const sway = Math.sin(f.phase + elapsed * (0.6 + f.depth * 0.65));
			f.x += (wind * (0.6 + f.depth) + sway * (windy ? 13 : 7)) * dt;
			f.y += f.speed * dt;
			const r = f.radius;
			if (f.y > height + r) {
				f.y = -r;
				f.x = Math.random() * width;
			}
			if (f.x < -r) f.x += width + 2 * r;
			if (f.x > width + r) f.x -= width + 2 * r;
			ctx.globalAlpha = f.opacity * (0.91 + 0.09 * sway) * (hero ? 1 : 0.64);
			ctx.drawImage(
				windy && f.depth > 0.78 ? soft : sharp,
				f.x - r,
				f.y - r,
				2 * r,
				2 * r,
			);
		}
		frame = requestAnimationFrame(draw);
	};

	resize();
	const sizes = new ResizeObserver(resize);
	sizes.observe(canvas);
	const visibility = new IntersectionObserver(([entry]) => {
		cancelAnimationFrame(frame);
		last = 0;
		if (!stopped && entry.isIntersecting) frame = requestAnimationFrame(draw);
	});
	visibility.observe(canvas);
	return () => {
		stopped = true;
		cancelAnimationFrame(frame);
		sizes.disconnect();
		visibility.disconnect();
		canvas.remove();
	};
}
