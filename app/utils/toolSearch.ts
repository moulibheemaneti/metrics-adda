/// --------------------------------------------------
/// utils/toolSearch.ts
/// --------------------------------------------------
/// Matching for the header's tool search: a query in, the tools that
/// answer it out, best first.
///
/// Deliberately not fuzzy. A typo-tolerant matcher ranks things nobody
/// asked for above things they did, and with twenty-odd tools the cost of
/// a miss is small — the dialog lists every tool when the box is empty,
/// and a query that finds nothing says so. What it does need is to find a
/// tool by the words people actually type, which is what each tool's
/// `keywords` are for: "lbs" finds the weight converter, "guid" the UUID
/// generator.
///
/// Every word of the query has to land somewhere in a tool for the tool to
/// match at all, so adding a word narrows the list rather than widening it.
/// Where it lands decides the order: in the name beats in a keyword beats
/// in the tagline, and a whole word beats the start of one. Only a name is
/// searched inside its words — anywhere else that finds "time" in
/// "centimetres" and the height converter answering a question about time.
///
/// Auto-imported by Nuxt. Tests import it relatively (see test/unit).
/// --------------------------------------------------

import { COPY } from "./copy"
import { TOOLS, type ToolEntry } from "./tools"

/**
 * Fold text into the form both sides are compared in.
 *
 * Lowercase, accents dropped (so "metres" and "métres" agree), and every
 * run of anything that is not a letter or digit collapsed to one space.
 * NFKD is what turns "m²" into "m2" and "½" into "1⁄2" before the strip —
 * the compatibility forms are the ones people cannot type.
 */
export function normaliseSearchText(text: string): string {
   return text
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
}

/** One searchable piece of a tool, already folded. */
interface Field {
   words: string[]
   /** The words run together, so "wordcounter" still finds "Word Counter". */
   compact: string
}

interface IndexedTool {
   tool: ToolEntry
   name: Field
   keywords: Field[]
   /** Tagline and category labels: weak evidence, but evidence. */
   other: Field
}

/// How much each kind of hit is worth. Only the order matters, and the
/// gaps are wide enough that no pile of weak hits outranks a strong one
/// for a single word.
const SCORE = {
   nameWord: 100,
   namePrefix: 70,
   nameInside: 35,
   keywordWord: 60,
   keywordPrefix: 45,
   otherWord: 30,
   otherPrefix: 25,
   /// The query, spaces and all, starts the name: "word c" → Word Counter.
   nameLead: 50,
   /// The query is one of the tool's keyword phrases exactly: "kg to lb".
   keywordPhrase: 40,
} as const

/// Below this length a word only matches whole words and word starts.
/// "c" inside "calculator", "decibel" and "case" says nothing at all.
const MIN_INSIDE_LENGTH = 3

function field(...texts: string[]): Field {
   const words = texts.flatMap((text) => normaliseSearchText(text).split(" ")).filter(Boolean)

   return { words, compact: words.join("") }
}

function indexTool(tool: ToolEntry): IndexedTool {
   const copy = COPY.tools[tool.key]

   return {
      tool,
      name: field(copy.name),
      keywords: copy.keywords.map((keyword) => field(keyword)),
      other: field(copy.tagline, COPY.nav.groups[tool.group], COPY.groups[tool.group].heading),
   }
}

/// Built on first use rather than at import, so a page that never opens
/// the search never pays for folding every tool's copy.
let index: IndexedTool[] | undefined

function getIndex(): IndexedTool[] {
   index ??= TOOLS.map(indexTool)

   return index
}

/** The best a single query word does against one field's words. */
function scoreWords(term: string, target: Field, word: number, prefix: number): number {
   if (target.words.includes(term)) return word
   if (target.words.some((candidate) => candidate.startsWith(term))) return prefix

   return 0
}

function scoreTerm(term: string, entry: IndexedTool): number {
   const inName = term.length >= MIN_INSIDE_LENGTH && entry.name.compact.includes(term)

   return Math.max(
      scoreWords(term, entry.name, SCORE.nameWord, SCORE.namePrefix),
      inName ? SCORE.nameInside : 0,
      ...entry.keywords.map((keyword) => scoreWords(term, keyword, SCORE.keywordWord, SCORE.keywordPrefix)),
      scoreWords(term, entry.other, SCORE.otherWord, SCORE.otherPrefix),
   )
}

/** A tool's score for the whole query, or 0 when it does not match. */
function scoreTool(terms: string[], phrase: string, entry: IndexedTool): number {
   const compactPhrase = phrase.replaceAll(" ", "")
   const lead = entry.name.compact.startsWith(compactPhrase) ? SCORE.nameLead : 0
   let total = 0

   for (const term of terms) {
      const score = scoreTerm(term, entry)

      // One word missing is a miss — unless the query is a name typed with
      // its spaces in different places: "base 64" for "Base64 Encoder",
      // "word counter" squeezed to "wordcounter" is the same case the
      // other way round and is covered by `nameInside`.
      if (score === 0) {
         return compactPhrase.length >= MIN_INSIDE_LENGTH && entry.name.compact.includes(compactPhrase)
            ? SCORE.nameInside + lead
            : 0
      }

      total += score
   }

   const isKeyword = entry.keywords.some((keyword) => keyword.words.join(" ") === phrase)

   return total + lead + (isKeyword ? SCORE.keywordPhrase : 0)
}

/**
 * The tools matching a query, best first.
 *
 * An empty query (or one that folds to nothing, like "??") returns every
 * tool in registry order — the dialog shows the whole list before anything
 * is typed. Ties keep registry order too, so the list never reshuffles
 * between two equally good answers as a word is typed.
 */
export function searchTools(query: string): ToolEntry[] {
   const phrase = normaliseSearchText(query)

   if (phrase === "") return [...TOOLS]

   const terms = phrase.split(" ")

   return getIndex()
      .map((entry, order) => ({ tool: entry.tool, order, score: scoreTool(terms, phrase, entry) }))
      .filter((result) => result.score > 0)
      .sort((a, b) => b.score - a.score || a.order - b.order)
      .map((result) => result.tool)
}
