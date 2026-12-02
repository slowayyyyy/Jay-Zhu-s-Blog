import integrations from "../data/integrations.json";
import type { AnalyticsConfig } from "../types/analyticsConfig";

const umami = integrations.umami;

export const analyticsConfig: AnalyticsConfig = {
	googleAnalyticsId: "",
	microsoftClarityId: "",
	umamiAnalytics: {
		websiteId: umami.websiteId?.trim() || "",
		scriptUrl: umami.scriptUrl?.trim() || "https://cloud.umami.is/script.js",
		shareId: umami.shareId?.trim() || "",
		shareApiBase:
			umami.shareApiBase?.trim() || "https://cloud.umami.is/analytics/us",
		historicalStats: { visitors: 0, pageviews: 0 },
		showPageViews: Boolean(umami.showPageViews),
		showSiteStats: Boolean(umami.showSiteStats),
		replaysScriptUrl: "",
		trackOutboundLinks: umami.trackOutboundLinks !== false,
		collectWebVitals: false,
		replays: {
			enabled: false,
			sampleRate: 0,
			maskLevel: "strict",
			maxDuration: 300000,
			blockSelector: "",
		},
	},
	la51Analytics: {
		Id: "",
		sdkUrl: "",
		ck: "",
		autoTrack: false,
		hashMode: false,
		screenRecord: false,
	},
};
