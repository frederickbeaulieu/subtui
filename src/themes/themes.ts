import { readdirSync } from "node:fs";
import { basename, extname } from "node:path";
import { converter, formatHex } from "culori";
import { clamp } from "es-toolkit";
import { createStore, reconcile } from "solid-js/store";

import { THEME, THEME_VARIANT } from "@/config/config.ts";

const VARIANT = { dark: "dark", light: "light" } as const;
const SURFACE_LIGHTNESS_DELTA = 0.06;
const ELEMENT_LIGHTNESS_DELTA = 0.09;
const THEMES_FOLDER = "themes";
const THEME_EXTENSION = ".json";
// A theme's choice names its file and its variant: tokyonight-dark.
const CHOICE_SEPARATOR = "-";

// Every theme file in both variants, as :theme takes them.
const THEME_CHOICES = readdirSync(THEMES_FOLDER)
	.filter((file) => extname(file) === THEME_EXTENSION)
	.map((file) => basename(file, THEME_EXTENSION))
	.toSorted()
	.flatMap((name) =>
		Object.keys(VARIANT).map(
			(variant) => `${name}${CHOICE_SEPARATOR}${variant}`,
		),
	);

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

const toOklch = converter("oklch");

const readTheme = async (name: string) =>
	(await Bun.file(
		`${THEMES_FOLDER}/${name}${THEME_EXTENSION}`,
	).json()) as OpenCodeTheme;

const neutralShade = (neutral: string, delta: number): string => {
	const color = toOklch(neutral);
	const lightness = clamp((color?.l ?? 0) + delta, 0, 1);
	return formatHex({
		mode: "oklch",
		l: lightness,
		c: color?.c ?? 0,
		h: color?.h ?? 0,
	});
};

const buildTheme = (file: OpenCodeTheme, variantName: VariantName): Theme => {
	const { palette, overrides } = file[variantName];
	const isLight = variantName === VARIANT.light;
	const surfaceValue = neutralShade(
		palette.neutral,
		isLight ? -SURFACE_LIGHTNESS_DELTA : SURFACE_LIGHTNESS_DELTA,
	);
	const elementValue = neutralShade(
		palette.neutral,
		isLight ? -ELEMENT_LIGHTNESS_DELTA : ELEMENT_LIGHTNESS_DELTA,
	);
	return {
		name: file.name,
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
};

const isVariant = (name: string): name is VariantName => name in VARIANT;

// A store: switching theme repaints every colour read from it.
const [theme, setTheme] = createStore<Theme>(
	buildTheme(
		await readTheme(THEME),
		isVariant(THEME_VARIANT) ? THEME_VARIANT : VARIANT.dark,
	),
);

// False when no theme file has that choice.
const switchTheme = async (choice: string) => {
	if (!THEME_CHOICES.includes(choice)) return false;
	const separatorIndex = choice.lastIndexOf(CHOICE_SEPARATOR);
	const variant = choice.slice(separatorIndex + 1);
	if (!isVariant(variant)) return false;
	setTheme(
		reconcile(
			buildTheme(await readTheme(choice.slice(0, separatorIndex)), variant),
		),
	);
	return true;
};

export { switchTheme, THEME_CHOICES, theme };
