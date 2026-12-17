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
		search: { name: "Search", description: "Search" },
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
			search: { name: "Search", description: "Search" },
		},
	},
	songs: {
		unknownArtist: "Unknown",
	},
	counts: {
		albums: { one: "{{count}} album", other: "{{count}} albums" },
		songs: { one: "{{count}} song", other: "{{count}} songs" },
	},
	search: {
		placeholder: "Search…",
		hint: "Press / to search",
		tooShort: "Nothing here. Try at least 2 characters.",
	},
};
