import { converter, formatHex } from "culori";
import { clamp } from "es-toolkit";

import { THEME, THEME_VARIANT } from "@/config/config.ts";

const VARIANT = { dark: "dark", light: "light" } as const;
const SURFACE_LIGHTNESS_DELTA = 0.06;
const ELEMENT_LIGHTNESS_DELTA = 0.09;

type VariantName = keyof typeof VARIANT;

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

type OpenCodeTheme = { name: string } & Record<VariantName, ThemeVariant>;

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

const themeFile = (await Bun.file(
	`themes/${THEME}.json`,
).json()) as OpenCodeTheme;

const variant = themeFile[THEME_VARIANT as VariantName];
const { palette, overrides } = variant;

const toOklch = converter("oklch");

const neutralShade = (delta: number): string => {
	const color = toOklch(palette.neutral);
	const lightness = clamp((color?.l ?? 0) + delta, 0, 1);
	return formatHex({
		mode: "oklch",
		l: lightness,
		c: color?.c ?? 0,
		h: color?.h ?? 0,
	});
};

const isLight = THEME_VARIANT === VARIANT.light;
const surfaceValue = neutralShade(
	isLight ? -SURFACE_LIGHTNESS_DELTA : SURFACE_LIGHTNESS_DELTA,
);
const elementValue = neutralShade(
	isLight ? -ELEMENT_LIGHTNESS_DELTA : ELEMENT_LIGHTNESS_DELTA,
);

const theme: Theme = {
	name: themeFile.name,
	bg: palette.neutral,
	fg: palette.ink,
	surface: surfaceValue,
	element: elementValue,
	focus: palette.primary,
	accent: palette.accent,
	error: palette.error,
	warning: palette.warning,
	success: palette.success,
	info: palette.info,
	muted: overrides["syntax-comment"],
	highlight: overrides["syntax-keyword"],
	constant: overrides["syntax-constant"],
	primitive: overrides["syntax-primitive"],
	border: overrides["syntax-comment"],
	borderFocused: palette.primary,
	title: overrides["syntax-comment"],
	titleFocused: palette.primary,
	selectionBg: surfaceValue,
	selectionBgInactive: palette.neutral,
	selectionFg: overrides["syntax-keyword"],
	tabActiveBg: overrides["syntax-keyword"],
	tabActiveBgInactive: palette.neutral,
	tabActiveFg: palette.neutral,
	tabActiveFgInactive: overrides["syntax-keyword"],
};

export { theme };
