import { describe, expect, it } from "vitest"
import type { Passage } from "./corpus.ts"
import { markPlaces, problemWithName, type PlaceName } from "./place-names.ts"
import type { PlaceReference } from "./place-references.ts"
import type { Place, PlaceId } from "./places.ts"

const passage = (locator: string, ...blocks: string[]) =>
  ({ locator, blocks }) as unknown as Passage

const name = (
  form: string,
  place = "pleiades:1",
  extra: Partial<PlaceName> = {},
): PlaceName => ({
  form,
  language: "en",
  state: "resolved",
  place: place as PlaceId,
  by: "hand",
  ...extra,
})

const button = (text: string, place = "pleiades:1") =>
  `<button type="button" class="place-ref" data-place="${place}">${text}</button>`

const mark = (
  passages: Passage[],
  names: PlaceName[],
  references: PlaceReference[] = [],
  language = "en",
) => markPlaces(passages, references, names, language, "test")

describe("markPlaces", () => {
  it("marks every occurrence of a resolved form, in every Passage", () => {
    const a = passage("1.1", "Rome and Rome's walls")
    const b = passage("1.2", "back to Rome.")
    const out = mark([a, b], [name("Rome")])
    expect(out.get(a)).toEqual([
      `${button("Rome")} and ${button("Rome")}'s walls`,
    ])
    expect(out.get(b)).toEqual([`back to ${button("Rome")}.`])
  })

  it("prefers the longest form, so no button sits inside another", () => {
    const p = passage("1.1", "Gallia Narbonensis and Gallia")
    const out = mark(
      [p],
      [name("Gallia", "pleiades:1"), name("Gallia Narbonensis", "pleiades:2")],
    )
    expect(out.get(p)).toEqual([
      `${button("Gallia Narbonensis", "pleiades:2")} and ${button("Gallia")}`,
    ])
  })

  it("marks whole words only, outside tags, note references and links", () => {
    const p = passage(
      "1.1",
      '<i title="Roma">Romanus</i> <a href="#x">Roma</a><sup class="nref">Roma</sup> Roma',
    )
    expect(mark([p], [name("Roma")]).get(p)?.[0]).toBe(
      `<i title="Roma">Romanus</i> <a href="#x">Roma</a><sup class="nref">Roma</sup> ${button("Roma")}`,
    )
  })

  it("marks only forms in the Edition's language, and only resolved ones", () => {
    const p = passage("1.1", "Roma Alexandria")
    const names = [
      name("Roma", "pleiades:1", { language: "la" }),
      name("Alexandria", undefined, {
        state: "ambiguous",
        place: undefined,
        candidates: ["pleiades:2", "pleiades:3"] as PlaceId[],
      }),
    ]
    expect(mark([p], names).get(p)).toEqual(["Roma Alexandria"])
    expect(mark([p], names, [], "la").get(p)).toEqual([
      `${button("Roma")} Alexandria`,
    ])
  })

  it("leaves an Edition's exception alone and marks the rest", () => {
    const p = passage("1.1", "Philippi fought near Philippi.")
    const exception: PlaceReference = {
      locator: "1.1",
      text: "Philippi",
      occurrence: 1,
      state: "not-a-place",
      explicit: true,
      by: "hand",
    }
    expect(mark([p], [name("Philippi")], [exception]).get(p)).toEqual([
      `Philippi fought near ${button("Philippi")}.`,
    ])
  })

  it("does not mark again what an Edition's own reference marked", () => {
    const p = passage("1.8", "Ctesiphon")
    const reference: PlaceReference = {
      locator: "1.8",
      text: "Ctesiphon",
      state: "resolved",
      place: "pleiades:893976",
      explicit: true,
      by: "hand",
    }
    expect(
      mark([p], [name("Ctesiphon", "pleiades:893976")], [reference]).get(p),
    ).toEqual([button("Ctesiphon", "pleiades:893976")])
  })
})

describe("problemWithName", () => {
  const places = new Map([
    ["pleiades:1" as PlaceId, {} as Place],
    ["pleiades:2" as PlaceId, {} as Place],
  ])

  it("accepts a complete name and a rejected candidate", () => {
    expect(problemWithName(name("Rome"), places)).toBeUndefined()
    expect(
      problemWithName(
        name("Mars", undefined, { state: "not-a-place", place: undefined }),
        places,
      ),
    ).toBeUndefined()
  })

  it("refuses an incomplete name", () => {
    expect(problemWithName(name("Rome", "pleiades:404"), places)).toMatch(
      /not in the snapshot/,
    )
    expect(problemWithName(name(" Rome"), places)).toMatch(/spaces/)
    expect(
      problemWithName(
        name("X", undefined, {
          state: "ambiguous",
          place: undefined,
          candidates: ["pleiades:1"] as PlaceId[],
        }),
        places,
      ),
    ).toMatch(/two or more/)
  })
})
