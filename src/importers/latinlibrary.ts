// Texts from The Latin Library (thelatinlibrary.com), one saved page in an
// intake zip. A chapter opens a <p> with <a name="N"></a><b>N</b>, or with
// "[N]" (Lactantius); its sections are <font size="-1"><sup>M</sup></font>, or
// <span style="font-size: 80%;">M</span>. Passages are chapters: a
// section Locator such as `27.7` lands on its chapter. Section numbers are
// dropped from the text, as in the other Latin Editions. Bold is a chapter
// number, or (Orosius) the names of places, which are kept.
//
// A Work in several books (Orosius) is one saved page per book, one archive
// each in reading order: Locators are `book.chapter`, and text before a
// book's first chapter is its preface, `1.praef`, whether the site labels it
// "[Prologus]", "[Praef.]" or not at all.

import { load } from "cheerio"
import type { Element } from "domhandler"
import type {
  Division,
  EditionSource,
  ImportedEdition,
  IntakeArchive,
  Passage,
} from "../corpus.ts"
import {
  escapeHtml,
  plainText,
  readIntakeHtml,
  romanToInt,
} from "./gutenberg.ts"

export function importLatinLibrary(source: EditionSource): ImportedEdition {
  if (source.archives.length === 1 && source.archives[0])
    return {
      divisions: [],
      passages: chapters(source.archives[0], ""),
      editorial: [],
    }
  const divisions: Division[] = []
  const passages: Omit<Passage, "flags">[] = []
  source.archives.forEach((archive, i) => {
    const book = String(i + 1)
    const label = `Book ${book}`
    divisions.push({ locator: book, label })
    const inBook = chapters(archive, book)
    inBook[0]?.headings.push({
      kind: "division",
      html: label,
      editorial: false,
    })
    passages.push(...inBook)
  })
  return { divisions, passages, editorial: [] }
}

/** One page's chapters; in a book of a longer Work, with its preface first. */
function chapters(
  archive: IntakeArchive,
  book: string,
): Omit<Passage, "flags">[] {
  const $ = readIntakeHtml(archive)
  const passages: Omit<Passage, "flags">[] = []
  let current: Omit<Passage, "flags"> | undefined
  const start = (n: string) => {
    current = {
      locator: book ? `${book}.${n}` : n,
      headings: [],
      division: book,
      blocks: [],
      notes: [],
      text: "",
    }
    passages.push(current)
  }
  for (const p of $("p").toArray() as Element[]) {
    // Justin marks chapters in Roman numerals, "[XII]".
    // From Book 3 on, Justin's "XII. " without brackets, which counts only as
    // the next chapter: "C. Marius" opens a paragraph of Orosius.
    const opening = /^\s*(?:\[(\d+|[IVXLC]+)\]|([IVXLC]+)\.\s)/.exec(
      $(p).text(),
    )
    const bare = opening?.[2]
    // A numeral the site leaves out (Justin 7.3) lets the next run ahead.
    const last = Number(/\.?(\d+)$/.exec(current?.locator ?? "")?.[1] ?? 0)
    const value = bare ? romanToInt(bare) : 0
    const opensBare = !opening?.[1] && value > last && value <= last + 3
    const marked = opening?.[1] ?? (opensBare ? bare : undefined)
    const anchor =
      $(p).children("a[name]").first().attr("name") ??
      (marked && /^\d+$/.test(marked)
        ? marked
        : marked && String(romanToInt(marked)))
    if (anchor && /^\d+$/.test(anchor)) {
      start(anchor)
    } else if (/border/.test($(p).attr("class") ?? "")) {
      // The rule before the site's footer ends the text.
      current = undefined
    } else if (book && !passages.length && !$(p).attr("class")) {
      start("praef")
    }
    if (!current) continue
    $(p).find("a[name], sup, font, span[style*='font-size']").remove()
    $(p)
      .find("b")
      .filter((_, b) => /^\s*\d+\s*$/.test($(b).text()))
      .remove()
    const text = $(p)
      .text()
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^\[(?:\d+|[IVXLC]+|Prologus|Praef\.)\] /, "")
      .replace(opensBare ? /^[IVXLC]+\.\s/ : /^$/, "")
      // A paragraph inside a chapter opens with a broken tag, "17</sup></font>",
      // which leaves its section number as text.
      .replace(/^\d+ /, "")
    if (text) current.blocks.push(escapeHtml(text))
  }
  for (const passage of passages)
    passage.text = plainText(passage.blocks.join(" "))
  return passages.filter((p) => p.blocks.length)
}

/**
 * A Work numbered by section alone (Jordanes's Romana, in Mommsen's numbers):
 * each section opens with <b>N</b>, anywhere in a paragraph, and runs on
 * across paragraphs until the next. A Passage is a section.
 */
export function importLatinLibrarySections(
  source: EditionSource,
): ImportedEdition {
  const archive = source.archives[0]
  if (!archive || source.archives.length > 1)
    throw new Error("Expected one saved page")
  const $ = readIntakeHtml(archive)
  const passages: Omit<Passage, "flags">[] = []
  for (const p of $("p").toArray() as Element[]) {
    // The rule before the site's footer ends the text (another heads it).
    if (/border/.test($(p).attr("class") ?? "") && passages.length) break
    const pieces = ($(p).html() ?? "").split(/<b>\s*(\d+)\s*<\/b>/i)
    const lead = plainOf(pieces[0] ?? "")
    if (lead) passages.at(-1)?.blocks.push(escapeHtml(lead))
    for (let i = 1; i < pieces.length; i += 2) {
      const text = plainOf(pieces[i + 1] ?? "")
      passages.push({
        locator: pieces[i] ?? "",
        headings: [],
        division: "",
        blocks: text ? [escapeHtml(text)] : [],
        notes: [],
        text: "",
      })
    }
  }
  for (const passage of passages)
    passage.text = plainText(passage.blocks.join(" "))
  return { divisions: [], passages, editorial: [] }
}

function plainOf(html: string): string {
  return load(`<p>${html}</p>`).text().replace(/\s+/g, " ").trim()
}
