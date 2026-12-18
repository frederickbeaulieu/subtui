import { useKeyboard } from "@opentui/solid";
import { clamp } from "es-toolkit";
import {
	type Accessor,
	createMemo,
	createSignal,
	For,
	Show,
	untrack,
} from "solid-js";

import { Cover } from "@/components/Cover.tsx";
import { FAST_STEP, NEXT_KEYS, PREVIOUS_KEYS } from "@/lib/keys.ts";
import { showArtwork } from "@/state/settings.ts";
import { theme } from "@/themes/themes.ts";

// Two lines per row, the name and its description, as in a select.
const ROW_HEIGHT = 2;
// Square in cells: twice as many columns as rows.
const THUMBNAIL_WIDTH = 4;
const THUMBNAIL_GAP = 1;
// Below this width a thumbnail would leave too little room for the name.
const THUMBNAIL_MIN_LIST_WIDTH = 24;
const SELECTED_MARKER = " ▶ ";
const UNSELECTED_MARKER = "   ";

export type Option = {
	name: string;
	description: string;
	coverArt?: string;
};

type Props = {
	options: Option[];
	focused: boolean;
	// Read once, as a select does: the list owns its cursor afterwards.
	selectedIndex: number;
	onChange: (index: number) => void;
};

// A select whose rows can carry a cover thumbnail. Only the rows in view are drawn, so only
// their covers are fetched.
export const CoverList = (props: Props) => {
	const [selected, setSelected] = createSignal(
		untrack(() => props.selectedIndex),
	);
	const [size, setSize] = createSignal({ width: 0, height: 0 });

	// One array per change of items: <For> then keeps the rows, and their images, that stay in view.
	const options = createMemo(() => props.options);

	const visibleCount = () =>
		Math.max(1, Math.floor(size().height / ROW_HEIGHT));
	// The selection stays centred once the list scrolls, as in a select.
	const offset = () =>
		clamp(
			selected() - Math.floor(visibleCount() / 2),
			0,
			Math.max(0, options().length - visibleCount()),
		);
	const visibleOptions = () =>
		options().slice(offset(), offset() + visibleCount());
	const hasThumbnails = () =>
		showArtwork() && size().width >= THUMBNAIL_MIN_LIST_WIDTH;

	const move = (delta: number) => {
		const next = clamp(selected() + delta, 0, options().length - 1);
		if (next === selected() || next < 0) return;
		setSelected(next);
		props.onChange(next);
	};

	useKeyboard((key) => {
		if (!props.focused || key.ctrl || key.meta || key.option) return;
		const step = key.shift ? FAST_STEP : 1;
		if (NEXT_KEYS.includes(key.name)) move(step);
		if (PREVIOUS_KEYS.includes(key.name)) move(-step);
	});

	return (
		<box
			flexDirection="column"
			flexGrow={1}
			width="100%"
			onSizeChange={function () {
				setSize({ width: this.width, height: this.height });
			}}
		>
			<For each={visibleOptions()}>
				{(option, row) => {
					const isSelected = () => options().indexOf(option) === selected();
					const nameColor = () => (isSelected() ? theme.selectionFg : theme.fg);
					return (
						<box
							flexDirection="row"
							height={ROW_HEIGHT}
							flexShrink={0}
							backgroundColor={
								isSelected()
									? props.focused
										? theme.selectionBg
										: theme.selectionBgInactive
									: theme.bg
							}
						>
							<text fg={nameColor()} flexShrink={0}>
								{isSelected() ? SELECTED_MARKER : UNSELECTED_MARKER}
							</text>
							<Show when={hasThumbnails()}>
								<Show
									when={option.coverArt}
									fallback={
										<box
											width={THUMBNAIL_WIDTH}
											height={ROW_HEIGHT}
											flexShrink={0}
											backgroundColor={theme.element}
										/>
									}
								>
									{(id: Accessor<string>) => (
										<Cover
											id={id()}
											kind="thumbnail"
											// Top to bottom: the first rows in view download first.
											priority={-row()}
											width={THUMBNAIL_WIDTH}
											height={ROW_HEIGHT}
										/>
									)}
								</Show>
								<box width={THUMBNAIL_GAP} flexShrink={0} />
							</Show>
							<box
								flexDirection="column"
								flexGrow={1}
								flexShrink={1}
								minWidth={0}
							>
								<text fg={nameColor()} wrapMode="none">
									{option.name}
								</text>
								<text fg={theme.muted} wrapMode="none">
									{option.description}
								</text>
							</box>
						</box>
					);
				}}
			</For>
		</box>
	);
};
