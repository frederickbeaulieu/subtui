import { useKeyboard } from "@opentui/solid";
import {
	type Accessor,
	createResource,
	createSignal,
	Show,
	untrack,
} from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { AlbumList } from "@/components/AlbumList.tsx";
import { List } from "@/components/List.tsx";
import { Panel } from "@/components/Panel.tsx";
import { ResourceView } from "@/components/ResourceView.tsx";
import { translate } from "@/i18n/i18n.ts";
import { BACK_KEY } from "@/lib/keys.ts";
import { components } from "@/state/navigation.ts";

const TITLE_SEPARATOR = " › ";

const pane = components.pane;

type BrowseState<E> = {
	opened: Accessor<E | undefined>;
	setOpened: (entry: E | undefined) => void;
	cursor: Accessor<number>;
	setCursor: (index: number) => void;
};

type Entry = { name: string; description: string };

type Props<E> = {
	title: string;
	state: BrowseState<E>;
	loadEntries: () => Promise<E[]>;
	describe: (entry: E) => Entry;
	loadAlbums: (entry: E) => Promise<AlbumID3[]>;
};

// Created at module level by each section, so the open entry and the cursor outlive the pane,
// which Browser remounts whenever the sidebar changes section.
export const createBrowseState = <E,>(): BrowseState<E> => {
	const [opened, setOpened] = createSignal<E>();
	const [cursor, setCursor] = createSignal(0);
	return {
		opened,
		setOpened: (entry) => setOpened(() => entry),
		cursor,
		setCursor,
	};
};

const EntryList = <E,>(props: Props<E>) => {
	const [entries] = createResource(props.loadEntries);

	return (
		<ResourceView items={entries} emptyMessage={translate("app.empty")}>
			{(items) => (
				<List
					focused={pane.isFocused()}
					options={items().map(props.describe)}
					selectedIndex={untrack(props.state.cursor)}
					onChange={props.state.setCursor}
					onSelect={(index) => {
						const entry = items()[index];
						if (entry !== undefined) props.state.setOpened(entry);
					}}
				/>
			)}
		</ResourceView>
	);
};

const EntryAlbums = <E,>(props: { entry: E; load: Props<E>["loadAlbums"] }) => {
	const [albums] = createResource(() => props.load(props.entry));

	return (
		<ResourceView items={albums} emptyMessage={translate("app.empty")}>
			{(items) => <AlbumList albums={items()} focused={pane.isFocused()} />}
		</ResourceView>
	);
};

export const BrowsePane = <E,>(props: Props<E>) => {
	const title = () => {
		const entry = props.state.opened();
		return entry === undefined
			? props.title
			: `${props.title}${TITLE_SEPARATOR}${props.describe(entry).name}`;
	};

	useKeyboard((key) => {
		if (!pane.isFocused() || key.name !== BACK_KEY) return;
		props.state.setOpened(undefined);
	});

	return (
		<Panel title={title()} focused={pane.isFocused()} flexGrow={1}>
			<Show
				when={props.state.opened()}
				keyed
				fallback={<EntryList {...props} />}
			>
				{(entry: E) => <EntryAlbums entry={entry} load={props.loadAlbums} />}
			</Show>
		</Panel>
	);
};
