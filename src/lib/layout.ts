import { clamp } from "es-toolkit";

const BORDER_WIDTH = 1;

// A terminal cell is about twice as tall as it is wide: a square cover spans twice as many
// columns as rows.
export const CELL_ASPECT = 2;
export const SIDEBAR_WIDTH = 24;
const MIN_COVER_ROWS = 4;
export const GAP_WIDTH = 1;
export const PANEL_PADDING = 1;
const PANE_CHROME = 2 * (BORDER_WIDTH + PANEL_PADDING);

export const paneContentWidth = (terminalWidth: number) =>
	terminalWidth - SIDEBAR_WIDTH - GAP_WIDTH - PANE_CHROME;

export type Size = { width: number; height: number };

// The rows of the largest square cover that fits in so many columns and rows.
export const fitCoverRows = (columns: number, rows: number, maxRows: number) =>
	clamp(
		Math.floor(Math.min(columns / CELL_ASPECT, rows)),
		MIN_COVER_ROWS,
		maxRows,
	);
