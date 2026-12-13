// A Project Gutenberg translation that heads each chapter with
// <h3 id="CHAPTER_4_12"> (book 4, chapter 12): Shilleto's Pausanias (Bohn,
// 1886), in two volumes, an intake zip each in reading order; or with an
// <h2> "BOOK IV." and <h3> "CHAPTER XII." and the chapter's title after it
// (Chinnock's Arrian, 1884), the title kept as the chapter's heading. A Passage is a
// chapter, `4.12`, its paragraphs the chapter's; a section Locator such as
// `4.12.3` lands on it. Any other heading (the index, a volume's preface or
// footnotes) ends the chapter before it. The translator's footnotes,
// <div class="footnote"> opened by <a id="Footnote_7">, are the notes of the
// chapter that refers to them.

import type { Element } from "domhandler"
import type {
  Division,
  EditionSource,
  ImportedEdition,
  Passage,
} from "../corpus.ts"
import {
  escapeHtml,
  inlineHtml,
  notesFor,
  plainText,
  readIntakeHtml,
  romanToInt,
} from "./gutenberg.ts"

export function importGutenbergChapters(
  source: EditionSource,
): ImportedEdition {
  const divisions: Division[] = []
  const passages: Omit<Passage, "flags">[] = []
  for (const archive of source.archives) {
    const $ = readIntakeHtml(archive)
    const options = {
      noteRef: (el: Element) =>
        /\bfnanchor\b/.test(el.attribs.class ?? "")
          ? (el.attribs.href ?? "").replace("#Footnote_", "")
          : undefined,
      drop: (el: Element) => /\bpagenum\b/.test(el.attribs.class ?? ""),
    }
    const notes = new Map<string, string>()
    for (const div of $("div.footnote").toArray()) {
      const id = $(div).find("a[id^=Footnote_]").first().attr("id")
      if (!id) continue
      $(div).find("a.label").remove()
      notes.set(
        id.replace("Footnote_", ""),
        inlineHtml($, $(div).find("p").contents(), options).trim(),
      )
    }
    const own: Omit<Passage, "flags">[] = []
    let current: Omit<Passage, "flags"> | undefined
    let named = ""
    for (const el of $("h2, h3, p").toArray()) {
      if (el.name !== "p") {
        const heading = $(el).text().replace(/\s+/g, " ").trim()
        const titled = /^BOOK ([IVXL]+)\.$/.exec(heading)?.[1]
        if (titled) named = String(romanToInt(titled))
        // An id, where the heading has one, names the chapter.
        const byId = /^CHAPTER_(\d+)_(\d+)$/.exec(el.attribs.id ?? "")
        const byText = byId
          ? null
          : /^CHAPTER ([IVXL]+)\.\s*(.*)$/.exec(heading)
        // The author's own preface ("ARRIAN'S PREFACE."), before Book 1.
        const preface = /^\S+['’]S PREFACE\.?$/.test(heading)
        const [, book, chapter] =
          byId ??
          (byText
            ? ["", named, String(romanToInt(byText[1] ?? ""))]
            : preface
              ? ["", "1", "pr"]
              : [])
        if (!book || !chapter) {
          current = undefined
          continue
        }
        const first = !divisions.some((d) => d.locator === book)
        if (first) divisions.push({ locator: book, label: `Book ${book}` })
        current = {
          locator: `${book}.${chapter}`,
          headings: [
            ...(first
              ? [
                  {
                    kind: "division" as const,
                    html: `Book ${book}`,
                    editorial: false,
                  },
                ]
              : []),
            ...(byText?.[2]
              ? [
                  {
                    kind: "section" as const,
                    html: escapeHtml(byText[2]),
                    editorial: true,
                  },
                ]
              : []),
          ],
          division: book,
          blocks: [],
          notes: [],
          text: "",
        }
        own.push(current)
        continue
      }
      if (!current || $(el).closest(".footnote").length) continue
      const html = inlineHtml($, $(el).contents(), options).trim()
      if (plainText(html)) current.blocks.push(html)
    }
    for (const p of own) {
      p.notes = notesFor(p.blocks.join(" "), notes)
      p.text = plainText(p.blocks.join(" "))
    }
    passages.push(...own)
  }
  return { divisions, passages, editorial: [] }
}
