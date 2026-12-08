/** Homepage navigation, cinema parallax, and slide indicator sync. */
export function setupHomeNavigation(): void {
	const trigger = document.getElementById("home-navigation-trigger");
	if (!trigger || trigger.dataset.ready === "true") return;
	trigger.dataset.ready = "true";
	let pointerAtTop = false;
	let requestedOpen = false;
	let frame = 0;

	// Desktop cinema parallax state (strictly opt-in for fine pointers + motion allowed)
	const supportsMatchMedia = typeof window.matchMedia === "function";
	const canParallax = () =>
		supportsMatchMedia &&
		window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
		!window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
		document.body.classList.contains("is-home") &&
		document.body.classList.contains("immersive-home") &&
		["banner", "fullscreen"].includes(
			document.documentElement.dataset.wallpaperMode || "banner",
		);
	let targetX = 0;
	let targetY = 0;
	let currentX = 0;
	let currentY = 0;
	let parallaxFrame = 0;

	const tickParallax = () => {
		parallaxFrame = 0;
		const wallpaper = document.getElementById("wallpaper-wrapper");
		if (!wallpaper || !wallpaper.style?.setProperty) return;
		if (!canParallax() || window.scrollY > (window.innerHeight || 900)) {
			targetX = 0;
			targetY = 0;
		}
		currentX += (targetX - currentX) * 0.08;
		currentY += (targetY - currentY) * 0.08;
		if (
			Math.abs(targetX - currentX) < 0.04 &&
			Math.abs(targetY - currentY) < 0.04
		) {
			currentX = targetX;
			currentY = targetY;
		} else {
			parallaxFrame = requestAnimationFrame(tickParallax);
		}
		wallpaper.style.setProperty("--hero-px", `${currentX.toFixed(2)}px`);
		wallpaper.style.setProperty("--hero-py", `${currentY.toFixed(2)}px`);
	};

	const scheduleParallax = (nx: number, ny: number) => {
		targetX = nx;
		targetY = ny;
		if (!parallaxFrame) parallaxFrame = requestAnimationFrame(tickParallax);
	};

	const syncSlideUi = (index: number, total: number) => {
		if (typeof document.querySelectorAll !== "function") return;
		const safeTotal = Math.max(1, total);
		const safeIndex = Math.max(0, Math.min(safeTotal - 1, index));
		const curText = String(safeIndex + 1).padStart(2, "0");
		const totalText = String(safeTotal).padStart(2, "0");
		document.querySelectorAll("[data-hero-current]").forEach((el) => {
			el.textContent = curText;
		});
		document.querySelectorAll("[data-hero-total]").forEach((el) => {
			el.textContent = totalText;
		});
		document.querySelectorAll<HTMLElement>("[data-hero-goto]").forEach((btn) => {
			const idx = Number(btn.getAttribute("data-hero-goto"));
			const active = idx === safeIndex;
			btn.classList.toggle("is-active", active);
			if (active) btn.setAttribute("aria-current", "true");
			else btn.removeAttribute("aria-current");
			btn.style.display = idx < safeTotal ? "" : "none";
		});
	};

	const hasOpenNavbarPanel = () => {
		const panelIds = [
			"display-setting",
			"nav-menu-panel",
			"music-nav-panel",
			"theme-mode-panel",
			"search-panel",
		];
		const panelOpen = panelIds.some((id) => {
			const el = document.getElementById(id);
			return Boolean(el && !el.classList.contains("float-panel-closed"));
		});
		const updatesDialog = document.getElementById(
			"nav-updates-modal",
		) as HTMLDialogElement | null;
		return panelOpen || Boolean(updatesDialog?.open);
	};

	const homeContext = () =>
		document.body.classList.contains("is-home") &&
		document.body.classList.contains("home-navigation-demand") &&
		["banner", "fullscreen"].includes(
			document.documentElement.dataset.wallpaperMode || "banner",
		);
	const update = () => {
		frame = 0;
		const wrapper = document.getElementById("navbar-wrapper");
		const scrolled = window.scrollY > 0;
		const visible =
			!homeContext() ||
			scrolled ||
			pointerAtTop ||
			requestedOpen ||
			hasOpenNavbarPanel() ||
			Boolean(wrapper?.contains(document.activeElement));
		if (document.body.classList.contains("home-nav-visible") !== visible) {
			document.body.classList.toggle("home-nav-visible", visible);
		}
		const solid = !homeContext() || scrolled;
		if (document.body.classList.contains("home-nav-solid") !== solid) {
			document.body.classList.toggle("home-nav-solid", solid);
		}
		trigger.setAttribute("aria-expanded", String(visible));
		trigger.setAttribute("aria-label", visible ? "收起导航栏" : "显示导航栏");
	};
	const schedule = () => {
		if (!frame) frame = requestAnimationFrame(update);
	};
	window.addEventListener("scroll", schedule, { passive: true });
	window.addEventListener("resize", schedule, { passive: true });
	window.addEventListener("hero:slide-change", (event) => {
		const detail = (event as CustomEvent<{ index?: number; total?: number }>)
			.detail;
		if (!detail || typeof detail.index !== "number") return;
		syncSlideUi(detail.index, detail.total ?? 1);
	});
	window.addEventListener("hero:pause", (event) => {
		const paused = Boolean(
			(event as CustomEvent<{ paused?: boolean }>).detail?.paused,
		);
		document
			.getElementById("wallpaper-wrapper")
			?.classList.toggle("is-hero-paused", paused);
	});
	document.addEventListener(
		"pointermove",
		(event) => {
			if (event.pointerType === "touch") return;
			const topZone = pointerAtTop ? 105 : 68;
			pointerAtTop =
				event.clientY <= topZone ||
				Boolean((event.target as Element)?.closest?.("#top-row"));
			schedule();
			if (
				canParallax() &&
				window.scrollY <= (window.innerHeight || 900) &&
				typeof window.innerWidth === "number" &&
				window.innerWidth > 0 &&
				typeof window.innerHeight === "number" &&
				window.innerHeight > 0
			) {
				const rx = event.clientX / window.innerWidth - 0.5;
				const ry = event.clientY / window.innerHeight - 0.5;
				scheduleParallax(-rx * 16, -ry * 10);
			}
		},
		{ passive: true },
	);
	document.addEventListener("pointerleave", () => {
		pointerAtTop = false;
		schedule();
		if (canParallax()) scheduleParallax(0, 0);
	});
	document.addEventListener("focusin", schedule);
	document.addEventListener("focusout", schedule);
	trigger.addEventListener("click", () => {
		requestedOpen = !requestedOpen;
		update();
	});
	document.addEventListener("click", (event) => {
		const target = event.target instanceof Element ? event.target : null;
		if (!target?.closest("#top-row, #home-navigation-trigger")) {
			requestedOpen = false;
			pointerAtTop = false;
			schedule();
		}
		const copy = target?.closest<HTMLElement>("[data-hero-copy]");
		if (copy?.dataset.heroCopy) {
			const status = document.querySelector(".home-hero-status");
			if (!navigator.clipboard) {
				if (status) status.textContent = "当前浏览器不支持复制";
				return;
			}
			navigator.clipboard
				.writeText(copy.dataset.heroCopy)
				.then(() => {
					if (status) status.textContent = "已复制";
				})
				.catch(() => {
					if (status) status.textContent = "复制失败，请稍后重试";
				});
		}
	});
	document.addEventListener("keydown", (event) => {
		if (event.key !== "Escape" || !homeContext()) return;
		requestedOpen = false;
		pointerAtTop = false;
		if (
			document.getElementById("navbar-wrapper")?.contains(document.activeElement)
		)
			trigger.focus();
		update();
	});
	const syncCurrentSlide = () => {
		const container = document.getElementById("banner-images-container");
		if (!container || typeof container.querySelectorAll !== "function") return;
		const all = Array.from(container.querySelectorAll(".slide-item"));
		if (!all.length) return;
		const isLg = typeof window.innerWidth === "number" ? window.innerWidth >= 1024 : true;
		const visible = all.filter((el) => {
			if (isLg && el.classList.contains("lg:hidden")) return false;
			if (!isLg && el.classList.contains("hidden") && !el.classList.contains("lg:hidden")) return false;
			return true;
		});
		const slides = visible.length ? visible : all;
		const idx = Math.max(0, slides.findIndex((el) => el.classList.contains("active")));
		syncSlideUi(idx, slides.length);
	};
	const reset = () => {
		requestedOpen = false;
		pointerAtTop = false;
		schedule();
		syncCurrentSlide();
		if (canParallax()) scheduleParallax(0, 0);
	};
	const bindSwupReset = () => {
		if (window.swup?.hooks && trigger.dataset.swupResetBound !== "true") {
			trigger.dataset.swupResetBound = "true";
			window.swup.hooks.on("page:view", reset);
		}
	};
	document.addEventListener("swup:contentReplaced", reset);
	document.addEventListener("swup:page:view", reset);
	document.addEventListener("swup:enable", bindSwupReset);
	bindSwupReset();
	new MutationObserver(schedule).observe(document.body, {
		attributes: true,
		attributeFilter: ["class"],
	});
	new MutationObserver(schedule).observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["data-wallpaper-mode"],
	});
	syncCurrentSlide();
	update();
}
