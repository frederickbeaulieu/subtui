import {
	type Accessor,
	createEffect,
	createSignal,
	on,
	onCleanup,
	Show,
	untrack,
} from "solid-js";
import type { AlbumID3 } from "subsonic-api";

import { registerBrowseKeys } from "@/components/browse/actions.ts";
import {
	createColumns,
	createWidths,
	revealWanted,
} from "@/components/browse/columns.ts";
import { EntryList } from "@/components/browse/EntryList.tsx";
import { Header } from "@/components/browse/Header.tsx";
import { Items, Panel, Tracks } from "@/components/browse/Items.tsx";
import { Divider } from "@/components/common/Divider.tsx";
import { ResourceView } from "@/components/common/ResourceView.tsx";
import { translate } from "@/i18n/i18n.ts";
import { ENTRY_LIST_WIDTH, PANEL_WIDTH } from "@/lib/layout.ts";
import { createMeasure } from "@/lib/measure.ts";
import { clearFilter } from "@/state/filter.ts";
import { browseStateOf, COLUMN_REGISTRY, LIBRARY } from "@/state/library.ts";
import type { Section } from "@/state/sections.ts";

// A section of the library: its tabs or its list of entries, the albums as covers or the
// songs as a table, and a panel on what is highlighted.
export const Browse = (props: { section: Section }) => {
	const section = untrack(() => props.section);
	const library = LIBRARY[section];
	if (library === undefined) return null;
	const [size, onSizeChange] = createMeasure();
	const [rowLength, setRowLength] = createSignal(1);
	const columns = createColumns(
		library,
		browseStateOf(section, library.layout),
	);
	const widths = createWidths(() => size().width, columns);

	registerBrowseKeys(columns, section, rowLength);
	createEffect(on(columns.column, clearFilter, { defer: true }));
	onCleanup(clearFilter);
	revealWanted(columns);

	return (
		<box flexDirection="row" flexGrow={1} onSizeChange={onSizeChange}>
			{/* No wider than its share: a long tab line is cut, not pushed into the panel. */}
			<box flexDirection="column" flexGrow={1} minWidth={0} overflow="hidden">
				<Header columns={columns} widths={widths} section={section} />
				<box flexDirection="row" flexGrow={1}>
					<Show when={widths.hasEntryList()}>
						<ResourceView
							items={columns.entries}
							emptyMessage={translate("app.empty")}
						>
							{() => (
								<EntryList
									entries={columns.entryView.visible()}
									cursor={columns.entryView.position()}
									isFocused={columns.isColumn(COLUMN_REGISTRY.entries)}
									width={
										widths.hasItems() ? ENTRY_LIST_WIDTH : widths.mainWidth()
									}
								/>
							)}
						</ResourceView>
						<Show when={widths.hasItems()}>
							<Divider />
						</Show>
					</Show>
					<Show when={widths.hasItems()}>
						<Show
							when={widths.isPanelInPlace() && columns.album()}
							fallback={
								<Items
									columns={columns}
									section={section}
									onRowLength={setRowLength}
								/>
							}
						>
							{(album: Accessor<AlbumID3>) => (
								<Tracks columns={columns} album={album()} />
							)}
						</Show>
					</Show>
				</box>
			</box>
			<Show when={widths.hasPanel()}>
				<Divider />
				<box width={PANEL_WIDTH} flexShrink={0} paddingTop={1}>
					<Panel columns={columns} />
				</box>
			</Show>
		</box>
	);
};
