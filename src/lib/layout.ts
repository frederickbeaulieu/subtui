const BORDER_WIDTH = 1;

export const SIDEBAR_WIDTH = 24;
export const GAP_WIDTH = 1;
export const PANEL_PADDING = 1;
const PANE_CHROME = 2 * (BORDER_WIDTH + PANEL_PADDING);

export const paneContentWidth = (terminalWidth: number) =>
	terminalWidth - SIDEBAR_WIDTH - GAP_WIDTH - PANE_CHROME;
