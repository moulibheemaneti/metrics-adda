import { afterEach, describe, expect, it, vi } from "vitest"
import { type DOMWrapper, flushPromises } from "@vue/test-utils"
import { mountSuspended } from "@nuxt/test-utils/runtime"
import AgeCalculatorPanel from "../../app/components/AgeCalculatorPanel.vue"
import Base64EncoderPanel from "../../app/components/Base64EncoderPanel.vue"
import BmiCalculatorPanel from "../../app/components/BmiCalculatorPanel.vue"
import HashGeneratorPanel from "../../app/components/HashGeneratorPanel.vue"
import HeightConverter from "../../app/components/HeightConverter.vue"
import PasswordGeneratorPanel from "../../app/components/PasswordGeneratorPanel.vue"
import PercentageCalculatorPanel from "../../app/components/PercentageCalculatorPanel.vue"
import QrCodeGeneratorPanel from "../../app/components/QrCodeGeneratorPanel.vue"
import SiteMenu from "../../app/components/SiteMenu.vue"
import TextStatsPanel from "../../app/components/TextStatsPanel.vue"
import ToolNav from "../../app/components/ToolNav.vue"
import UnitConverter from "../../app/components/UnitConverter.vue"
import UrlEncoderPanel from "../../app/components/UrlEncoderPanel.vue"

/// Mounted in the real Nuxt environment so auto-imports resolve exactly as
/// they do at runtime. These cover the wiring between the pure functions
/// in utils/ and the DOM — the maths itself is tested in test/unit.

describe("UnitConverter", () => {
   it("converts on first render, before any interaction", async() => {
      const converter = await mountSuspended(UnitConverter, {
         props: { dimension: "mass", from: "kg", to: "lb" },
      })
      const inputs = converter.findAll("input")

      expect(inputs[0]?.element.value).toBe("1")
      expect(inputs[1]?.element.value).toBe("2.2046226")
   })

   it("reconverts when the source value changes", async() => {
      const converter = await mountSuspended(UnitConverter, {
         props: { dimension: "mass", from: "kg", to: "lb" },
      })
      const inputs = converter.findAll("input")

      await inputs[0]?.setValue("2")

      expect(inputs[1]?.element.value).toBe("4.4092452")
   })

   it("converts backwards when the result field is edited", async() => {
      const converter = await mountSuspended(UnitConverter, {
         props: { dimension: "temperature", from: "c", to: "f" },
      })
      const inputs = converter.findAll("input")

      await inputs[1]?.setValue("212")

      expect(inputs[0]?.element.value).toBe("100")
   })

   it("clears the other field when the input is emptied", async() => {
      const converter = await mountSuspended(UnitConverter, {
         props: { dimension: "mass", from: "kg", to: "lb" },
      })
      const inputs = converter.findAll("input")

      await inputs[0]?.setValue("")

      expect(inputs[1]?.element.value).toBe("")
   })

   it("reports text that is not a number", async() => {
      const converter = await mountSuspended(UnitConverter, {
         props: { dimension: "mass", from: "kg", to: "lb" },
      })

      expect(converter.find(".field__error").exists()).toBe(false)

      await converter.findAll("input")[0]?.setValue("abc")

      expect(converter.find(".field__error").exists()).toBe(true)
   })

   it("swaps units and values together", async() => {
      const converter = await mountSuspended(UnitConverter, {
         props: { dimension: "mass", from: "kg", to: "lb" },
      })
      const selects = converter.findAll("select")

      await converter.find("button").trigger("click")

      expect(selects[0]?.element.value).toBe("lb")
      expect(selects[1]?.element.value).toBe("kg")
   })

   it("renders a row for every unit in the dimension", async() => {
      const converter = await mountSuspended(UnitConverter, {
         props: { dimension: "length", from: "cm", to: "in" },
      })

      expect(converter.findAll("tbody tr")).toHaveLength(DIMENSIONS.length.units.length)
   })

   it("labels every control", async() => {
      const converter = await mountSuspended(UnitConverter, {
         props: { dimension: "mass", from: "kg", to: "lb" },
      })

      for (const control of [...converter.findAll("input"), ...converter.findAll("select")]) {
         const id = control.attributes("id")

         expect(id, "control has no id to label").toBeTruthy()
         expect(converter.find(`label[for="${id}"]`).exists(), `no label for ${id}`).toBe(true)
      }
   })
})

describe("HeightConverter", () => {
   it("splits centimetres into feet and inches on first render", async() => {
      const converter = await mountSuspended(HeightConverter)
      const inputs = converter.findAll("input")

      expect(inputs[0]?.element.value).toBe("180")
      expect(inputs[1]?.element.value).toBe("5")
      expect(Number(inputs[2]?.element.value)).toBeCloseTo(10.9, 1)
   })

   it("converts feet and inches back to centimetres", async() => {
      const converter = await mountSuspended(HeightConverter)
      const inputs = converter.findAll("input")

      await inputs[1]?.setValue("5")
      await inputs[2]?.setValue("11")

      expect(inputs[0]?.element.value).toBe("180.34")
   })
})

describe("TextStatsPanel", () => {
   it("counts as the text is typed", async() => {
      const panel = await mountSuspended(TextStatsPanel)

      await panel.find("textarea").setValue("the quick brown fox")

      const values = panel.findAll(".stat__value").map((stat) => stat.text())

      // Words, characters, characters without spaces.
      expect(values[0]).toBe("4")
      expect(values[1]).toBe("19")
      expect(values[2]).toBe("16")
   })

   it("starts at zero", async() => {
      const panel = await mountSuspended(TextStatsPanel)

      expect(panel.find(".stat__value").text()).toBe("0")
   })
})

describe("PasswordGeneratorPanel", () => {
   it("generates a password once mounted", async() => {
      const panel = await mountSuspended(PasswordGeneratorPanel)
      const output = panel.find("input").element

      expect(output.value).toHaveLength(16)
   })

   it("generates a different password on request", async() => {
      const panel = await mountSuspended(PasswordGeneratorPanel)
      const output = panel.find("input").element
      const first = output.value

      // Not just any button — CopyButton comes first in the DOM.
      await panel.find(".button--primary").trigger("click")

      expect(output.value).not.toBe(first)
   })

   it("reports an error instead of crashing when every set is off", async() => {
      const panel = await mountSuspended(PasswordGeneratorPanel)

      for (const checkbox of panel.findAll("input[type=\"checkbox\"]").slice(0, 4)) {
         await checkbox.setValue(false)
      }

      expect(panel.find(".notice").exists()).toBe(true)
      expect(panel.find("input").element.value).toBe("")
   })
})

/// The BMI panel had no component test before advanced mode was added.
/// The basic-mode block is the guard on "basic is the tool that already
/// existed" — it has to keep passing whatever advanced grows into.
describe("PercentageCalculatorPanel", () => {
   /// Radios in DOM order: the four modes, as PERCENTAGE_MODES lists them.
   const MODE_RATIO = 1
   const MODE_CHANGE = 2
   const MODE_ADJUST = 3

   it("renders a worked example before any interaction", async() => {
      const panel = await mountSuspended(PercentageCalculatorPanel)

      expect(panel.find(".percentage__value").text()).toBe("16")
      expect(panel.find(".percentage__caption").text()).toBe("20% of 80 is 16.")
   })

   /// The point of relabelling the two fields rather than swapping them
   /// out: the numbers survive the change of question, so the same pair
   /// can be read four ways without being retyped.
   it("keeps both numbers when the question changes", async() => {
      const panel = await mountSuspended(PercentageCalculatorPanel)

      await panel.findAll("input[type=\"radio\"]")[MODE_RATIO]?.setValue()

      // Typed explicitly: an attribute selector does not narrow to
      // HTMLInputElement the way the bare "input" one does, so `.value`
      // is not on the element without it.
      const fields = panel.findAll<HTMLInputElement>("input[type=\"text\"]")

      expect(fields[0]?.element.value).toBe("20")
      expect(fields[1]?.element.value).toBe("80")
      expect(panel.find(".percentage__value").text()).toBe("25%")
   })

   it("labels the direction of a change", async() => {
      const panel = await mountSuspended(PercentageCalculatorPanel)

      await panel.findAll("input[type=\"radio\"]")[MODE_CHANGE]?.setValue()

      expect(panel.find(".percentage__value").text()).toBe("300%")
      expect(panel.find(".percentage__direction").text())
         .toBe(COPY.percentage.directions.increase)
   })

   it("answers both directions at once in adjust mode", async() => {
      const panel = await mountSuspended(PercentageCalculatorPanel)

      await panel.findAll("input[type=\"radio\"]")[MODE_ADJUST]?.setValue()

      const values = panel.findAll(".percentage__value")

      // The seeded pair reads as "20, adjusted by 80%" in this mode.
      expect(values).toHaveLength(2)
      expect(values[0]?.text()).toBe("36")
      expect(values[1]?.text()).toBe("4")
   })

   /// A half-typed field is not an error, and the undefined-answer message
   /// would be both wrong and rude while someone is still entering it.
   it("prompts rather than answering when a field is empty", async() => {
      const panel = await mountSuspended(PercentageCalculatorPanel)

      await panel.findAll("input[type=\"text\"]")[1]?.setValue("")

      expect(panel.find(".percentage__note").text()).toBe(COPY.percentage.empty)
      expect(panel.find(".percentage__value").exists()).toBe(false)
   })

   it("says so when the question has no answer", async() => {
      const panel = await mountSuspended(PercentageCalculatorPanel)

      await panel.findAll("input[type=\"radio\"]")[MODE_RATIO]?.setValue()
      await panel.findAll("input[type=\"text\"]")[1]?.setValue("0")

      expect(panel.find(".percentage__note").text()).toBe(COPY.percentage.undefinedRatio)
      expect(panel.find(".percentage__value").exists()).toBe(false)
   })
})

describe("AgeCalculatorPanel", () => {
   /// Date fields in DOM order: date of birth, then the date measured to.
   const BIRTH = 0
   const AS_OF = 1

   /// `todayLocal()` runs after mount, so the seeded example is replaced by
   /// the real date before any of these assert on it. Every case sets the
   /// as-of date explicitly rather than leaning on whatever today is —
   /// a test that passes only in July is worse than no test.
   type Panel = Awaited<ReturnType<typeof mountSuspended<typeof AgeCalculatorPanel>>>

   const withDates = async(birth: string, asOf: string): Promise<Panel> => {
      const panel = await mountSuspended(AgeCalculatorPanel)
      const fields = panel.findAll<HTMLInputElement>("input[type=\"date\"]")

      await fields[BIRTH]?.setValue(birth)
      await fields[AS_OF]?.setValue(asOf)

      return panel
   }

   it("fills the as-of field with today after mounting", async() => {
      const panel = await mountSuspended(AgeCalculatorPanel)
      const now = new Date()
      const today = [
         String(now.getFullYear()).padStart(4, "0"),
         String(now.getMonth() + 1).padStart(2, "0"),
         String(now.getDate()).padStart(2, "0"),
      ].join("-")

      expect(panel.findAll<HTMLInputElement>("input[type=\"date\"]")[AS_OF]?.element.value)
         .toBe(today)
   })

   it("reports an age in years, months and days", async() => {
      const panel = await withDates("1990-03-10", "2024-07-25")

      expect(panel.find(".age__value").text()).toBe("34 years, 4 months, 15 days")
   })

   /// Zero parts are noise on the figure someone came for, so they come
   /// off — but never all of them.
   it("leaves the empty parts off", async() => {
      const exact = await withDates("2000-06-15", "2025-06-15")

      expect(exact.find(".age__value").text()).toBe("25 years")

      const sameDay = await withDates("2025-06-15", "2025-06-15")

      expect(sameDay.find(".age__value").text()).toBe("0 days")
   })

   it("uses the singular for a count of one", async() => {
      const panel = await withDates("2024-06-14", "2025-07-15")

      expect(panel.find(".age__value").text()).toBe("1 year, 1 month, 1 day")
   })

   it("names the weekday and the totals", async() => {
      const panel = await withDates("2000-01-01", "2000-03-01")
      const values = panel.findAll(".stat__value").map((tile) => tile.text())

      expect(values).toContain("Saturday")
      expect(values).toContain("60")
      expect(values).toContain("8")
   })

   it("calls the birthday itself today rather than zero days", async() => {
      const panel = await withDates("2000-03-10", "2025-03-10")
      const values = panel.findAll(".stat__value").map((tile) => tile.text())

      expect(values).toContain(COPY.age.birthdayToday)
   })

   it("says so when the birth date is after the date measured to", async() => {
      const panel = await withDates("2030-01-01", "2025-01-01")

      expect(panel.find(".age__note").text()).toBe(COPY.age.future)
      expect(panel.find(".age__value").exists()).toBe(false)
   })

   it("prompts rather than answering when the birth date is incomplete", async() => {
      const panel = await withDates("", "2025-01-01")

      expect(panel.find(".age__note").text()).toBe(COPY.age.empty)
      expect(panel.find(".age__value").exists()).toBe(false)
   })
})

describe("Base64EncoderPanel", () => {
   /// Radios in DOM order: the two directions, then the two alphabets —
   /// which are only on screen while encoding.
   const DECODE = 1
   const URL_SAFE = 3

   type Panel = Awaited<ReturnType<typeof mountSuspended<typeof Base64EncoderPanel>>>

   const output = (panel: Panel): string =>
      panel.findAll<HTMLTextAreaElement>("textarea")[1]?.element.value ?? ""

   const type = async(panel: Panel, text: string): Promise<void> => {
      await panel.findAll("textarea")[0]?.setValue(text)
   }

   it("encodes a worked example before any interaction", async() => {
      const panel = await mountSuspended(Base64EncoderPanel)

      expect(output(panel)).toBe("TWV0cmljcyBBZGRh")
   })

   /// The reason the module exists rather than a bare `btoa`, checked
   /// through the panel as well as the function: `btoa` throws here.
   it("encodes text outside Latin-1", async() => {
      const panel = await mountSuspended(Base64EncoderPanel)

      await type(panel, "café")

      expect(output(panel)).toBe("Y2Fmw6k=")
   })

   it("switches alphabet without changing direction", async() => {
      const panel = await mountSuspended(Base64EncoderPanel)

      await type(panel, "ÿþ")
      await panel.findAll("input[type=\"radio\"]")[URL_SAFE]?.setValue()

      expect(output(panel)).not.toContain("/")
   })

   it("decodes when the direction is flipped", async() => {
      const panel = await mountSuspended(Base64EncoderPanel)

      await panel.findAll("input[type=\"radio\"]")[DECODE]?.setValue()
      await type(panel, "TWV0cmljcyBBZGRh")

      expect(output(panel)).toBe("Metrics Adda")
   })

   /// The alphabet and padding controls do nothing on a decode, so they
   /// come off screen rather than sitting there inert.
   it("hides the writing options while decoding", async() => {
      const panel = await mountSuspended(Base64EncoderPanel)

      expect(panel.findAll("input[type=\"radio\"]")).toHaveLength(4)

      await panel.findAll("input[type=\"radio\"]")[DECODE]?.setValue()

      expect(panel.findAll("input[type=\"radio\"]")).toHaveLength(2)
   })

   it("tells the two decode failures apart", async() => {
      const panel = await mountSuspended(Base64EncoderPanel)

      await panel.findAll("input[type=\"radio\"]")[DECODE]?.setValue()

      await type(panel, "not base64!")
      expect(panel.find(".base64__fault").text()).toBe(COPY.base64.faults.notBase64)

      // Well-formed base64 carrying bytes that are not UTF-8 text.
      await type(panel, "//79")
      expect(panel.find(".base64__fault").text()).toBe(COPY.base64.faults.notText)
   })

   /// Round-tripping is how someone checks their own work, and doing it by
   /// hand is a copy, a direction change and a paste in that order.
   it("turns around when the result is reused as the input", async() => {
      const panel = await mountSuspended(Base64EncoderPanel)

      await type(panel, "café")
      await panel.findAll("button").find((button) =>
         button.text().includes(COPY.base64.useResult))?.trigger("click")

      expect(panel.findAll<HTMLTextAreaElement>("textarea")[0]?.element.value).toBe("Y2Fmw6k=")
      expect(output(panel)).toBe("café")
   })

   it("prompts rather than encoding nothing", async() => {
      const panel = await mountSuspended(Base64EncoderPanel)

      await type(panel, "")

      expect(panel.find(".base64__note").text()).toBe(COPY.base64.empty)
   })
})

describe("UrlEncoderPanel", () => {
   /// Radios in DOM order: the two directions, then the two scopes —
   /// which are only on screen while encoding.
   const DECODE = 1
   const FULL_URL = 3

   type Panel = Awaited<ReturnType<typeof mountSuspended<typeof UrlEncoderPanel>>>

   const output = (panel: Panel): string =>
      panel.findAll<HTMLTextAreaElement>("textarea")[1]?.element.value ?? ""

   const type = async(panel: Panel, text: string): Promise<void> => {
      await panel.findAll("textarea")[0]?.setValue(text)
   }

   it("encodes a worked example before any interaction", async() => {
      const panel = await mountSuspended(UrlEncoderPanel)

      expect(output(panel)).toBe("caf%C3%A9%20%26%20chai")
   })

   /// The distinction the tool exists for: the same input escaped as a
   /// value is unfollowable, escaped as a URL it still works.
   it("keeps a URL's structure in full scope", async() => {
      const panel = await mountSuspended(UrlEncoderPanel)

      await type(panel, "https://example.com/a b?q=1&r=2")
      expect(output(panel)).toBe("https%3A%2F%2Fexample.com%2Fa%20b%3Fq%3D1%26r%3D2")

      await panel.findAll("input[type=\"radio\"]")[FULL_URL]?.setValue()
      expect(output(panel)).toBe("https://example.com/a%20b?q=1&r=2")
   })

   /// Scope is a question about what to escape, and decoding escapes
   /// nothing — so the control comes off screen rather than sitting inert.
   it("hides the scope question while decoding", async() => {
      const panel = await mountSuspended(UrlEncoderPanel)

      expect(panel.findAll("input[type=\"radio\"]")).toHaveLength(4)

      await panel.findAll("input[type=\"radio\"]")[DECODE]?.setValue()

      expect(panel.findAll("input[type=\"radio\"]")).toHaveLength(2)
   })

   /// Not tidiness: a space in a path has to be %20, so the option would
   /// be actively wrong in full scope rather than merely doing nothing.
   it("offers the plus option only for a single value", async() => {
      const panel = await mountSuspended(UrlEncoderPanel)

      expect(panel.findAll("input[type=\"checkbox\"]")).toHaveLength(1)

      await panel.findAll("input[type=\"radio\"]")[FULL_URL]?.setValue()

      expect(panel.findAll("input[type=\"checkbox\"]")).toHaveLength(0)
   })

   it("tells the two decode failures apart", async() => {
      const panel = await mountSuspended(UrlEncoderPanel)

      await panel.findAll("input[type=\"radio\"]")[DECODE]?.setValue()

      // A % that is not the start of a complete escape.
      await type(panel, "50% off")
      expect(panel.find(".url-encoder__fault").text()).toBe(COPY.url.faults.malformed)

      // Well-formed escapes spelling bytes that are not UTF-8.
      await type(panel, "%FF")
      expect(panel.find(".url-encoder__fault").text()).toBe(COPY.url.faults.notText)
   })

   /// Encoding fails too, on exactly one kind of input, and this is a
   /// mounted test rather than a unit one because of how it used to fail:
   /// `encodeUrl` was called bare inside a computed on the stated grounds
   /// that "any string can be percent-encoded", so an unpaired surrogate
   /// threw a URIError through the render instead of printing a message.
   it("reports half a character while encoding, without breaking the render", async() => {
      const panel = await mountSuspended(UrlEncoderPanel)

      // The high half of 😀 (U+1F600) with its low half missing.
      await type(panel, "a\uD83D")

      expect(panel.find(".url-encoder__fault").text()).toBe(COPY.url.faults.loneSurrogate)
      expect(output(panel)).toBe("")

      // And it is not a dead end: completing the pair encodes normally.
      await type(panel, "a\uD83D\uDE00")

      expect(panel.find(".url-encoder__fault").exists()).toBe(false)
      expect(output(panel)).toBe("a%F0%9F%98%80")
   })

   it("turns around when the result is reused as the input", async() => {
      const panel = await mountSuspended(UrlEncoderPanel)

      await type(panel, "a b&c")
      await panel.findAll("button").find((button) =>
         button.text().includes(COPY.url.useResult))?.trigger("click")

      expect(panel.findAll<HTMLTextAreaElement>("textarea")[0]?.element.value)
         .toBe("a%20b%26c")
      expect(output(panel)).toBe("a b&c")
   })

   it("prompts rather than encoding nothing", async() => {
      const panel = await mountSuspended(UrlEncoderPanel)

      await type(panel, "")

      expect(panel.find(".url-encoder__note").text()).toBe(COPY.url.empty)
   })
})

describe("HashGeneratorPanel", () => {
   /// The published SHA-256 vector for "abc", and the two digests of the
   /// panel's own seeded sample.
   const ABC_SHA256 = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
   const SAMPLE_SHA1 = "2f995f45eda0ef70f9ce95abf3aa169d025c6768"
   const SAMPLE_SHA256 = "6d9de438a6535c64b2bca6c6b40280eb0a13f08866143ce164e69ec4f22be875"
   const SAMPLE_SHA256_BASE64 = "bZ3kOKZTXGSyvKbGtAKA6woT8IhmFDzhZOaexPIr6HU="

   type Panel = Awaited<ReturnType<typeof mountSuspended<typeof HashGeneratorPanel>>>

   const digests = (panel: Panel): string[] =>
      panel.findAll(".hash-list__value").map((node) => node.text())

   /// Hashing is asynchronous, so a change to the input settles a tick
   /// after the DOM event rather than with it.
   const type = async(panel: Panel, text: string): Promise<void> => {
      await panel.find("textarea").setValue(text)
      await flushPromises()
   }

   /// The whole reason the panel awaits its first digest during setup: a
   /// crawler has to receive four real values, not four empty rows.
   it("renders all four digests before any interaction", async() => {
      const panel = await mountSuspended(HashGeneratorPanel)

      expect(digests(panel)).toHaveLength(4)
      expect(digests(panel)[0]).toBe(SAMPLE_SHA1)
      expect(digests(panel)[1]).toBe(SAMPLE_SHA256)
   })

   it("rehashes when the text changes", async() => {
      const panel = await mountSuspended(HashGeneratorPanel)

      await type(panel, "abc")

      expect(digests(panel)[1]).toBe(ABC_SHA256)
   })

   /// Reformatting is not recomputing — the same rule the UUID panel
   /// follows. The bytes are unchanged; only their spelling is.
   it("rewrites the digests as base64 without rehashing", async() => {
      const panel = await mountSuspended(HashGeneratorPanel)

      // Radios in DOM order: hex, then base64.
      await panel.findAll("input[type=\"radio\"]")[1]?.setValue()

      expect(digests(panel)[1]).toBe(SAMPLE_SHA256_BASE64)
   })

   /// Naming the algorithm is the point. A checksum published beside a
   /// download does not always say which one it is.
   it("names the algorithm a pasted checksum matches", async() => {
      const panel = await mountSuspended(HashGeneratorPanel)

      await panel.find(".hash__expected").setValue(SAMPLE_SHA256.toUpperCase())

      expect(panel.find(".hash__verdict").text())
         .toBe(COPY.hash.matched.replace("{algorithm}", "SHA-256"))
      expect(panel.findAll(".hash-list__item--match")).toHaveLength(1)
   })

   it("reports a checksum of something else as no match", async() => {
      const panel = await mountSuspended(HashGeneratorPanel)

      await panel.find(".hash__expected").setValue(ABC_SHA256)

      expect(panel.find(".hash__verdict").text()).toBe(COPY.hash.unmatched)
      expect(panel.findAll(".hash-list__item--match")).toHaveLength(0)
   })

   /// An empty field is not a failed comparison, and saying "no match"
   /// under a box nobody has filled in is an error message for nothing.
   it("stays quiet until a checksum is pasted", async() => {
      const panel = await mountSuspended(HashGeneratorPanel)

      expect(panel.find(".hash__verdict").exists()).toBe(false)
   })

   it("prompts rather than hashing nothing", async() => {
      const panel = await mountSuspended(HashGeneratorPanel)

      await type(panel, "")

      expect(panel.find(".hash__note").text()).toBe(COPY.hash.empty)
      expect(digests(panel)).toHaveLength(0)
   })
})

describe("QrCodeGeneratorPanel", () => {
   type Panel = Awaited<ReturnType<typeof mountSuspended<typeof QrCodeGeneratorPanel>>>

   const path = (panel: Panel): string | undefined => panel.find(".qr__code path").attributes("d")

   /// A QR code is a pure function of its text, so the sample's code is in
   /// the server HTML. A crawler, and anyone before hydration, sees a code.
   it("draws the sample's code before any interaction", async() => {
      const panel = await mountSuspended(QrCodeGeneratorPanel)
      const expected = encodeQr(COPY.qr.sample, QR_DEFAULT_LEVEL)

      if (!expected.ok) throw new Error("the sample does not encode")

      expect(panel.find("textarea").element.value).toBe(COPY.qr.sample)
      expect(path(panel)).toBe(qrPath(expected.matrix))
   })

   it("redraws when the text changes", async() => {
      const panel = await mountSuspended(QrCodeGeneratorPanel)
      const before = path(panel)

      await panel.find("textarea").setValue("hello")

      expect(path(panel)).not.toBe(before)
   })

   /// The options are there but out of the way: shut on arrival, with the
   /// level in force shown on the row that opens them.
   it("keeps the error-correction controls collapsed at the default level", async() => {
      const panel = await mountSuspended(QrCodeGeneratorPanel)
      const details = panel.find("details")

      expect(details.exists()).toBe(true)
      expect(details.attributes("open")).toBeUndefined()
      expect(details.find("input[type=\"range\"]").exists()).toBe(true)
      expect(panel.find(".qr__summary-value").text()).toBe(QR_DEFAULT_LEVEL)
   })

   it("re-encodes at the level the slider picks", async() => {
      const panel = await mountSuspended(QrCodeGeneratorPanel)
      const expected = encodeQr(COPY.qr.sample, "H")

      if (!expected.ok) throw new Error("the sample does not encode at H")

      await panel.find("input[type=\"range\"]").setValue(String(QR_LEVELS.indexOf("H")))

      expect(panel.find(".qr__summary-value").text()).toBe("H")
      expect(path(panel)).toBe(qrPath(expected.matrix))
   })

   it("offers no downloads for an empty box", async() => {
      const panel = await mountSuspended(QrCodeGeneratorPanel)

      await panel.find("textarea").setValue("")

      expect(panel.find(".qr__note").text()).toBe(COPY.qr.empty)
      expect(panel.find(".qr__code").exists()).toBe(false)
      expect(panel.text()).not.toContain(COPY.qr.downloadPng)
   })

   /// Digits pack into numeric mode, which holds well over twice what bytes
   /// do. Quoting the byte limit here was the bug: 7,090 digits read as
   /// "7,090 bytes against a limit of 2,953".
   it("quotes the limit of the mode the text is in", async() => {
      const panel = await mountSuspended(QrCodeGeneratorPanel)

      await panel.find("input[type=\"range\"]").setValue("0")
      await panel.find("textarea").setValue("1".repeat(7090))

      const fault = panel.find(".qr__fault").text()

      expect(fault).toContain(`7,090 ${COPY.qr.units.numeric}`)
      expect(fault).toContain(QR_CAPACITY.numeric.L.toLocaleString("en"))
      expect(fault).not.toContain(QR_CAPACITY.byte.L.toLocaleString("en"))

      // One digit fewer is the exact limit, and fits.
      await panel.find("textarea").setValue("1".repeat(7089))

      expect(panel.find(".qr__fault").exists()).toBe(false)
   })

   it("starts the text box at a single row", async() => {
      const panel = await mountSuspended(QrCodeGeneratorPanel)

      expect(panel.find("textarea").attributes("rows")).toBe("1")
   })

   /// The message quotes the level and both numbers, so someone over the
   /// limit knows by how much and what to change.
   it("says how far over the limit too much text is", async() => {
      const panel = await mountSuspended(QrCodeGeneratorPanel)

      await panel.find("textarea").setValue("x".repeat(2400))

      const fault = panel.find(".qr__fault").text()

      expect(fault).toContain("level M")
      expect(fault).toContain("2,400")
      expect(fault).toContain(`2,400 ${COPY.qr.units.byte}`)
      expect(fault).toContain(QR_CAPACITY.byte.M.toLocaleString("en"))
      expect(panel.find(".qr__code").exists()).toBe(false)

      // The same text fits at L, which is the fix the message suggests.
      await panel.find("input[type=\"range\"]").setValue("0")

      expect(panel.find(".qr__fault").exists()).toBe(false)
      expect(panel.find(".qr__code").exists()).toBe(true)
   })
})

describe("QrCodeGeneratorPanel logo", () => {
   type Panel = Awaited<ReturnType<typeof mountSuspended<typeof QrCodeGeneratorPanel>>>

   const LOGO_HREF = "data:image/png;base64,TE9HTw=="

   /// happy-dom decodes no images and draws on no canvas, and the test
   /// runtime's own `URL.createObjectURL` rejects happy-dom's `File`, so
   /// those calls are stood in for. What is under test is what the panel
   /// does with a logo, not the browser's PNG encoder.
   const stubDecoding = (): void => {
      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:logo")
      vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined)
      vi.spyOn(HTMLImageElement.prototype, "decode").mockResolvedValue(undefined)
      vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
         drawImage: () => undefined,
         imageSmoothingQuality: "low",
      } as unknown as ReturnType<HTMLCanvasElement["getContext"]>)
      vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(LOGO_HREF)
   }

   afterEach(() => {
      vi.restoreAllMocks()
   })

   const choose = async(panel: Panel, file: File): Promise<void> => {
      const input = panel.find("input[type=\"file\"]")

      Object.defineProperty(input.element, "files", { value: [file], configurable: true })
      await input.trigger("change")
      await flushPromises()
   }

   const logoFile = (): File => new File(["<svg/>"], "brand.svg", { type: "image/svg+xml" })
   const levelSlider = (panel: Panel): DOMWrapper<Element> | undefined =>
      panel.findAll("input[type=\"range\"]")[0]
   const levelBadge = (panel: Panel): string => panel.findAll(".qr__summary-value")[0]?.text() ?? ""

   it("starts with the logo section shut and no logo in the code", async() => {
      const panel = await mountSuspended(QrCodeGeneratorPanel)
      const sections = panel.findAll("details")

      expect(sections).toHaveLength(2)
      expect(sections[1]?.attributes("open")).toBeUndefined()
      expect(sections[1]?.text()).toContain(COPY.qr.logo.choose)
      expect(panel.find(".qr__code image").exists()).toBe(false)
   })

   /// The decision the panel was built around: a logo moves the code to
   /// H, and the squares behind it are cleared rather than painted over.
   it("raises the level to H and clears the middle for a logo", async() => {
      stubDecoding()

      const panel = await mountSuspended(QrCodeGeneratorPanel)

      await choose(panel, logoFile())

      expect(levelBadge(panel)).toBe(QR_LOGO_LEVEL)
      expect(panel.find(".qr__code image").attributes("href")).toBe(LOGO_HREF)
      expect(panel.find(".qr__logo-name").text()).toBe("brand.svg")

      const encoded = encodeQr(COPY.qr.sample, QR_LOGO_LEVEL)

      if (!encoded.ok) throw new Error("the sample does not encode at H")

      // The stub reports no natural size, so the logo is drawn square.
      const hole = qrLogoHole(encoded.matrix, QR_LOGO_DEFAULT, 1, QR_LOGO_MAX[QR_LOGO_LEVEL])

      expect(panel.find(".qr__code path").attributes("d")).toBe(qrPath(encoded.matrix, hole))
   })

   it("shrinks the logo at a weaker level and hides it at L", async() => {
      stubDecoding()

      const panel = await mountSuspended(QrCodeGeneratorPanel)

      await choose(panel, logoFile())
      await levelSlider(panel)?.setValue(String(QR_LEVELS.indexOf("M")))

      const sizeSlider = panel.findAll("input[type=\"range\"]")[1]

      expect((sizeSlider?.element as HTMLInputElement).value).toBe(String(QR_LOGO_MAX.M))
      expect(panel.find(".qr__logo-note").text()).toContain(`up to ${QR_LOGO_MAX.M}% wide`)
      expect(panel.find(".qr__code image").exists()).toBe(true)

      await levelSlider(panel)?.setValue(String(QR_LEVELS.indexOf("L")))

      expect(panel.find(".qr__code image").exists()).toBe(false)
      expect(panel.find(".qr__logo-note").text())
         .toBe(COPY.qr.logo.hidden.replace("{level}", "L"))

      // Raising the level again gives back the size that was asked for.
      await levelSlider(panel)?.setValue(String(QR_LEVELS.indexOf("H")))

      expect(panel.find(".qr__logo-note").exists()).toBe(false)
      expect((panel.findAll("input[type=\"range\"]")[1]?.element as HTMLInputElement).value)
         .toBe(String(QR_LOGO_DEFAULT))
   })

   it("puts the level back when the logo is removed", async() => {
      stubDecoding()

      const panel = await mountSuspended(QrCodeGeneratorPanel)

      await choose(panel, logoFile())

      expect(levelBadge(panel)).toBe("H")

      await panel.findAll("details")[1]?.find("button").trigger("click")

      expect(levelBadge(panel)).toBe(QR_DEFAULT_LEVEL)
      expect(panel.find(".qr__code image").exists()).toBe(false)
   })

   it("refuses a file that is not an image and leaves the code alone", async() => {
      const panel = await mountSuspended(QrCodeGeneratorPanel)

      await choose(panel, new File(["%PDF"], "brief.pdf", { type: "application/pdf" }))

      expect(panel.find(".qr__logo-fault").text()).toBe(COPY.qr.logo.faults.notImage)
      expect(levelBadge(panel)).toBe(QR_DEFAULT_LEVEL)
      expect(panel.find(".qr__code image").exists()).toBe(false)
   })
})

describe("BmiCalculatorPanel", () => {
   /// Radios in DOM order: mode (basic, advanced), then units (metric,
   /// imperial), then sex once the advanced panel is on screen.
   const MODE_ADVANCED = 1
   const SYSTEM_IMPERIAL = 3
   const SEX_FEMALE = 4
   const SEX_MALE = 5

   /// Text fields in DOM order: height, weight, then age and the three
   /// tape measurements from the child panel.
   const AGE = 2
   const WAIST = 3
   const NECK = 4
   const HIP = 5

   type Panel = Awaited<ReturnType<typeof mountSuspended<typeof BmiCalculatorPanel>>>

   /// Mounted and switched to advanced, which every case below starts from.
   const advanced = async(): Promise<Panel> => {
      const panel = await mountSuspended(BmiCalculatorPanel)

      await panel.findAll("input[type=\"radio\"]")[MODE_ADVANCED]?.setValue()

      return panel
   }

   describe("basic mode", () => {
      it("renders a worked example before any interaction", async() => {
         const panel = await mountSuspended(BmiCalculatorPanel)

         expect(panel.find(".bmi__value").text()).toBe("22.9")
         expect(panel.find(".bmi__category").text()).toBe(COPY.bmi.categories.normal)
         expect(panel.find(".bmi__marker").attributes("style")).toContain("inset-inline-start")
      })

      /// Flipping the unit system reinterprets the digits already in the
      /// fields rather than converting them — long-standing behaviour of
      /// this panel, and not something advanced mode changed. So the
      /// assertion worth making is that the imperial *path* agrees: the
      /// same body entered in pounds and feet reads the same BMI.
      it("agrees between the two unit systems", async() => {
         const panel = await mountSuspended(BmiCalculatorPanel)

         await panel.findAll("input[type=\"radio\"]")[SYSTEM_IMPERIAL]?.setValue()

         const fields = panel.findAll("input[type=\"text\"]")

         // 5 ft 9 in and 154.324 lb — 1.7526 m and 70 kg.
         await fields[2]?.setValue("154.324")

         expect(panel.find(".bmi__value").text()).toBe("22.8")
         expect(panel.find(".bmi__category").text()).toBe(COPY.bmi.categories.normal)
      })

      it("prompts instead of calculating when a field is empty", async() => {
         const panel = await mountSuspended(BmiCalculatorPanel)

         await panel.findAll("input[type=\"text\"]")[1]?.setValue("")

         expect(panel.find(".bmi__empty").text()).toBe(COPY.bmi.empty)
         expect(panel.find(".bmi__value").exists()).toBe(false)
      })

      it("shows no advanced surface at all", async() => {
         const panel = await mountSuspended(BmiCalculatorPanel)

         expect(panel.find(".body").exists()).toBe(false)
         expect(panel.findAll("select")).toHaveLength(0)
      })
   })

   describe("advanced mode", () => {
      it("reveals the population selector and the composition panel", async() => {
         const panel = await advanced()

         expect(panel.find(".body").exists()).toBe(true)
         expect(panel.findAll("select").length).toBeGreaterThan(0)
      })

      /// Sex has no neutral default, so it is deliberately unset — which
      /// means the panel has to explain the gap rather than look broken.
      it("asks for a sex before estimating anything", async() => {
         const panel = await advanced()

         expect(panel.text()).toContain(COPY.body.sexPrompt)
         expect(panel.text()).not.toContain(COPY.body.compositionHeading)
      })

      it("estimates body fat once the tape measurements are in", async() => {
         const panel = await advanced()

         await panel.findAll("input[type=\"radio\"]")[SEX_MALE]?.setValue()

         const fields = panel.findAll("input[type=\"text\"]")

         expect(panel.text()).toContain(COPY.body.needsWaistNeck)

         await fields[WAIST]?.setValue("85")
         await fields[NECK]?.setValue("38")

         // 175 cm, 85 cm waist, 38 cm neck — the fixture from body.test.ts.
         expect(panel.text()).toContain("16.9%")
         expect(panel.text()).not.toContain(COPY.body.needsWaistNeck)
      })

      /// The guard that matters most: waist === neck returns exactly -450
      /// from the raw formula, so this is the case that would otherwise
      /// render a large negative percentage.
      it("explains a waist that is not larger than the neck", async() => {
         const panel = await advanced()

         await panel.findAll("input[type=\"radio\"]")[SEX_MALE]?.setValue()

         const fields = panel.findAll("input[type=\"text\"]")

         await fields[WAIST]?.setValue("38")
         await fields[NECK]?.setValue("38")

         expect(panel.find(".notice").text()).toBe(COPY.body.waistUnderNeck)
         expect(panel.text()).not.toContain("-450")
      })

      it("asks for a hip measurement on the female form", async() => {
         const panel = await advanced()

         await panel.findAll("input[type=\"radio\"]")[SEX_FEMALE]?.setValue()

         const fields = panel.findAll("input[type=\"text\"]")

         await fields[WAIST]?.setValue("76")
         await fields[NECK]?.setValue("32")

         expect(panel.text()).toContain(COPY.body.needsHip)

         await fields[HIP]?.setValue("98")

         // The panel's seeded 175 cm height, not the 165 cm fixture in
         // test/unit/body.test.ts — the component supplies its own.
         expect(panel.text()).toContain("26.8%")
      })

      /// The whole point of the selector: the reading never moves, the
      /// label does — and it moves in the main readout, not just below.
      it("relabels the same reading under another population", async() => {
         const panel = await advanced()

         await panel.findAll("input[type=\"text\"]")[1]?.setValue("73.5")

         expect(panel.find(".bmi__value").text()).toBe("24")
         expect(panel.find(".bmi__category").text()).toBe(COPY.bmi.categories.normal)

         await panel.findAll("select")[0]?.setValue("india")

         expect(panel.find(".bmi__value").text()).toBe("24")
         expect(panel.find(".bmi__category").text()).toBe(COPY.bmi.categories.overweight)
         expect(panel.text()).toContain(COPY.body.populations.india)
      })

      it("refuses to estimate for a child", async() => {
         const panel = await advanced()

         await panel.findAll("input[type=\"radio\"]")[SEX_MALE]?.setValue()
         await panel.findAll("input[type=\"text\"]")[AGE]?.setValue("12")

         expect(panel.find(".notice").text()).toBe(COPY.body.adultsOnly)
      })

      it("measures circumferences in inches under imperial units", async() => {
         const panel = await advanced()

         await panel.findAll("input[type=\"radio\"]")[SEX_MALE]?.setValue()
         await panel.findAll("input[type=\"radio\"]")[SYSTEM_IMPERIAL]?.setValue()

         expect(panel.text()).toContain(`${COPY.body.waistLabel} (${COPY.bmi.inches})`)

         // Imperial height is two fields, so everything after it shifts by one.
         const fields = panel.findAll("input[type=\"text\"]")

         await fields[AGE + 1]?.setValue("30")
         await fields[WAIST + 1]?.setValue("33.464567")
         await fields[NECK + 1]?.setValue("14.960630")

         // 85 cm and 38 cm in inches — the same reading as the metric case.
         expect(panel.text()).toContain("16.9%")
      })

      /// Radios are labelled by their wrapping <label>, so only the
      /// controls that need an explicit id/for pair are checked here.
      it("labels every control", async() => {
         const panel = await advanced()

         const controls = [
            ...panel.findAll("input[type=\"text\"]"),
            ...panel.findAll("select"),
         ]

         for (const control of controls) {
            const id = control.attributes("id")

            expect(id, "control has no id to label").toBeTruthy()
            expect(panel.find(`label[for="${id}"]`).exists(), `no label for ${id}`).toBe(true)
         }
      })
   })
})

describe("ToolNav", () => {
   /// Sorted rather than compared in order: the nav lists tools by group
   /// now, so its order is the registry's grouped order, not its raw one.
   /// What has to hold is that nothing is dropped — these are the site's
   /// internal links, and a tool missing from the nav is a tool that loses
   /// twelve inbound links.
   it("links to every registered tool", async() => {
      const nav = await mountSuspended(ToolNav)
      const hrefs = nav.findAll("a").map((link) => link.attributes("href"))

      expect(hrefs.toSorted()).toEqual(TOOLS.map((tool) => tool.path).toSorted())
   })

   /// The panels are hidden with CSS, not mounted on click. Rendering them
   /// only when opened would take every link out of the server-rendered
   /// HTML, which is the one thing this nav cannot afford to do.
   it("renders the collapsed panels rather than mounting them on demand", async() => {
      const nav = await mountSuspended(ToolNav)

      expect(nav.findAll(".tool-nav__panel").length).toBeGreaterThan(0)

      // Asserted on the inline style `v-show` writes, not `isVisible()`,
      // which reports true here even with `display: none` on the element.
      for (const panel of nav.findAll(".tool-nav__panel")) {
         expect(panel.attributes("style")).toContain("display: none")
      }
   })

   it("opens a group and marks it expanded", async() => {
      const nav = await mountSuspended(ToolNav)
      const trigger = nav.findAll(".tool-nav__trigger")[0]

      expect(trigger?.attributes("aria-expanded")).toBe("false")

      await trigger?.trigger("click")

      expect(trigger?.attributes("aria-expanded")).toBe("true")
      expect(nav.find(".tool-nav__panel").attributes("style") ?? "").not.toContain("display: none")

      // Clicking the same trigger again collapses it.
      await trigger?.trigger("click")

      expect(trigger?.attributes("aria-expanded")).toBe("false")
   })

   /// A category button controls a panel, so the two have to be wired
   /// together by id or a screen reader is told a list exists but not
   /// which one.
   it("points every trigger at the panel it controls", async() => {
      const nav = await mountSuspended(ToolNav)

      for (const trigger of nav.findAll(".tool-nav__trigger")) {
         const id = trigger.attributes("aria-controls")

         expect(id, "trigger controls nothing").toBeTruthy()
         expect(nav.find(`#${id}`).exists(), `no panel with id ${id}`).toBe(true)
      }
   })

   /// A group of one is a link to that tool, not a dropdown wrapping a
   /// single item. Both shapes are live in the registry today.
   it("renders a single-tool group as a direct link", async() => {
      const nav = await mountSuspended(ToolNav)
      const singles = TOOL_GROUPS
         .map((group) => toolsByGroup(group))
         .filter((tools) => tools.length === 1)

      expect(singles.length).toBeGreaterThan(0)

      for (const [tool] of singles) {
         const link = nav.find(`.tool-nav__list > li > a[href="${tool?.path}"]`)

         expect(link.exists(), `${tool?.slug} is not a top-level link`).toBe(true)
      }
   })
})

describe("SiteMenu", () => {
   /// The same guarantee the header carries: the sheet is where every
   /// internal link lives at phone width, so a tool missing from it is a
   /// tool with no route into it below 55rem (`$compact`).
   it("links to every registered tool", async() => {
      const menu = await mountSuspended(SiteMenu)
      const hrefs = menu.findAll("a").map((link) => link.attributes("href"))

      expect(hrefs.toSorted()).toEqual(TOOLS.map((tool) => tool.path).toSorted())
   })

   /// Collapsing must not cost the links their place in the HTML. A closed
   /// <details> keeps its contents in the DOM — that is the whole reason
   /// for using it over mounting the list on demand — and this is the test
   /// that fails if anyone "optimises" it into a v-if later.
   it("renders the tools of a collapsed group rather than mounting on demand", async() => {
      const menu = await mountSuspended(SiteMenu)
      const shut = menu.findAll(".site-menu__group").filter((group) =>
         !(group.element as HTMLDetailsElement).open)

      expect(shut.length).toBeGreaterThan(0)

      for (const group of shut) {
         expect(group.findAll("a").length).toBeGreaterThan(0)
      }
   })

   /// Mounted off any tool route, so no group is the current one. Every
   /// group starts shut, which is the point of the change: the whole site
   /// is one screen of category rows rather than a screen and a half of
   /// links.
   it("starts every group collapsed away from a tool page", async() => {
      const menu = await mountSuspended(SiteMenu)

      for (const group of menu.findAll(".site-menu__group")) {
         expect((group.element as HTMLDetailsElement).open).toBe(false)
      }
   })

   /// The other half of that trade: arriving on a tool page opens the
   /// group holding it, so the sheet opens on where you are and the
   /// neighbouring tools — the cross-navigation it exists for — are still
   /// one tap away rather than two.
   it("opens the group holding the current page", async() => {
      const menu = await mountSuspended(SiteMenu, { route: "/weight-converter" })
      const open = menu.findAll(".site-menu__group")
         .filter((group) => (group.element as HTMLDetailsElement).open)

      expect(open.length).toBe(1)
      expect(open[0]?.find("a[href=\"/weight-converter\"]").exists()).toBe(true)
   })

   /// One open at a time is the browser's job via `name`, not something to
   /// arrange in script — so what is asserted here is that the attribute
   /// is actually on the elements and shared across them.
   it("names the groups into a single accordion", async() => {
      const menu = await mountSuspended(SiteMenu)
      const names = menu.findAll(".site-menu__group")
         .map((group) => group.attributes("name"))

      expect(names.length).toBeGreaterThan(1)
      expect(new Set(names).size).toBe(1)
      expect(names[0]).toBeTruthy()
   })

   /// From `$compact` up the layout hides the menu, sheet and all. A modal
   /// left open inside a hidden element keeps the page inert and its scroll
   /// locked with nothing on screen to close, so crossing the breakpoint
   /// with the sheet open — a tablet turned to landscape — has to close it.
   it("closes the sheet when the header takes over", async() => {
      let onChange: ((event: { matches: boolean }) => void) | undefined
      const matchMedia = vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
         matches: false,
         media: query,
         addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => {
            onChange = listener
         },
         removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList)

      try {
         const menu = await mountSuspended(SiteMenu, { attachTo: document.body })
         const sheet = menu.get("dialog").element

         await menu.get(".site-menu__trigger").trigger("click")

         expect(sheet.open).toBe(true)
         expect(matchMedia).toHaveBeenCalledWith("(width >= 55rem)")

         // Narrowing again is not a reason to close anything.
         onChange?.({ matches: false })
         expect(sheet.open).toBe(true)

         onChange?.({ matches: true })

         expect(sheet.open).toBe(false)
         await vi.waitFor(() => expect(document.documentElement.style.overflow).toBe(""))

         menu.unmount()
      }
      finally {
         matchMedia.mockRestore()
         document.documentElement.style.overflow = ""
      }
   })

   /// A group of one is a link to that tool, exactly as in the header —
   /// `useToolGroups` is what makes that one rule rather than two.
   it("renders a single-tool group as a direct link", async() => {
      const menu = await mountSuspended(SiteMenu)
      const singles = TOOL_GROUPS
         .map((group) => toolsByGroup(group))
         .filter((tools) => tools.length === 1)

      expect(singles.length).toBeGreaterThan(0)

      for (const [tool] of singles) {
         const link = menu.find(`.site-menu__groups > li > a[href="${tool?.path}"]`)

         expect(link.exists(), `${tool?.slug} is not a top-level link`).toBe(true)
      }
   })
})
