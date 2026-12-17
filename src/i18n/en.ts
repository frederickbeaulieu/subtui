export const dict = {
	app: {
		sidebarTitle: "Library",
		loading: "Loading…",
		empty: "Nothing here",
		seeMore: "See more…",
	},
	sections: {
		home: { name: "Home" },
		songs: { name: "Songs" },
		albums: { name: "Albums" },
		artists: { name: "Artists" },
		genres: { name: "Genres" },
		years: { name: "Years" },
	},
	tabs: {
		genre: {
			albums: { name: "Albums" },
			songs: { name: "Songs" },
		},
		random: { name: "Random", description: "Random songs" },
		starred: { name: "Favorites", description: "Favorite songs" },
		home: {
			newest: { name: "Recently added", description: "Recently added albums" },
			recentlyPlayed: {
				name: "Recently played",
				description: "Recently played albums",
			},
		},
		albums: {
			all: { name: "All", description: "All albums" },
			newest: { name: "Recently added", description: "Recently added albums" },
			recentlyPlayed: {
				name: "Recently played",
				description: "Recently played albums",
			},
			topRated: { name: "Top rated", description: "Highest rated albums" },
			starred: { name: "Favorites", description: "Favorite albums" },
			random: { name: "Random", description: "Random albums" },
		},
	},
	songs: {
		unknownArtist: "Unknown",
	},
	counts: {
		albums: { one: "{{count}} album", other: "{{count}} albums" },
		songs: { one: "{{count}} song", other: "{{count}} songs" },
	},
	hints: {
		navigate: "navigate",
		pane: "pane",
		sidebar: "sidebar",
		column: "column",
		filter: "filter",
		clearFilter: "clear filter",
		back: "back",
		apply: "apply",
		clear: "clear",
		tabs: "tabs",
		open: "open",
		album: "album",
		row: "row",
		quit: "quit",
		command: "command",
		close: "close",
		complete: "complete",
		run: "run",
	},
	commands: {
		goTo: "Go to {{section}}",
		artwork: "Show or hide album artwork",
		quit: "Quit subtui",
		unknown: "Unknown command: {{name}}",
	},
	search: {
		placeholder: "Search…",
		noMatch: "No match",
	},
};
