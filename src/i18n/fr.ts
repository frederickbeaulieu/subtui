import type { dict as en } from "@/i18n/en.ts";

type Dict = typeof en;

export const dict: Dict = {
	app: {
		sidebarTitle: "Bibliothèque",
		loading: "Chargement…",
		empty: "Rien ici",
	},
	sections: {
		home: { name: "Accueil" },
		songs: { name: "Chansons" },
		albums: { name: "Albums" },
		artists: { name: "Artistes" },
		genres: { name: "Genres" },
		years: { name: "Années" },
		playing: { name: "Lecture en cours" },
		queue: { name: "File d’attente" },
	},
	tabs: {
		genre: {
			albums: { name: "Albums" },
			songs: { name: "Chansons" },
		},
		random: { name: "Aléatoire", description: "Chansons aléatoires" },
		starred: { name: "Favoris", description: "Chansons favorites" },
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
		},
	},
	songs: {
		unknownArtist: "Inconnu",
	},
	counts: {
		albums: { one: "{{count}} album", other: "{{count}} albums" },
		songs: { one: "{{count}} chanson", other: "{{count}} chansons" },
		minutes: "{{count}} min",
	},
	hints: {
		navigate: "naviguer",
		pane: "panneau",
		sidebar: "menu",
		column: "colonne",
		filter: "filtrer",
		clearFilter: "effacer le filtre",
		back: "retour",
		apply: "appliquer",
		clear: "effacer",
		tabs: "onglets",
		quit: "quitter",
		command: "commande",
		close: "fermer",
		complete: "compléter",
		run: "exécuter",
		play: "jouer",
		enqueue: "ajouter à la file",
		playPause: "pause/lecture",
		skip: "suivante/précédente",
		remove: "retirer",
		nowPlaying: "lecture en cours",
	},
	commands: {
		goTo: "Aller à {{section}}",
		artwork: "Afficher ou masquer les pochettes",
		pause: "Mettre en pause ou reprendre la lecture",
		next: "Jouer la chanson suivante",
		previous: "Jouer la chanson précédente, ou reprendre celle-ci",
		shuffle: "Mélanger la file, ou rétablir son ordre",
		repeat: "Sans répétition, répéter la file ou une chanson",
		random: "Jouer 50 chansons au hasard",
		mix: "Après cette chanson, jouer des chansons semblables",
		top: "Après cette chanson, jouer les meilleures chansons de l’artiste",
		clear: "Arrêter et vider la file",
		nothingPlaying: "Rien ne joue",
		quit: "Quitter subtui",
		unknown: "Commande inconnue : {{name}}",
	},
	player: {
		repeat: {
			off: "sans répétition",
			all: "répéter tout",
			one: "répéter la chanson",
		},
		failed: "Lecture impossible : chanson passée",
		noMpv: "Impossible de lancer mpv, qui joue la musique : est-il installé ?",
		noSongs: "Le serveur n’a trouvé aucune chanson",
		shuffle: "aléatoire",
		volume: "vol {{percent}} %",
		volumeLabel: "vol",
		percent: "{{percent}} %",
		playing: "lecture",
		paused: "pause",
		position: "{{position}} sur {{total}}",
		bitRate: "{{bitRate}} kb/s",
		nothingPlaying:
			"Rien ne joue : appuyez sur Entrée sur une chanson pour la jouer",
		upNext: "À suivre",
		lastSong: "C’est la dernière chanson de la file",
	},
	queue: {
		empty:
			"La file est vide : appuyez sur Entrée sur une chanson pour la jouer",
	},
	search: {
		placeholder: "Rechercher…",
		noMatch: "Aucun résultat",
	},
};
