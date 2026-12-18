import { translate } from "@/i18n/i18n.ts";

const SECONDS_PER_MINUTE = 60;
const TIME_SEPARATOR = ":";
const DIGITS = /^\d+$/;

// A position in a song, as players show it: 3:07.
export const formatPlayTime = (seconds: number) =>
	`${Math.floor(seconds / SECONDS_PER_MINUTE)}${TIME_SEPARATOR}${String(Math.floor(seconds % SECONDS_PER_MINUTE)).padStart(2, "0")}`;

// A length in whole minutes, as a list's total shows it: 42 min. Nothing without one.
export const formatMinutes = (seconds: number | undefined) =>
	seconds === undefined
		? undefined
		: translate("counts.minutes", {
				count: Math.round(seconds / SECONDS_PER_MINUTE),
			});

// The other way round, as typed: 3:07 or 187, in seconds; undefined when it is neither.
export const parsePlayTime = (text: string) => {
	const parts = text.split(TIME_SEPARATOR);
	if (parts.length > 2 || !parts.every((part) => DIGITS.test(part))) {
		return undefined;
	}
	const [minutes, seconds] = parts.length === 2 ? parts : ["0", ...parts];
	return Number(minutes) * SECONDS_PER_MINUTE + Number(seconds);
};
