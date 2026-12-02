import siteAppearance from "../data/site-appearance.json";
import type { LicenseConfig } from "../types/licenseConfig";

export const licenseConfig: LicenseConfig = {
	enable: siteAppearance.license.enable !== false,
	name: siteAppearance.license.name || "CC BY-NC-SA 4.0",
	url:
		siteAppearance.license.url ||
		"https://creativecommons.org/licenses/by-nc-sa/4.0/",
};
