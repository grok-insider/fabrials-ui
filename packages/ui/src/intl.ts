// The formatters of the page, kept: making one costs thirty times what using it does. No hooks and no browser APIs, so a Server
// Component can call them.

const kept = new Map<string, unknown>();
/** A page needs a few dozen. A server is handed whatever locale and zone a request names, so the store has an end. */
const MOST = 256;

function keep<T>(kind: string, locale: Intl.LocalesArgument, options: object | undefined, make: (locale: Intl.LocalesArgument) => T): T {
  const tag = Array.isArray(locale) ? locale.map(String).join(",") : String(locale ?? "en");
  const key = `${kind} ${tag} ${options ? JSON.stringify(options) : ""}`;
  let known = kept.get(key) as T | undefined;
  if (!known) {
    if (kept.size >= MOST) kept.clear();
    kept.set(key, (known = make(locale ?? "en")));
  }
  return known;
}

/** The number format of a locale (English when there is none), made once for each set of options. */
export const numberFormat = (locale?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions): Intl.NumberFormat =>
  keep("number", locale, options, (tag) => new Intl.NumberFormat(tag, options));

/**
 * The date format of a locale (English when there is none), made once for each set of options. Without a `timeZone` it is that of the
 * device, and made again when the device moves to another.
 */
export const dateFormat = (locale?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
  keep(options?.timeZone ? "date" : `date ${new Date().getTimezoneOffset()}`, locale, options, (tag) => new Intl.DateTimeFormat(tag, options));

/** The relative time format of a locale ("3 minutes ago"), made once for each set of options. */
export const relativeFormat = (locale?: Intl.LocalesArgument, options?: Intl.RelativeTimeFormatOptions): Intl.RelativeTimeFormat =>
  keep("relative", locale, options, (tag) => new Intl.RelativeTimeFormat(tag, options));

/** The list format of a locale ("1 minute 5 seconds"), made once for each set of options. */
export const listFormat = (locale?: Intl.LocalesArgument, options?: Intl.ListFormatOptions): Intl.ListFormat =>
  keep("list", locale, options, (tag) => new Intl.ListFormat(tag as string | string[], options));

/** The plural rules of a locale, made once. */
export const pluralRules = (locale?: Intl.LocalesArgument): Intl.PluralRules =>
  keep("plural", locale, undefined, (tag) => new Intl.PluralRules(tag));

/** The segmenter of a locale, made once for each granularity. */
export const segmenter = (locale: Intl.LocalesArgument | undefined, granularity: "word" | "grapheme" | "sentence"): Intl.Segmenter =>
  keep("segment", locale, { granularity }, (tag) => new Intl.Segmenter(tag, { granularity }));
