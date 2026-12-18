import { clamp } from "es-toolkit";

import { isPaused } from "@/state/player.ts";
import { theme } from "@/themes/themes.ts";

const PROGRESS_DONE = "━";
const PROGRESS_LEFT = "─";
const PLAYING_ICON = "▶";
const PAUSED_ICON = "⏸";

export const playStateIcon = () => (isPaused() ? PAUSED_ICON : PLAYING_ICON);

// A bar of a share between 0 and 1, such as a song's progress or the volume.
export const ProgressBar = (props: { share: number; width: number }) => {
	const done = () => Math.round(clamp(props.share, 0, 1) * props.width);
	return (
		<text flexShrink={0}>
			<span style={{ fg: theme.accent }}>{PROGRESS_DONE.repeat(done())}</span>
			<span style={{ fg: theme.border }}>
				{PROGRESS_LEFT.repeat(Math.max(props.width - done(), 0))}
			</span>
		</text>
	);
};
