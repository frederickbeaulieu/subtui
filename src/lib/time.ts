export const SECONDS_PER_MINUTE = 60;

// A position in a song, as players show it: 3:07.
export const formatPlayTime = (seconds: number) =>
	`${Math.floor(seconds / SECONDS_PER_MINUTE)}:${String(Math.floor(seconds % SECONDS_PER_MINUTE)).padStart(2, "0")}`;
