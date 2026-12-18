import { clamp } from "es-toolkit";

// A terminal cell is about twice as tall as it is wide: a square cover spans twice as many
// columns as rows.
export const CELL_ASPECT = 2;
export const RAIL_WIDTH = 18;
// The album or song panel on the right of a section, and the column of entries on the left.
export const PANEL_WIDTH = 41;
export const ENTRY_LIST_WIDTH = 24;
// The space on each side of a divider.
export const DIVIDER_GAP = 1;
// The panel or the entry list with its divider.
export const PANEL_SPAN = PANEL_WIDTH + 2 * DIVIDER_GAP + 1;
export const ENTRY_LIST_SPAN = ENTRY_LIST_WIDTH + 2 * DIVIDER_GAP + 1;
// Below these widths of the section's view the panel, then the entry list, are left out.
export const PANEL_MIN_MAIN_WIDTH = 50;
export const ENTRY_LIST_MIN_MAIN_WIDTH = 56;
// A tile of the album grid: a cover 14×7, its name and a line of details.
export const TILE = {
	width: 16,
	height: 11,
	coverWidth: 14,
	coverHeight: 7,
	pitchX: 17,
} as const;
// A cover never gets smaller than this, whatever the room.
const MIN_COVER_ROWS = 4;

const WORD_SEPARATOR = " ";
const LETTER_SPACE = " ";
const WORD_SPACE = "   ";

export type Size = { width: number; height: number };

// The rows of the largest square cover that fits in so many columns and rows.
export const fitCoverRows = (columns: number, rows: number, maxRows: number) =>
	clamp(
		Math.floor(Math.min(columns / CELL_ASPECT, rows)),
		MIN_COVER_ROWS,
		maxRows,
	);

// Tiles that fit side by side in a width: each takes its pitch but the last only its width.
export const tilesPerRow = (width: number) =>
	Math.max(Math.floor((width - TILE.width) / TILE.pitchX) + 1, 1);

// The first of rows shown, so the cursor's row stays in view and the window moves as little
// as it must: from where it was, to the cursor.
export const scrollWindow = (
	previousStart: number,
	cursorRow: number,
	visibleRows: number,
	totalRows: number,
) =>
	clamp(
		clamp(previousStart, cursorRow - visibleRows + 1, cursorRow),
		0,
		Math.max(totalRows - visibleRows, 0),
	);

// Spaced out, as the design writes its headings: N O W   P L A Y I N G.
export const letterSpaced = (text: string) =>
	text
		.toUpperCase()
		.split(WORD_SEPARATOR)
		.map((word) => [...word].join(LETTER_SPACE))
		.join(WORD_SPACE);
