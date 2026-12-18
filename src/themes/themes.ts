import { converter, formatHex } from "culori";
import { clamp } from "es-toolkit";
import { createSignal } from "solid-js";
import { createStore, reconcile } from "solid-js/store";

import { DEFAULT_THEME, THEME, THEME_VARIANT } from "@/config/config.ts";
import { readConfigFile, updateConfigFile } from "@/config/file.ts";
import { translate } from "@/i18n/i18n.ts";
import { errorText } from "@/lib/errors.ts";
import { showError } from "@/state/messages.ts";
import { readThemeFiles } from "@/themes/bundled.ts" with { type: "macro" };

const VARIANT = { dark: "dark", light: "light" } as const;
const SURFACE_LIGHTNESS_DELTA = 0.06;
const ELEMENT_LIGHTNESS_DELTA = 0.09;
// The theme files, read when the code is bundled, by name.
const THEME_FILES = readThemeFiles();
// A theme's choice names its file and its variant: tokyonight-dark.
const CHOICE_SEPARATOR = "-";

// Every theme file in both variants, as :theme takes them.
const THEME_CHOICES = Object.keys(THEME_FILES)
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

// An unknown name falls back to the default theme rather than leaving the screen colourless.
const readTheme = (name: string) =>
	(THEME_FILES[name] ?? THEME_FILES[DEFAULT_THEME]) as OpenCodeTheme;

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

const isVariant = (name: string | undefined): name is VariantName =>
	name !== undefined && name in VARIANT;

const choiceOf = (name: string, variant: VariantName) =>
	`${name}${CHOICE_SEPARATOR}${variant}`;

const DEFAULT_CHOICE = choiceOf(DEFAULT_THEME, VARIANT.dark);

// The theme to start on: THEME and THEME_VARIANT when either is set, else what :theme kept,
// else the default. An unknown name or variant gives way to the default's.
const startingChoice = (
	environmentTheme: string | undefined,
	environmentVariant: string | undefined,
	kept: unknown,
) => {
	if (environmentTheme !== undefined || environmentVariant !== undefined) {
		return choiceOf(
			environmentTheme !== undefined && environmentTheme in THEME_FILES
				? environmentTheme
				: DEFAULT_THEME,
			isVariant(environmentVariant) ? environmentVariant : VARIANT.dark,
		);
	}
	return typeof kept === "string" && THEME_CHOICES.includes(kept)
		? kept
		: DEFAULT_CHOICE;
};

// The colours of a choice; undefined when no theme file has it.
const themeOf = (choice: string) => {
	if (!THEME_CHOICES.includes(choice)) return undefined;
	const separatorIndex = choice.lastIndexOf(CHOICE_SEPARATOR);
	const variant = choice.slice(separatorIndex + 1);
	return isVariant(variant)
		? buildTheme(readTheme(choice.slice(0, separatorIndex)), variant)
		: undefined;
};

const STARTING_CHOICE = startingChoice(
	THEME,
	THEME_VARIANT,
	(await readConfigFile()).theme,
);

// A store: switching theme repaints every colour read from it.
const [theme, setTheme] = createStore<Theme>(
	themeOf(STARTING_CHOICE) ??
		buildTheme(readTheme(DEFAULT_THEME), VARIANT.dark),
);

// The choice on screen, as :theme takes it: the picker returns to it when cancelled.
const [currentChoice, setCurrentChoice] = createSignal(STARTING_CHOICE);

// Applies a choice for now, as the picker does while the cursor moves. False when no theme
// file has it.
const switchTheme = (choice: string) => {
	const next = themeOf(choice);
	if (next === undefined) return false;
	setTheme(reconcile(next));
	setCurrentChoice(choice);
	return true;
};

// Applies a choice and writes it to the config file, for the next start: :theme with a name,
// and enter in the picker. False when no theme file has it.
const keepTheme = (choice: string) => {
	if (!switchTheme(choice)) return false;
	updateConfigFile({ theme: choice }).catch((error: unknown) =>
		showError(translate("themes.keepFailed", { reason: errorText(error) })),
	);
	return true;
};

export {
	currentChoice,
	keepTheme,
	startingChoice,
	switchTheme,
	THEME_CHOICES,
	theme,
};
