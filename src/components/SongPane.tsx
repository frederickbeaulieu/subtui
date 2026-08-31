import { createEffect, createSignal } from "solid-js";
import type { Child } from "subsonic-api";

import { SongList } from "@/components/SongList.tsx";
import { translate } from "@/i18n/i18n.ts";
import { components, setSongsTab, songsTab } from "@/state/navigation.ts";
import { SONG_TABS, songTab } from "@/subsonic/song.ts";
import { theme } from "@/themes/themes.ts";

let tabsRef: { setSelectedIndex: (index: number) => void } | undefined;

const pane = components.pane;

export const SongPane = () => {
	const [songs, setSongs] = createSignal<Child[]>([]);
	const [error, setError] = createSignal<string | null>(null);

	const load = async () => {
		setError(null);
		try {
			setSongs(await songTab(songsTab()).getSongs());
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	};

	createEffect(() => {
		songsTab();
		void load();
	});

	createEffect(() => {
		const index = SONG_TABS.indexOf(songsTab());
		tabsRef?.setSelectedIndex(index);
	});

	return (
		<box
			border
			borderColor={pane.isFocused() ? theme.borderFocused : theme.border}
			titleColor={pane.isFocused() ? theme.titleFocused : theme.title}
			padding={1}
			title={translate("app.paneTitle")}
			flexGrow={1}
		>
			<tab_select
				ref={(el) => {
					tabsRef = el;
				}}
				width={36}
				tabWidth={12}
				showDescription={false}
				showUnderline={false}
				backgroundColor={theme.bg}
				textColor={theme.muted}
				selectedBackgroundColor={
					pane.isFocused() ? theme.tabActiveBg : theme.tabActiveBgInactive
				}
				selectedTextColor={
					pane.isFocused() ? theme.tabActiveFg : theme.tabActiveFgInactive
				}
				selectedDescriptionColor={theme.muted}
				options={SONG_TABS.map((key) => ({
					tab: key,
					name: songTab(key).getName(),
					description: songTab(key).getDescription(),
				}))}
				onChange={(index) => setSongsTab(SONG_TABS[index] ?? "random")}
			/>
			{error() ? (
				<text fg={theme.error}>{error()}</text>
			) : songs().length === 0 ? (
				<text fg={theme.muted}>{translate("app.loading")}</text>
			) : (
				<SongList songs={songs()} focused={pane.isFocused()} />
			)}
		</box>
	);
};
