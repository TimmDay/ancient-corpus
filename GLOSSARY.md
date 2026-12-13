# Ancient corpus

A public reading reference of ancient texts: the full text of each Work, which other apps link into at a given Locator. The corpus is the authority for which Works exist and what they are called.

## Language

**Work**:
A citable text identified by its author and title (e.g. Eutropius, _Breviarium historiae Romanae_), one per text regardless of language.
_Avoid_: Book, source, text (for the whole thing)

**Edition**:
One published form of a Work, in one language: the original text or a particular translation, including one this project makes itself where no free translation exists. A Work may have several. One is preferred, normally one in the language the Work was written in: a link that names no language lands there, and a link that asks for a language the Work has no Edition in lands there too.
_Avoid_: Translation, version, copy

**Locator**:
The position inside a Work, written the way that Work is conventionally cited (e.g. `9.9`, `Augustus 3`, a range `9.9–10`). Each Passage has exactly one canonical Locator; every other spelling is a Locator alias. In a collection of Lives the Locator starts with the subject's name, without "Life of" (`Augustus 5`, `Aurelian 25.3`). Where a book starts its chapter numbers again, the second run is named in brackets after the chapter (`80.1(Alexander)`), and so is a second version of chapters already given (`60.32(epitome)`). A poem cited by line names each Passage by its first line (`13.13`), and a Locator naming any line lands on the Passage that holds it (`13.15`).
_Avoid_: Citation (for this part alone), page, passage reference

**Passage**:
The text at one Locator that an Edition actually marks: the finest unit a link can land on and highlight. Passages appear in the order the translator printed them, even where that is not number order. A Passage the translator prints in more than one place, interrupted by other chapters, is still one Passage at one Locator.
_Avoid_: Chunk, segment, section (as a generic term)

**Sentence**:
A grammatical sentence within a Passage of one Edition, numbered from 1 in the order the Edition prints them. Its number is not canonical: it only lets a link point at part of a Passage in that Edition (`9.2@3`, or a run `9.2@3-7`). A Sentence link is read in whichever Edition the link lands in.
_Avoid_: Line, clause, verse (for this)

**Finding**:
A Passage, or Sentences within it, returned for a question, with a note on why it is relevant to that question.
_Avoid_: Hit, match, result (for this), chunk

**Coverage**:
The Works that have an Edition in the corpus, and so can be searched. An answer states its Coverage, so a Work not yet in the corpus is not mistaken for silence in the sources.
_Avoid_: Scope, index (for this)

**Catalogue**:
The list of ancient sources for the coin cabinet's period (Creation to 457), each with where it stands in the corpus: in it with English, in it in the original only, listed with no text yet, or not here. It includes sources the corpus does not have, so a gap is visible.
_Avoid_: Inventory, bibliography, source list

**Period covered**:
The span of years whose events a Work narrates, as distinct from when it was written; each of its divisions can have its own (Dio's Book 79 covers 217 to 218).
_Avoid_: Date, era, timeframe

**Editorial matter**:
Content of an Edition that is not the Work's own text (a translator's introduction, a commentary, a vocabulary). It has no Locator, so no link lands on it.
_Avoid_: Front matter, apparatus, extras

**Annotation**:
A modern note on a Passage or range of a Work, ours rather than the source's: most often it says who or what a Passage means when it does not name them (the Sibylline Oracle's "young Ares" is Gordian III). Every Annotation cites its sources or is marked as our unsupported amateur interpretation. It belongs to the Work, so it shows beside the Passage in every Edition, and search finds the Passage through it, but it is never part of the Passage's text.
_Avoid_: Comment, gloss, commentary, note (a Note is the Edition's own footnote)

**Flag**:
A suspicion, raised when an Edition is imported, that a Passage does not match the printed source (it swallowed its neighbour, or ran on into Editorial matter). It is settled by checking the source, never by choosing a Locator. Until then the flagged Passage is published with a warning.
_Avoid_: Warning, error, issue

**Correction**:
A recorded editorial fix to an Edition's imported Passages (a split, a merge, a move to where the source prints it, a text fix, or an accepted Flag with its reason). Corrections are reapplied every time the Edition is imported.
_Avoid_: Patch, override, manual edit

**Suggestion**:
A proposed answer to a Flag, found by checking the printed source, with the page it was read from and the Corrections it would make. It becomes Corrections only when the owner confirms it.
_Avoid_: Auto-fix, guess

**Locator alias**:
Another way of writing a Locator that resolves to the same Passage (e.g. `Life of Augustus 3` for `Augustus 3`).
_Avoid_: Synonym, redirect

### Geography

**Place**:
A location with one identity, named by its Pleiades ID, or by our own record where Pleiades has none (marked as ours). A Place may have no known location.
_Avoid_: Location, site, toponym (for the identity)

**Place reference**:
A span of a Passage's text that names or points to a Place ("Amida", "the city"). It asserts nothing by itself.
_Avoid_: Toponym, place name, mention

**Name list**:
A Work's verdict on each form a Place's name takes in its Editions ("Rome", "Romam", "Ῥώμην"): which Place it names, several it might name, or none. It is judged once per Work, and every occurrence of an accepted form becomes a Place reference, except where an Edition says that one occurrence is not a Place (Philippi the man).
_Avoid_: Gazetteer (that is Pleiades), index, place-name list

**Geographic claim**:
A statement in a Passage about where Places lie relative to each other (a distance, a travel time, a direction, a border, one Place within another, a river's course), so it can be drawn on a map and checked against one. It is asserted when the narrator states it, reported when the narrator attributes it to others ("they say", "as Eratosthenes says"). A reported Claim still counts as the narrator's, since they chose to repeat it, and is also attributed to the named source where there is one.
_Avoid_: Fact, assertion, geographic statement

**Place description**:
A statement in a Passage about what one Place is like (marshy, walled, rich in grain), not where it lies. It is kept but not checked against a map.
_Avoid_: Geographic claim (for this), attribute

**Description tag**:
A term from a curated list (fortified, port, marsh) that classifies a Place description so like ones can be found together. The list grows when no existing tag fits.
_Avoid_: Label, category, keyword

**Unlocated place**:
A Place whose position modern scholarship does not know, investigated through the Geographic claims that mention it.
_Avoid_: Unknown place, lost city
