---

name: code-cleanup
description: Use for a behaviour-preserving cleanup pass over this app's source — trigger on "cleanup pass", "clean up", "code quality pass", "technical debt", "reorganise the folders", or the checklist (names, declaration order, helpers, duplicates, public libraries, prose, tool versions, dead code, readability, constants, folders). Also use when reviewing a diff against those points. It turns the checklist in AGENTS.md › Code conventions into an inventory, one change per point, and the gates.
---

# Code cleanup pass

A cleanup pass changes how code reads, never what it does: the same screens, the same keys, the same requests to the server, and any tests stay green without edits (a test that has to change is a behaviour change — stop and say so; a test that pinned deleted hand-rolled logic is deleted with it).

The end goal is the least custom code to maintain. The question for each helper, signal, wrapper and test is not "is it tidy?" but "does anything still need it?" — and a library swap is never finished at the 1:1 port: once the library is in, re-ask the question for everything that surrounded the hand-rolled version and delete what no longer has a consumer.

## 1. Inventory before editing

Measure before touching a file. Grep `src/` and `index.tsx` (skip `*.test.ts`) for each mechanical smell and write down the hits as _checklist point → file → what_:

- **Imports** — `from '../`, `from "./`: every import of another file reads `@/…` with its extension.
- **Folders** — count the files each folder holds directly (`git ls-files -co --exclude-standard | sed 's|/[^/]*$||' | sort | uniq -c | sort -rn`); list whatever is not the kind its folder holds (state or a helper among the components, a screen under `components/`), and files loose at the root of `src/`. For a folder on the list, print who imports each of its modules: the modules only one screen reaches are a subfolder, and so are the files that share a prefix.
- **Constants** — repeated string literals that are really a union tag; numbers that carry meaning (widths, page sizes, counts); key names compared inline in keyboard handlers.
- **Copy and theme** — string literals in JSX text or `title=` props that are not `translate(…)`; raw hex colours or named colours outside `themes/`.
- **Names** — one- or two-letter identifiers outside a one-line lambda, and three-letter abbreviations only their author reads.
- **Duplicates** — the same function name defined in more than one file; the same `map / filter` chain, registry or type written twice (panes and lists are the likely place).
- **Ladders and long bodies** — `} else if` chains over one discriminant; components and functions longer than ~80 lines.
- **Prose** — any comment that narrates history ("used to", "previously", "no longer"), restates a value the code owns, or names an issue, skill or file path it cannot read correctly without. Check `README.md` against `justfile` and `package.json`: a command it lists that the code changed is a mirror.
- **Libraries** — hand-rolled caches (`expiresAt`, `inFlight`), retry loops, `AbortController` + `setTimeout`, `[...new Set()]`, `for (i += N) slice`, `Math.max(min, Math.min(…))`, hand-written pagination or debouncing, `createSignal` + `createEffect` that fetches (→ `createResource`): every one is a library candidate (table under point 5).
- **Versions and dead code** — `bun outdated`; `bunx knip` (must already be silent; anything it reports is the first change).

Then read the largest files top to bottom (`wc -l $(git ls-files 'src/**') | sort -n | tail`) — no grep sees a bad name that is three letters long, a copied derivation with different spelling, or a comment that narrates. Decide what stays; what stays, with the reason, goes in the summary under **Checked, left alone**.

For anything repetitive (an idiom → one helper, scoped renames, moving declarations) write a throwaway script in the scratchpad — never in the repo — that matches the exact text, asserts the match count, and lets Biome re-format. For declaration order, list the top-level `function`, `const` component and `UPPER_SNAKE` declarations with their line numbers, move each constant above the first function and each helper above the statement that first calls it, and re-list until nothing is out of place.

A scoped rename goes through the TypeScript language service, not a regex: a scratchpad script that opens `tsconfig.json`, finds the declaration by file + line + name and applies `findRenameLocations` with prefix/suffix text, so shorthand properties and shadowed names come out right. TypeScript 7 has no JavaScript API: install `typescript@6` into the scratchpad (`npm install --prefix <scratchpad> typescript@6`) and require it from there.

A move goes through a script too: the list of `old → new` paths, an assertion that every old path exists and no new one does, then each importer rewritten by its exact quoted specifier (`"@/state/filters.ts"` → `"@/state/library/filters.ts"`), with an assertion that every moved module had at least one importer rewritten. Biome then re-orders the imports. The script does not see prose that names the old path (README, comments, this skill), configuration keyed on a path (`biome.json` `includes`, `knip.json`), or code that reads a file by its path (theme JSON loading). jj does not follow a rename through a rebase: keep the script until the change lands, and if `main` edited a moved file, start from the new `main` and run it again rather than resolving by hand.

## 2. The checklist

Each point is one jj change, `refactor: <what>` (Conventional Commits), so a surprise can be bisected. Order matters little except: constants and duplicates before helper extraction (so the helper is written once), dead code last (extraction leaves orphans).

**The points and the rules themselves live in AGENTS.md › Code conventions** — this skill deliberately does not restate them. Each bullet there carries its own `Exempt:` clause; those are load-bearing.

| Point                                     | Work it in this order                                                                                           |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Constants (incl. union tags, copy, theme) | first — a later helper extraction should move a named constant, not a literal                                   |
| Duplicates                                | early, so the helper that replaces them is written once                                                         |
| Helpers                                   | after duplicates are known                                                                                      |
| Public libraries                          | after helpers: the library often deletes the helper                                                             |
| Names                                     | any time; mechanical, and cheapest to review alone                                                              |
| Declaration order                         | any time; pure movement                                                                                         |
| Prose                                     | any time                                                                                                        |
| Readability                               | any time                                                                                                        |
| Tool versions                             | reviewed here, but the bumps go in their own change                                                             |
| Dead code                                 | LAST of the edits — every extraction above leaves orphans                                                       |
| Folders                                   | after everything else, one change per folder split: a move touches the import lines of every file that reads it |

### Library candidates (point 5)

| Hand-rolled pattern in the inventory                                                               | Use instead                                                                                       |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `createSignal` + `createEffect`/`onMount` that fetches and stores the result, manual loading flags | `createResource` (`loading`, `error`, `refetch`, `mutate`)                                        |
| page counters + "see more" accumulation                                                            | `@solid-primitives/pagination` (`createInfiniteScroll`), or one helper if it does not fit OpenTUI |
| keyed `Map` + `expiresAt` + sweep / cap                                                            | `lru-cache` (`max`, `ttl`)                                                                        |
| "fetch once, reuse for N minutes, dedupe concurrent callers"                                       | `cache-manager` `createCache({ ttl }).wrap(key, fn)`                                              |
| "at most N requests in flight"                                                                     | `p-limit`                                                                                         |
| retry loop with backoff                                                                            | `p-retry`                                                                                         |
| `AbortController` + `setTimeout` around `fetch`                                                    | `AbortSignal.timeout` / `AbortSignal.any` (platform)                                              |
| `for (i += N) slice`, `[...new Set()]`, manual sort comparators, deep equal / clone                | `es-toolkit` (`chunk`, `uniq`, `uniqBy`, `orderBy`, `isEqual`, `cloneDeep`)                       |
| `Map` accumulate-then-`values()` / `entries()`                                                     | `Map.groupBy` (platform, insertion-ordered)                                                       |
| `Record = {}` + `for` accumulate                                                                   | `Object.fromEntries(xs.map(…))` (platform)                                                        |
| `clearTimeout` / `setTimeout` trailing-edge batch (search-as-you-type)                             | `es-toolkit` `debounce`, or `@solid-primitives/scheduled`                                         |
| `Math.max(min, Math.min(x, max))` (list index clamping)                                            | `es-toolkit` `clamp(x, min, max)`                                                                 |
| durations formatted by hand (`mm:ss`)                                                              | `date-fns` (`formatDuration`, `intervalToDuration`)                                               |
| ad-hoc JSON shape checks (config, theme files)                                                     | `zod`                                                                                             |

Evaluate a candidate before adopting: a release in the last year, version 1.x or later, roughly a million weekly downloads (or the reference implementation of its niche), TypeScript types shipped, ESM, zero or few dependencies. `npm view <pkg> version time.modified dependencies peerDependencies` (check it accepts the installed `solid-js`) and `curl -s https://api.npmjs.org/downloads/point/last-week/<pkg>`.

## 3. Gates, per change

```bash
just check; echo rc=$?              # Biome, then knip — read the rc
bunx tsc --noEmit; echo rc=$?
bun test; echo rc=$?                # once the app has tests
```

No check above renders a pane, so a wrong accessor, a lost reactive read or a mistyped key only shows on screen. Before the first edit, record a baseline of the screens and compare every change against it:

- Script the app in OpenTUI's test renderer (`testRender` from `@opentui/solid`), as a throwaway `.tsx` walk in the scratchpad, copied into the app folder for the run (the `@/` alias resolves from there) and deleted after. Walk every pane the pass touches and press every key those panes bind, the `shift+` and `ctrl+` ones included, capturing `JSON.stringify(captureSpans())` (text and colours; covers render as half-block characters, so they compare too) after each step.
  - A fixed size: `testRender(…, { width, height, kittyKeyboard: true })`. A Rex window in the background follows the size of the app's window, and one resize mid-run changes every later screen. Without the kitty keyboard, `ctrl+h` arrives as backspace.
  - `mockInput.pressKey` takes a character or a `KeyCodes` name (`RETURN`, `ESCAPE`, `ARROW_DOWN`, `" "` for space): any other name is typed letter by letter, and its letters are keys of their own (`"down"` types an `o`).
  - Capture once the screen settles: unchanged for a few seconds and no "Loading…" on it. The server sometimes takes seconds to answer, and a fixed sleep then captures a list half loaded.
  - mpv plays for real: set the volume to 0 (`-` twenty times) before anything plays.
- Record the baseline from the revision before the pass, in a second jj workspace (`jj workspace add --revision <rev>`, then `bun install --frozen-lockfile`), so the comparison is always against untouched code. Run it twice: a screen that differs between the two runs (random songs, the recently played list that the walk's own playing changes) stays out of the comparison.
- Prove that the comparison catches a change before trusting it: break one width and one key on purpose, check that the screens you expect differ, then restore them.
- Commit a change only when its screens are byte-identical (`cmd && jj commit`, never `;`). What the capture cannot show (album covers, a gallery too tall for the terminal) goes in the summary as unchecked.

## 4. Summary shape

When the pass is done, report:

1. **Summary** — "No behaviour change", and how it was checked.
2. **Changes** — a table `checklist point → change → jj change id`, with counts (`12 sites`, `147 → 98 lines`).
3. **Validation** — the gate list with results.
4. **Checked, left alone** — what the inventory found and why it stays.
5. **Follow-ups** — what deserves its own change (a dependency bump, a shared primitive).

## 5. Afterwards

If a point produced a rule the checklist did not already state, add it to AGENTS.md › Code conventions as one bullet (replace, never annotate) — that file is the only copy.
