// A Work's name list: every form a Place's name takes in the Work's Editions,
// judged once, in works/<author>/<title>/place-names.jsonl. A resolved form is
// marked wherever it occurs in an Edition in its language, so one line fixes
// every occurrence. A form that names a person here and a place there is
// marked, and the exceptions are suppressed in that Edition's
// place-references.jsonl (state "not-a-place"); a form that names several
// Places stays ambiguous and unmarked.

import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { workDir, type Passage, type Work } from "./corpus.ts"
import {
  NOT_A_PLACE_CLOSE,
  NOT_A_PLACE_OPEN,
  markPlaceReferences,
  type PlaceReference,
} from "./place-references.ts"
import type { Place, PlaceId } from "./places.ts"

export type PlaceName = {
  /** The name exactly as the Editions print it, one inflected form a line: "Κτησιφῶντα". */
  form: string
  /** The language of the Editions it is marked in. */
  language: string
  /** "not-a-place": a candidate judged not to name a Place in this Work, kept so it is not proposed again. */
  state: "resolved" | "ambiguous" | "unlocated" | "unidentified" | "not-a-place"
  place?: PlaceId
  candidates?: PlaceId[]
  /** Who judged it: by hand, or a model on a date. */
  by: "hand" | { model: string; date: string }
  /** Why, where the verdict is not obvious. */
  note?: string
}

const STATES = [
  "resolved",
  "ambiguous",
  "unlocated",
  "unidentified",
  "not-a-place",
]

export function placeNamesFile(work: Work): string {
  return path.join(workDir(work.slug), "place-names.jsonl")
}

export function hasPlaceNames(work: Work): boolean {
  return existsSync(placeNamesFile(work))
}

export function problemWithName(
  name: PlaceName,
  places: Map<PlaceId, Place>,
): string | undefined {
  if (!name.form?.trim() || name.form !== name.form.trim())
    return "its form is empty or has spaces around it"
  if (!name.language?.trim()) return "it names no language"
  if (!STATES.includes(name.state))
    return `its state "${name.state}" is not one of ${STATES.join(", ")}`
  if (name.by !== "hand" && !(name.by?.model?.trim() && name.by?.date?.trim()))
    return 'it does not say who judged it: "hand", or a model and a date'
  if ((name.state === "resolved" || name.state === "unlocated") && !name.place)
    return `a ${name.state} name needs a Place`
  if (name.state === "ambiguous" && (name.candidates?.length ?? 0) < 2)
    return "an ambiguous name needs two or more candidates"
  for (const id of [name.place, ...(name.candidates ?? [])])
    if (id && !places.has(id)) return `its Place ${id} is not in the snapshot`
  return undefined
}

/** The Work's name list, refusing a line that is incomplete, unknown to Pleiades, or repeated. */
export function readPlaceNames(
  work: Work,
  readPlaces: () => Map<PlaceId, Place>,
): PlaceName[] {
  const file = placeNamesFile(work)
  if (!existsSync(file)) return []
  const places = readPlaces()
  const seen = new Set<string>()
  return readFileSync(file, "utf8")
    .split("\n")
    .flatMap((line, i) => {
      if (!line.trim()) return []
      const name = JSON.parse(line) as PlaceName
      const key = `${name.language} ${name.form}`
      const problem = seen.has(key)
        ? "the form is listed twice"
        : problemWithName(name, places)
      if (problem)
        throw new Error(
          `${work.slug} place name on line ${i + 1} ("${name.form}"): ${problem}`,
        )
      seen.add(key)
      return [name]
    })
}

/** Marked in the reader: a form we have placed on the map. */
export function isMarkedName(name: PlaceName): boolean {
  return name.state === "resolved"
}

const escapeText = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

// Runs of HTML the name list never marks inside: a note reference's number, a
// Place reference already marked, a suppressed exception, a link; and tags.
const RUNS = new RegExp(
  [
    '<sup class="nref">.*?</sup>',
    '<button type="button" class="place-ref"[^>]*>.*?</button>',
    `${escapeRegExp(NOT_A_PLACE_OPEN)}.*?${escapeRegExp(NOT_A_PLACE_CLOSE)}`,
    "<a\\b[^>]*>.*?</a>",
    "<[^>]*>",
    "[^<]+",
  ].join("|"),
  "gs",
)

/** One pattern for all of an Edition's forms, longest first, so "Gallia Narbonensis" wins over "Gallia". */
function namePattern(forms: string[]): RegExp {
  const alternatives = [...new Set(forms.map(escapeText))]
    .sort((a, b) => b.length - a.length || a.localeCompare(b))
    .map(escapeRegExp)
  return new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${alternatives.join("|")})(?![\\p{L}\\p{N}])`,
    "gu",
  )
}

function markBlock(
  html: string,
  pattern: RegExp,
  placeOf: Map<string, PlaceId>,
): string {
  return html.replace(RUNS, (run) =>
    run.startsWith("<")
      ? run
      : run.replace(
          pattern,
          (form) =>
            `<button type="button" class="place-ref" data-place="${placeOf.get(form)}">${form}</button>`,
        ),
  )
}

const unwrapExceptions = (html: string) =>
  html.split(NOT_A_PLACE_OPEN).join("").split(NOT_A_PLACE_CLOSE).join("")

/**
 * The Passages' blocks with their Place references and every resolved form
 * from the Work's name list in this language marked. The Edition's own
 * references go first: they mark what the list cannot ("the city", one
 * Alexandria of several) and suppress the list where a form is not a Place.
 */
export function markPlaces(
  passages: Passage[],
  references: PlaceReference[],
  names: PlaceName[],
  language: string,
  label: string,
): Map<Passage, string[]> {
  const marked = markPlaceReferences(passages, references, label)
  const placeOf = new Map(
    names
      .filter((n) => n.language === language && isMarkedName(n))
      .map((n) => [escapeText(n.form), n.place as PlaceId]),
  )
  const pattern = placeOf.size ? namePattern([...placeOf.keys()]) : undefined
  for (const [passage, blocks] of marked)
    marked.set(
      passage,
      blocks.map((html) =>
        unwrapExceptions(pattern ? markBlock(html, pattern, placeOf) : html),
      ),
    )
  return marked
}
