import { type Accessor, Show } from "solid-js";

import type { Columns, Widths } from "@/components/browse/columns.ts";
import { FilterLine } from "@/components/browse/FilterLine.tsx";
import { TabLine } from "@/components/browse/TabLine.tsx";
import { translate } from "@/i18n/i18n.ts";
import { ENTRY_LIST_SPAN } from "@/lib/layout.ts";
import { readyItems } from "@/lib/lists.ts";
import { filterText } from "@/state/filter.ts";
import {
	COLUMN_REGISTRY,
	type Entry,
	GENRE_CONTENT_REGISTRY,
	GENRE_CONTENTS,
	genreContent,
} from "@/state/library.ts";
import { MODE, mode } from "@/state/navigation.ts";
import { SECTION, SECTION_REGISTRY, type Section } from "@/state/sections.ts";
import { theme } from "@/themes/themes.ts";

// The section's name and the highlighted entry, then its tabs, then the filter while it is
// typed or kept: each above the column it acts on.
export const Header = (props: {
	columns: Columns;
	widths: Widths;
	section: Section;
}) => (
	<>
		<box flexDirection="row" justifyContent="space-between" height={1}>
			<text fg={theme.fg}>
				<b>{translate(SECTION_REGISTRY[props.section].name)}</b>
			</text>
			<Show
				when={!props.columns.isTabbed && props.columns.entryView.selected()}
			>
				{(selected: Accessor<Entry>) => (
					<text fg={theme.muted} wrapMode="none">
						{selected().name}
					</text>
				)}
			</Show>
		</box>
		<box flexDirection="row" height={1}>
			<Show when={props.columns.isTabbed}>
				<TabLine
					names={readyItems(props.columns.entries).map((tab) => tab.name)}
					active={props.columns.state.entryCursor()}
				/>
			</Show>
			<Show when={props.section === SECTION.genres && props.widths.hasItems()}>
				<Show when={props.widths.hasEntryList()}>
					<box width={ENTRY_LIST_SPAN} />
				</Show>
				<TabLine
					names={GENRE_CONTENTS.map((content) =>
						translate(GENRE_CONTENT_REGISTRY[content].name),
					)}
					active={GENRE_CONTENTS.indexOf(genreContent())}
				/>
			</Show>
		</box>
		<box flexDirection="row" height={1}>
			<Show when={mode() === MODE.filter || filterText() !== ""}>
				<Show
					when={
						props.widths.hasEntryList() &&
						props.columns.column() !== COLUMN_REGISTRY.entries
					}
				>
					<box width={ENTRY_LIST_SPAN} />
				</Show>
				<FilterLine />
			</Show>
		</box>
	</>
);
