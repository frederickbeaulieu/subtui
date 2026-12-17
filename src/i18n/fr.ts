import type { dict as en } from "@/i18n/en.ts";

type Dict = typeof en;

export const dict: Dict = {
	app: {
		sidebarTitle: "Bibliothèque",
		loading: "Chargement…",
		empty: "Rien ici",
		seeMore: "Voir plus…",
	},
	sections: {
		home: { name: "Accueil" },
		songs: { name: "Chansons" },
		albums: { name: "Albums" },
		artists: { name: "Artistes" },
		genres: { name: "Genres" },
		years: { name: "Années" },
	},
	tabs: {
		genre: {
			albums: { name: "Albums" },
			songs: { name: "Chansons" },
		},
		random: { name: "Aléatoire", description: "Chansons aléatoires" },
		starred: { name: "Favoris", description: "Chansons favorites" },
		search: { name: "Recherche", description: "Recherche" },
		home: {
			newest: { name: "Nouveautés", description: "Albums récemment ajoutés" },
			recentlyPlayed: {
				name: "Récemment écoutés",
				description: "Albums récemment écoutés",
			},
		},
		albums: {
			all: { name: "Tous", description: "Tous les albums" },
			newest: { name: "Nouveautés", description: "Albums récemment ajoutés" },
			recentlyPlayed: {
				name: "Récemment écoutés",
				description: "Albums récemment écoutés",
			},
			topRated: { name: "Mieux notés", description: "Albums les mieux notés" },
			starred: { name: "Favoris", description: "Albums favoris" },
			random: { name: "Aléatoire", description: "Albums aléatoires" },
			search: { name: "Recherche", description: "Recherche" },
		},
	},
	songs: {
		unknownArtist: "Inconnu",
	},
	counts: {
		albums: { one: "{{count}} album", other: "{{count}} albums" },
		songs: { one: "{{count}} chanson", other: "{{count}} chansons" },
	},
	search: {
		placeholder: "Rechercher…",
		hint: "Appuyez sur / pour rechercher",
		tooShort: "Rien ici. Essayez au moins 2 caractères.",
	},
};
