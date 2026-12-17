import { useKeyboard } from "@opentui/solid";
import {
	createEffect,
	createResource,
	createSignal,
	For,
	Show,
} from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { AlbumGallery } from "@/components/AlbumGallery.tsx";
import { AlbumSongs } from "@/components/AlbumSongs.tsx";
import { Panel } from "@/components/Panel.tsx";
import { tabColors } from "@/components/TabBar.tsx";
import type { MessageKey } from "@/i18n/i18n.ts";
import { translate } from "@/i18n/i18n.ts";
import { adjacentItem } from "@/lib/collections.ts";
import { NEXT_KEYS, PREVIOUS_KEYS } from "@/lib/keys.ts";
import { HINTS, registerHints } from "@/state/hints.ts";
import { components, registerBack } from "@/state/navigation.ts";
import { getAlbumList } from "@/subsonic/api.ts";
import { theme } from "@/themes/themes.ts";

const PAGE_SIZE = 20;

const HOME_TABS_REGISTRY = {
	newest: {
		name: "tabs.home.newest.name",
		description: "tabs.home.newest.description",
		fetch: (offset: number) =>
			getAlbumList({
				type: "newest",
				size: PAGE_SIZE,
				offset,
			}),
	},
	recentlyPlayed: {
		name: "tabs.home.recentlyPlayed.name",
		description: "tabs.home.recentlyPlayed.description",
		fetch: (offset: number) =>
			getAlbumList({
				type: "recent",
				size: PAGE_SIZE,
				offset,
			}),
	},
} satisfies Record<
	string,
	{
		name: MessageKey;
		description: MessageKey;
		fetch: (offset: number) => Promise<AlbumID3[]>;
	}
>;

type HomeTab = keyof typeof HOME_TABS_REGISTRY;

const HOME_TABS = Object.keys(HOME_TABS_REGISTRY) as HomeTab[];

const [homeTab, setHomeTab] = createSignal<HomeTab>("newest");
const [openedAlbum, setOpenedAlbum] = createSignal<AlbumID3>();

const pane = components.pane;

const moveHomeTab = (delta: number) => {
	const next = adjacentItem(HOME_TABS, homeTab(), delta);
	if (next !== undefined) setHomeTab(next);
};

const HomeSection = (props: { tab: HomeTab; active: boolean }) => {
	const [exhausted, setExhausted] = createSignal(false);
	const [loadingMore, setLoadingMore] = createSignal(false);
	const [albums, { mutate }] = createResource(async () => {
		const page = await HOME_TABS_REGISTRY[props.tab].fetch(0);
		if (page.length < PAGE_SIZE) setExhausted(true);
		return page;
	});

	const active = () => props.active && pane.isFocused();
	const colors = () => tabColors(props.active, active());

	const loadMore = async () => {
		if (loadingMore()) return;
		setLoadingMore(true);
		try {
			const current = albums() ?? [];
			const next = await HOME_TABS_REGISTRY[props.tab].fetch(current.length);
			if (next.length < PAGE_SIZE) setExhausted(true);
			mutate([...current, ...next]);
		} finally {
			setLoadingMore(false);
		}
	};

	return (
		<box flexDirection="column" width="100%">
			<box width="100%" height={1} paddingX={1} backgroundColor={colors().bg}>
				<text fg={colors().fg}>
					{translate(HOME_TABS_REGISTRY[props.tab].name)}
				</text>
			</box>
			{albums.loading ? (
				<text fg={theme.muted}>{translate("app.loading")}</text>
			) : (
				<AlbumGallery
					albums={albums() ?? []}
					focused={active()}
					active={props.active}
					onSeeMore={exhausted() ? undefined : () => void loadMore()}
					onOpen={setOpenedAlbum}
				/>
			)}
		</box>
	);
};

export const HomePane = () => {
	registerHints({
		isActive: pane.isFocused,
		hints: () =>
			openedAlbum() === undefined
				? [HINTS.album, HINTS.row, HINTS.open, HINTS.sidebar]
				: [HINTS.navigate, HINTS.back, HINTS.sidebar],
	});

	createEffect(() => {
		if (openedAlbum() === undefined) return;
		registerBack(() => setOpenedAlbum(undefined));
	});

	useKeyboard((key) => {
		if (!pane.isFocused() || openedAlbum() !== undefined) return;
		if (NEXT_KEYS.includes(key.name)) moveHomeTab(1);
		if (PREVIOUS_KEYS.includes(key.name)) moveHomeTab(-1);
	});

	return (
		<Panel
			title={translate("sections.home.name")}
			focused={pane.isFocused()}
			flexGrow={1}
		>
			<Show
				when={openedAlbum()}
				keyed
				fallback={
					<For each={HOME_TABS}>
						{(tab) => <HomeSection tab={tab} active={homeTab() === tab} />}
					</For>
				}
			>
				{(album: AlbumID3) => <AlbumSongs album={album} />}
			</Show>
		</Panel>
	);
};
