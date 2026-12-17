import { clamp } from "es-toolkit";
import { type Accessor, For, Show } from "solid-js";

import { Cover } from "@/components/Cover.tsx";
import { showArtwork } from "@/state/settings.ts";
import { theme } from "@/themes/themes.ts";

// A terminal cell is about twice as tall as it is wide: a square cover spans twice as many
// columns as rows.
const CELL_ASPECT = 2;
// The cover leaves most of the column's width to the details beside it, and most of its
// height to the list below.
const COVER_WIDTH_SHARE = 0.4;
const COVER_HEIGHT_SHARE = 0.4;
const MIN_COVER_ROWS = 4;
const MAX_COVER_ROWS = 24;
const DETAILS_GAP = 2;
const PREVIEW_ART_SIZE = 600;

type Size = { width: number; height: number };

type Props = {
	coverArt?: string;
	// The first line is the title; the others are details.
	lines: string[];
	// The column the preview heads, as measured by the layout.
	size: Size;
};

export const Preview = (props: Props) => {
	const rows = () =>
		clamp(
			Math.floor(
				Math.min(
					(props.size.width * COVER_WIDTH_SHARE) / CELL_ASPECT,
					props.size.height * COVER_HEIGHT_SHARE,
				),
			),
			MIN_COVER_ROWS,
			MAX_COVER_ROWS,
		);

	return (
		<box flexDirection="row" gap={DETAILS_GAP} flexShrink={0} marginBottom={1}>
			<Show when={showArtwork() && props.coverArt}>
				{(id: Accessor<string>) => (
					<Cover
						id={id()}
						size={PREVIEW_ART_SIZE}
						width={rows() * CELL_ASPECT}
						height={rows()}
					/>
				)}
			</Show>
			<box flexDirection="column" flexGrow={1}>
				<For each={props.lines}>
					{(line, index) => (
						<text
							fg={index() === 0 ? theme.highlight : theme.muted}
							wrapMode="none"
						>
							{line}
						</text>
					)}
				</For>
			</box>
		</box>
	);
};
