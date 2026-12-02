import integrations from "../data/integrations.json";
import navigationPages from "../data/navigation-pages.json";
import type { CoverImageConfig } from "../types/coverImageConfig";

const randomCover = integrations.randomCover;

export const coverImageConfig: CoverImageConfig = {
	enableInPost: navigationPages.postDetail.enableCoverInPost !== false,

	randomCoverImage: {
		enable: Boolean(randomCover.enable),
		apis: randomCover.apis?.length
			? randomCover.apis
			: [
					"https://t.alcy.cc/pc",
					"https://www.dmoe.cc/random.php",
					"https://uapis.cn/api/v1/random/image?category=acg&type=pc",
				],
		fallback:
			randomCover.fallback?.trim() || "/assets/images/roxy/field-journey.jpg",
		showLoading: Boolean(randomCover.showLoading),
	},
};
