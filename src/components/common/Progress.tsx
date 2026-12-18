import { clamp } from "es-toolkit";

import { isPaused } from "@/state/player.ts";
import { theme } from "@/themes/themes.ts";

const PROGRESS_DONE = "━";
const PROGRESS_LEFT = "─";
const PROGRESS_HEAD = "●";
const PLAYING_ICON = "▶";
const PAUSED_ICON = "⏸";
export const SHUFFLE_ICON = "⇄";
export const REPEAT_ICON = "↻";

export const playStateIcon = () => (isPaused() ? PAUSED_ICON : PLAYING_ICON);

// A bar of a share between 0 and 1, such as a song's progress. With a head, a dot marks
// where it is.
export const ProgressBar = (props: {
	share: number;
	width: number;
	track?: string;
	hasHead?: boolean;
}) => {
	const done = () => Math.round(clamp(props.share, 0, 1) * props.width);
	const hasHead = () => props.hasHead && done() < props.width;
	const doneBefore = () => (hasHead() ? Math.max(done() - 1, 0) : done());
	return (
		<text flexShrink={0} wrapMode="none">
			<span style={{ fg: theme.accent }}>
				{PROGRESS_DONE.repeat(doneBefore())}
				{hasHead() ? PROGRESS_HEAD : ""}
			</span>
			<span style={{ fg: props.track ?? theme.surface }}>
				{PROGRESS_LEFT.repeat(
					Math.max(props.width - doneBefore() - (hasHead() ? 1 : 0), 0),
				)}
			</span>
		</text>
	);
};
