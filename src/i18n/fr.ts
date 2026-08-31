import type { dict as en } from "@/i18n/en.ts";

type Dict = typeof en;

export const dict: Dict = {
	app: {
		sidebarTitle: "Bibliothèque",
		paneTitle: "Chansons",
		loading: "Chargement…",
	},
	sections: {
		songs: { name: "Chansons" },
		albums: { name: "Albums" },
		artists: { name: "Artistes" },
		genres: { name: "Genres" },
	},
	tabs: {
		random: { name: "Aléatoire", description: "Chansons aléatoires" },
		starred: { name: "Favoris", description: "Chansons favorites" },
		search: { name: "Recherche", description: "Recherche" },
	},
	songs: {
		unknownArtist: "Inconnu",
	},
};
