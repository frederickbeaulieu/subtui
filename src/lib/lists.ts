import { clamp } from "es-toolkit";
import type { Resource } from "solid-js";

// A row of a list of so many items: the first when it is empty, so a cursor always has one.
export const clampIndex = (index: number, length: number) =>
	clamp(index, 0, Math.max(length - 1, 0));

// Around the ends: one past the last is the first, one before the first is the last.
export const wrapIndex = (index: number, length: number) =>
	((index % length) + length) % length;

// What a resource holds once loaded; nothing while it loads or after it fails.
export const readyItems = <T>(resource: Resource<T[]>) =>
	resource.state === "ready" ? resource() : [];
