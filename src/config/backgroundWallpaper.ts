import type { BackgroundWallpaperConfig } from "@/types/backgroundWallpaper";
import homeBanner from "../data/home-banner.json";
import siteAppearance from "../data/site-appearance.json";

const desktopWallpaperImages = homeBanner.visuals.desktopWallpapers;
const mobileWallpaperImages = homeBanner.visuals.mobileWallpapers;
const headlineQuotes = (homeBanner.home.momentQuotes || [])
	.map((quote) => quote.trim())
	.filter(Boolean);

const wallpaper = homeBanner.wallpaper;
const hero = homeBanner.hero;
const theme = siteAppearance.theme;

export const backgroundWallpaper: BackgroundWallpaperConfig = {
	mode: (["banner", "fullscreen", "overlay", "none"].includes(wallpaper.mode)
		? wallpaper.mode
		: "banner") as BackgroundWallpaperConfig["mode"],
	switchable: wallpaper.switchable !== false,
	playerEnable: Boolean(homeBanner.visuals.backgroundVideo?.trim()),
	src: {
		desktop: desktopWallpaperImages,
		mobile: mobileWallpaperImages,
		playerUrl: homeBanner.visuals.backgroundVideo,
	},
	common: {
		dimOpacity: Number.isFinite(wallpaper.dimOpacity)
			? Math.max(0, Math.min(0.8, wallpaper.dimOpacity))
			: 0.2,
		playerMode: "random",
		homeText: {
			enable: hero.enable !== false,
			switchable: hero.switchable !== false,
			title: hero.title.trim() || siteAppearance.site.title,
			titleSize: hero.titleSize?.trim() || "3.8rem",
			subtitle: headlineQuotes.length ? headlineQuotes : hero.subtitle,
			subtitleSize: hero.subtitleSize?.trim() || "1.15rem",
			typewriter: {
				enable: hero.typewriterEnable !== false,
				speed: Number.isFinite(hero.typewriterSpeed)
					? hero.typewriterSpeed
					: 100,
				deleteSpeed: Number.isFinite(hero.typewriterDeleteSpeed)
					? hero.typewriterDeleteSpeed
					: 50,
				pauseTime: Number.isFinite(hero.typewriterPauseTime)
					? hero.typewriterPauseTime
					: 2000,
			},
		},
		navbar: {
			transparentMode: (["semi", "full", "semifull"].includes(
				theme.navbarTransparentMode,
			)
				? theme.navbarTransparentMode
				: "semifull") as "semi" | "full" | "semifull",
			enableBlur: theme.navbarEnableBlur !== false,
			blur: Number.isFinite(theme.navbarBlur) ? theme.navbarBlur : 5,
		},
		waves: {
			enable: {
				desktop: wallpaper.wavesDesktop !== false,
				mobile: wallpaper.wavesMobile !== false,
			},
			switchable: wallpaper.wavesSwitchable !== false,
		},
		gradient: {
			enable: {
				desktop: wallpaper.gradientDesktop !== false,
				mobile: wallpaper.gradientMobile !== false,
			},
			height: wallpaper.gradientHeight?.trim() || "10%",
			switchable: wallpaper.gradientSwitchable !== false,
		},
		carousel: {
			enable: wallpaper.carouselEnable !== false,
			interval: Number.isFinite(wallpaper.carouselInterval)
				? Math.max(2000, wallpaper.carouselInterval)
				: 5000,
			transitionEffect: (["fade", "zoom", "slide", "kenburns"].includes(
				wallpaper.carouselEffect,
			)
				? wallpaper.carouselEffect
				: "zoom") as "fade" | "zoom" | "slide" | "kenburns",
			switchable: wallpaper.carouselSwitchable !== false,
		},
	},
	banner: {
		position: wallpaper.bannerPosition?.trim() || "center 38%",
	},
	overlay: {
		switchable: {
			opacity: true,
			blur: true,
			cardOpacity: true,
		},
		zIndex: -1,
		opacity: 0.8,
		blur: 10,
		cardOpacity: 0.5,
	},
	fullscreen: {
		position: "center",
	},
};
