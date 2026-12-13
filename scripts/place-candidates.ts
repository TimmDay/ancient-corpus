// pnpm place-candidates <author/title> [--json]: the word forms in a Work's
// Editions that may name a Place, for review into its name list
// (src/place-names.ts). No model: a lookup against the Pleiades snapshot.
//
// - A form matches when, with accents and case folded, it is one of a
//   Place's names ("Nisibis", "Roma", "Rome").
// - In an Edition in the Work's original language, inflected forms
//   ("Romam", "Κτησιφῶντα") are found from the Places already resolved in a
//   translation at the same Locator: a word there whose stem matches one of
//   those Places' names.
//
// Forms already in the name list, in any state, are not proposed again.

import {
  REPO_ROOT,
  hasEditionText,
  loadWorks,
  readEditionText,
  type Work,
} from "../src/corpus.ts"
import { isMarkedName, readPlaceNames } from "../src/place-names.ts"
import { readPlaces, type Place, type PlaceId } from "../src/places.ts"
import path from "node:path"

export type Candidate = {
  form: string
  language: string
  count: number
  /** The first Locator it occurs at, and a little of its context. */
  first: string
  context: string
  /** "name": it is a Place's name; "stem": an inflected form of a Place resolved at the same Locator in a translation. */
  match: "name" | "stem"
  places: PlaceId[]
}

/** Accents, case, and Latin i/j and u/v folded, for comparing names. */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/j/g, "i")
    .replace(/v/g, "u")
    .replace(/ς/g, "σ")
}

/** A Passage's text without markup or note references. */
export function plainText(html: string): string {
  return html
    .replace(/<sup class="nref">.*?<\/sup>/gs, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
}

/** Capitalised words, and runs of two or three of them ("Gallia Narbonensis"). */
export function capitalisedRuns(text: string): string[] {
  const words = [...text.matchAll(/[\p{L}\p{M}]+|[^\p{L}\p{M}\s]+|\s+/gu)].map(
    (m) => m[0],
  )
  const runs: string[] = []
  const isCapital = (w: string | undefined) =>
    !!w && /^\p{Lu}/u.test(w) && w.length > 1
  for (let i = 0; i < words.length; i++) {
    if (!isCapital(words[i])) continue
    let run = words[i] as string
    runs.push(run)
    for (let j = i + 2, n = 1; n < 3 && words[j - 1] === " "; j += 2, n++) {
      if (!isCapital(words[j])) break
      run += ` ${words[j]}`
      runs.push(run)
    }
  }
  return runs
}

/** Whether `word` reads as an inflected form of `name`: the same stem, a short ending. */
export function sameStem(word: string, name: string): boolean {
  const a = fold(word)
  const b = fold(name)
  if (a === b) return true
  if (a.length < 4 || b.length < 4) return false
  let common = 0
  while (common < a.length && a[common] === b[common]) common++
  return (
    common >= Math.max(4, b.length - 3) &&
    a.length - common <= 4 &&
    a.length >= b.length - 2
  )
}

/**
 * English names that translators use and Pleiades does not list, with the
 * Place each usually means. Only a proposal: the review still judges each.
 */
export const EXONYMS: Record<string, PlaceId> = {
  Alps: "pleiades:783",
  Asurestan: "pleiades:912816",
  Britain: "pleiades:20419",
  Capitol: "pleiades:422865",
  Carrae: "pleiades:658427",
  Celtica: "pleiades:993",
  Cibalis: "pleiades:197207",
  Crete: "pleiades:589748",
  Egypt: "pleiades:981503",
  Emisa: "pleiades:668261",
  Gaul: "pleiades:993",
  Germany: "pleiades:20468",
  Greece: "pleiades:1001896",
  Hebrus: "pleiades:501432",
  Iran: "pleiades:562111623",
  Ister: "pleiades:226577",
  Italy: "pleiades:1052",
  Macedon: "pleiades:491656",
  Mauritania: "pleiades:1119",
  Moesia: "pleiades:992077",
  Palestine: "pleiades:687995",
  Persia: "pleiades:562111623",
  Phoenicia: "pleiades:678334",
  Pityus: "pleiades:857283",
  Rhaetia: "pleiades:981547",
  Rhine: "pleiades:109277",
  Salonae: "pleiades:197488",
  Sardes: "pleiades:550867",
  Spain: "pleiades:1027",
  Tuscany: "pleiades:413122",
}

function nameIndex(places: Map<PlaceId, Place>): Map<string, PlaceId[]> {
  const index = new Map<string, PlaceId[]>()
  for (const [form, id] of Object.entries(EXONYMS))
    if (places.has(id)) index.set(fold(form), [id])
  for (const place of places.values()) {
    const forms = new Set(
      [
        // "Apollonia Pontica/Sozopolis", "*Asia", "[Saveh]": each name, bare.
        ...place.title
          .replace(/\s*\(.*\)$/, "")
          .split("/")
          .map((n) =>
            n
              .replace(/[*[\]?‘’]/g, "")
              .replace(/^(Col|Mun)\. /, "")
              .trim(),
          ),
        ...place.names.map(([n]) => n),
      ]
        .filter((n) => n.length > 2)
        .map(fold),
    )
    for (const form of forms)
      index.set(form, [...(index.get(form) ?? []), place.id])
  }
  return index
}

export function candidates(work: Work): Candidate[] {
  const places = readPlaces()
  const index = nameIndex(places)
  const listed = readPlaceNames(work, () => places)
  const known = new Set(listed.map((n) => `${n.language} ${n.form}`))
  const found = new Map<string, Candidate>()
  const add = (
    form: string,
    language: string,
    locator: string,
    text: string,
    match: Candidate["match"],
    ids: PlaceId[],
  ) => {
    if (known.has(`${language} ${form}`)) return
    const key = `${language} ${form}`
    const seen = found.get(key)
    if (seen) {
      seen.count++
      for (const id of ids) if (!seen.places.includes(id)) seen.places.push(id)
      return
    }
    const at = text.indexOf(form)
    found.set(key, {
      form,
      language,
      count: 1,
      first: locator,
      context: text
        .slice(Math.max(0, at - 40), at + form.length + 40)
        .replace(/\s+/g, " ")
        .trim(),
      match,
      places: [...ids],
    })
  }

  // Places resolved in a translation, by Locator: what the original's
  // inflected forms are looked for against.
  const resolvedAt = new Map<string, Set<PlaceId>>()
  // An unpublished Edition's text may not be on this machine.
  const editions = work.editions.filter((e) => hasEditionText(work, e))
  const translations = editions.filter(
    (e) => e.language !== work.originalLanguage,
  )
  for (const edition of translations) {
    const forms = listed.filter(
      (n) => n.language === edition.language && isMarkedName(n),
    )
    for (const passage of readEditionText(work, edition).passages) {
      const words = new Set(
        capitalisedRuns(plainText(passage.blocks.join(" "))),
      )
      for (const name of forms)
        if (words.has(name.form) && name.place) {
          const set = resolvedAt.get(passage.locator) ?? new Set()
          set.add(name.place)
          resolvedAt.set(passage.locator, set)
        }
    }
  }

  for (const edition of editions) {
    const text = readEditionText(work, edition)
    const original = edition.language === work.originalLanguage
    for (const passage of text.passages) {
      const plain = plainText(passage.blocks.join(" "))
      for (const run of capitalisedRuns(plain)) {
        const ids = index.get(fold(run))
        if (ids) {
          add(run, edition.language, passage.locator, plain, "name", ids)
          continue
        }
        if (!original || run.includes(" ")) continue
        const aligned = [...(resolvedAt.get(passage.locator) ?? [])].filter(
          (id) => {
            const place = places.get(id)
            return (
              !!place &&
              [place.title, ...place.names.map(([n]) => n)].some((n) =>
                sameStem(run, n),
              )
            )
          },
        )
        if (aligned.length)
          add(run, edition.language, passage.locator, plain, "stem", aligned)
      }
    }
  }
  return [...found.values()].sort(
    (a, b) =>
      a.language.localeCompare(b.language) ||
      b.count - a.count ||
      a.form.localeCompare(b.form),
  )
}

/** One line a candidate, short enough to review a Work's worth in one sitting. */
function describe(candidate: Candidate, places: Map<PlaceId, Place>): string {
  const options = candidate.places
    .map((id) => places.get(id))
    .filter((p): p is Place => !!p)
    // Located, settled, precise Places first: the likelier reading.
    .sort(
      (a, b) =>
        Number(!a.point) - Number(!b.point) ||
        Number(a.precision !== "precise") - Number(b.precision !== "precise") ||
        b.names.length - a.names.length,
    )
  const shown = options
    .slice(0, 6)
    .map(
      (p) =>
        `${p.id.slice(9)} ${p.title} [${p.types.slice(0, 2).join(",")}${p.extent ? ",outline" : ""}${p.point ? "" : ",unlocated"}]`,
    )
    .join(" | ")
  const more = options.length > 6 ? ` +${options.length - 6}` : ""
  return `${candidate.language}\t${candidate.match === "stem" ? "~" : ""}${candidate.form}\t${candidate.count}\t${candidate.first}\t${shown}${more}\t${candidate.context}`
}

if (import.meta.main) {
  const slug = process.argv[2]
  const work = loadWorks().find((w) => w.slug === slug)
  if (!work)
    throw new Error(
      `Usage: pnpm place-candidates <author/title> (no Work ${slug ?? ""})`,
    )
  const found = candidates(work)
  if (process.argv.includes("--json"))
    console.log(JSON.stringify(found, null, 2))
  else {
    const places = readPlaces()
    for (const c of found) console.log(describe(c, places))
  }
  console.error(
    `${found.length} candidates in ${path.relative(REPO_ROOT, path.join("works", work.slug))}`,
  )
}
