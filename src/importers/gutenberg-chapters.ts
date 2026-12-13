// A Project Gutenberg translation that heads each chapter with
// <h3 id="CHAPTER_4_12"> (book 4, chapter 12): Shilleto's Pausanias (Bohn,
// 1886), in two volumes, an intake zip each in reading order. A Passage is a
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
import { inlineHtml, notesFor, plainText, readIntakeHtml } from "./gutenberg.ts"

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
    for (const el of $("h2, h3, p").toArray()) {
      if (el.name !== "p") {
        const [, book, chapter] =
          /^CHAPTER_(\d+)_(\d+)$/.exec(el.attribs.id ?? "") ?? []
        if (!book || !chapter) {
          current = undefined
          continue
        }
        const first = !divisions.some((d) => d.locator === book)
        if (first) divisions.push({ locator: book, label: `Book ${book}` })
        current = {
          locator: `${book}.${chapter}`,
          headings: first
            ? [{ kind: "division", html: `Book ${book}`, editorial: false }]
            : [],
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
