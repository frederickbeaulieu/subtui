import { render } from "@opentui/solid";
import { For } from "solid-js";

import { SubsonicAPI } from "subsonic-api";

const api = new SubsonicAPI({
	url: "https://demo.navidrome.org",
	auth: {
		username: "demo",
		password: "demo",
	},
});

const { randomSongs } = await api.getRandomSongs();

const App = () => (
	<box border padding={1} title="Random Songs">
		<For each={randomSongs.song}>
			{(song) => (
				<text>
					{song.artist ?? "Unknown"} — {song.title}
				</text>
			)}
		</For>
	</box>
);

await render(App);
