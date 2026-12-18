import * as i18n from "@solid-primitives/i18n";

import { LOCALE } from "@/config/config.ts";
import { dict as en } from "@/i18n/en.ts";
import { dict as fr } from "@/i18n/fr.ts";
import { tagsOf } from "@/lib/tags.ts";

const dictionaries = { en, fr };
const LANGUAGE = tagsOf(dictionaries);

type Locale = keyof typeof dictionaries;

const normalizeLocale = (raw: string): Locale =>
	raw.toLowerCase().startsWith("fr") ? LANGUAGE.fr : LANGUAGE.en;

const locale: Locale = normalizeLocale(LOCALE);

const dict = i18n.flatten(dictionaries[locale]);

const translate = i18n.translator(() => dict, i18n.resolveTemplate);

type MessageKey = keyof typeof dict;

const pluralRules = new Intl.PluralRules(locale);

type TextKey = {
	[Key in MessageKey]: (typeof dict)[Key] extends string ? Key : never;
}[MessageKey];

const translateCount = (
	keys: { one: TextKey; other: TextKey },
	count: number,
) =>
	translate(pluralRules.select(count) === "one" ? keys.one : keys.other, {
		count,
	});

export type { MessageKey, TextKey };
export { translate, translateCount };
