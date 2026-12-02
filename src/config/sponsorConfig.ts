import sponsorData from "../data/sponsor.json";
import type { SponsorConfig } from "../types/sponsorConfig";

export const sponsorConfig: SponsorConfig = {
	title: sponsorData.title || "",
	description: sponsorData.description || "",
	usage: sponsorData.usage || "",
	showSponsorsList: Boolean(sponsorData.showSponsorsList),
	showComment: sponsorData.showComment !== false,
	showButtonInPost: sponsorData.showButtonInPost !== false,
	methods: sponsorData.methods || [],
	sponsors: sponsorData.sponsors || [],
};
