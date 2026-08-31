import { converter, formatHex } from "culori";

import { THEME, THEME_VARIANT } from "@/config/config.ts";

type ThemeVariant = {
	palette: {
		neutral: string;
		ink: string;
		primary: string;
		accent: string;
		success: string;
		warning: string;
		error: string;
		info: string;
	};
	overrides: {
		"syntax-comment": string;
		"syntax-keyword": string;
		"syntax-primitive": string;
		"syntax-constant": string;
	};
};

type OpenCodeTheme = {
	name: string;
	light: ThemeVariant;
	dark: ThemeVariant;
};

type Theme = {
	name: string;
	bg: string;
	fg: string;
	surface: string;
	element: string;
	focus: string;
	accent: string;
	error: string;
	warning: string;
	success: string;
	info: string;
	muted: string;
	highlight: string;
	constant: string;
	primitive: string;
	border: string;
	borderFocused: string;
	title: string;
	titleFocused: string;
	selectionBg: string;
	selectionBgInactive: string;
	selectionFg: string;
	tabActiveBg: string;
	tabActiveBgInactive: string;
	tabActiveFg: string;
	tabActiveFgInactive: string;
};

const raw = (await Bun.file(`themes/${THEME}.json`).json()) as OpenCodeTheme;

const variant = raw[THEME_VARIANT as "dark" | "light"];
const p = variant.palette;
const o = variant.overrides;

const toOklch = converter("oklch");

const surface = (delta: number): string => {
	const color = toOklch(p.neutral);
	const lightness = Math.min(1, Math.max(0, (color?.l ?? 0) + delta));
	return formatHex({
		mode: "oklch",
		l: lightness,
		c: color?.c ?? 0,
		h: color?.h ?? 0,
	});
};

const variantLight = THEME_VARIANT === "light";
const surfaceValue = surface(variantLight ? -0.06 : 0.06);
const elementValue = surface(variantLight ? -0.09 : 0.09);

const theme: Theme = {
	name: raw.name,
	bg: p.neutral,
	fg: p.ink,
	surface: surfaceValue,
	element: elementValue,
	focus: p.primary,
	accent: p.accent,
	error: p.error,
	warning: p.warning,
	success: p.success,
	info: p.info,
	muted: o["syntax-comment"],
	highlight: o["syntax-keyword"],
	constant: o["syntax-constant"],
	primitive: o["syntax-primitive"],
	border: o["syntax-comment"],
	borderFocused: p.primary,
	title: o["syntax-comment"],
	titleFocused: p.primary,
	selectionBg: surfaceValue,
	selectionBgInactive: p.neutral,
	selectionFg: o["syntax-keyword"],
	tabActiveBg: o["syntax-keyword"],
	tabActiveBgInactive: p.neutral,
	tabActiveFg: p.neutral,
	tabActiveFgInactive: o["syntax-keyword"],
};

export { theme };
