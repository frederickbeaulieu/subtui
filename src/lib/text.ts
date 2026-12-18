import { truncate } from "es-toolkit/compat";

const ELLIPSIS = "…";

// Cut to so many columns, an ellipsis showing the cut; nothing when there is no room.
export const fit = (text: string, width: number) =>
	width <= 0 ? "" : truncate(text, { length: width, omission: ELLIPSIS });

// Cut, then padded to exactly so many columns: on the left for numbers and times.
export const fitEnd = (text: string, width: number) =>
	fit(text, width).padStart(Math.max(width, 0));

export const fitStart = (text: string, width: number) =>
	fit(text, width).padEnd(Math.max(width, 0));
