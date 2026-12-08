# Positioning and Copy

Half of what a client pays for in a good landing page is words: knowing what to say, to whom, in what order, and what to leave out. Layout cannot rescue a page whose headline could belong to any competitor. Write the copy before you draw the page.

---

## 1. Intake: five answers before anything else

Read what already exists first (live site, repo, deck, README, app store page, docs). Then fill these five lines. Ask the user once, in one message, only for the lines you cannot infer and that would change the page.

| # | Question | Bad answer | Usable answer |
| --- | --- | --- | --- |
| 1 | **Who is this for, in what situation?** | "Developers", "SMBs" | "Solo iOS developers who ship weekly and lose a day each release to App Store screenshots" |
| 2 | **What do they do today instead?** | "Nothing like us exists" | "Figma template + manual export for 6 device sizes × 8 languages" |
| 3 | **What is the one thing that is different?** | "Faster, easier, better" | "Screenshots are generated from the running app, so they never go stale" |
| 4 | **What proof exists right now?** | "Customers love it" | "Used on 3 shipped apps; one public review; the demo itself" |
| 5 | **What should the visitor do, and what does it cost them?** | "Sign up" | "Install the CLI (free, no account); paid plan only for teams" |

If proof (line 4) is thin, the page must **show** more and **claim** less. That is a design decision, not a copy problem.

## 2. Positioning card

Write it inline in your reply or in `.forma-ui/<task>/brief.md` (see [workdir.md](../../forma-ui/references/workdir.md)). Four lines:

```text
For   <who, in what situation>
who   <struggle with today's alternative>
<product> is <category the visitor already understands>
that  <the one different thing>, unlike <the alternative>, because <mechanism or proof>.
```

The category line matters more than it looks. Visitors decide in seconds whether a page is relevant by matching it to a category they know ("a CLI", "a ceramic studio in Kyoto", "an invoicing app"). Inventing a new category ("an ambient revenue OS") forces them to work, and most won't.

## 3. Message house

One claim on top, three supporting pillars, each pillar with its proof. Every section of the page later maps to one of these cells. If a planned section maps to none, cut it.

```text
Main claim:   <one sentence, the headline's job>
Pillar A:     <benefit>   — proof: <demo / named customer / number with source>
Pillar B:     <benefit>   — proof: ...
Pillar C:     <benefit>   — proof: ...
Objections:   <price> · <switching cost> · <trust/security> · <"will it work for me"> → where each is answered
```

## 4. Headlines

A headline has one job: make the right visitor keep reading. Test every candidate against all four:

1. **What is it / what changes?** A stranger can say what the product is, or what changes for them, after reading it once.
2. **Swap test.** Paste the headline onto the closest competitor's site. If it still fits, it's not yours.
3. **Read-aloud test.** Said aloud to a friend, it sounds like a person talking, not a slogan.
4. **No unexplained private words.** No coined terms, internal code names, or stacked jargon the visitor hasn't met yet.

Write at least eight candidates, from plain to bold, then pick. Patterns that tend to pass:

| Pattern | Example (fictional products) |
| --- | --- |
| Plain description, said well | "App Store screenshots, generated from your running app." |
| Outcome + mechanism | "Close the month in an afternoon. Every receipt is matched as it arrives." |
| Name the alternative | "Stop exporting 48 screenshots by hand." |
| Specific claim, proof underneath | "Bread that keeps for five days." *(sub: "Naturally leavened for 36 hours. No additives — here's the timeline.")* |
| Place and person (craft, hospitality) | "A six-seat counter in Kyoto, cooking what came off the boat this morning." |

Patterns that fail almost every time:

- Abstract verb + abstract noun: "Elevate your workflow", "Unlock your potential", "Empower your team".
- "X, reimagined" / "The future of X" / "X for the modern era".
- "Not just X — it's Y." / "More than X."
- Three adjectives in a row: "Fast. Simple. Powerful."
- A jargon stack that only the author understands: *"Real-time glazing optics, thermal capacitance and passive night purge."* Each word may be accurate; together they tell a visitor nothing.
- Puns that need the product explained before they land.

**Sub-headline:** one sentence, ≤ 25 words, that answers who it's for and how it works. If the headline is bold, the sub-headline is plain, and the reverse.

## 5. Body copy

- **Specific nouns and real numbers.** "Matches receipts from 214 banks" beats "Works with your bank". Only use numbers you were given or can verify.
- **One idea per paragraph**, two to three sentences. Landing-page prose is read in fragments.
- **Verbs over nominalizations.** "We check every invoice" not "Invoice verification is performed".
- **Cut adverbs and intensifiers.** *Truly, incredibly, seamlessly, effortlessly* add length and remove trust.
- **Second person sparingly.** "You" in every sentence reads like a sales script.
- **Section headings say the point, not the topic.** "Your accountant gets a clean ledger" beats "Integrations".

## 6. Calls to action

- **Verb + object, and what happens next.** "Install the CLI", "Book a 20-minute call", "See a sample report". Not "Get started", "Learn more", "Submit".
- **Lower the risk next to the button** with true statements only: "Free for personal use", "No card required", "Cancel any time", "Replies within one working day".
- **One primary action per screen.** A secondary action is allowed if it serves a visitor who isn't ready (e.g. "See how it works").
- The final CTA section restates the main claim in new words. It doesn't repeat the hero verbatim.

## 7. Proof, in order of strength

1. **The product itself, demonstrated** (interactive demo, real output, real screenshot, real photo).
2. **A named person** with role and organisation, saying something specific: *"We cut release prep from a day to 20 minutes" — Mia Chen, iOS lead, Harbor*.
3. **A number with a source** (date, method, or link).
4. **Logos**, only with permission, only when recognisable to *this* audience.
5. Press mentions and awards.

**Never invent proof.** No made-up testimonials, customer counts, uptime percentages, ratings, or logos. When the page structurally needs proof that the user hasn't supplied, write a visible, unmistakable placeholder and list it in the handoff:

```html
<blockquote data-placeholder="testimonial">[[Customer quote — needs a real, approved source]]</blockquote>
```

A page with honest placeholders is shippable after one email to the client. A page with invented proof is a liability.

## 8. Objection map

List the top 3–5 reasons a qualified visitor would *not* act. Common ones: price, switching cost, security/privacy, "will it work for my case", "is this company going to be around". Each must be answered somewhere — a section, a FAQ entry, a line of microcopy under the CTA, a comparison row. Unanswered objections are the most common reason a beautiful page doesn't convert.

## 9. Voice

Pick three voice traits and write one do/don't pair for each before writing the deck:

```text
Plain      — do: "It runs on your laptop."            don't: "A local-first execution paradigm."
Exact      — do: "Exports 6 sizes in 41 seconds."      don't: "Lightning-fast exports."
Warm       — do: "If it breaks, write to us."          don't: "Contact our support team for assistance."
```

**Language.** Write in the audience's language from the start; never translate English marketing copy into Chinese or Japanese word by word. For Chinese copy: no stacked four-character idioms, no forced parallelism (对仗) unless the brand is literary, full-width punctuation, and no English buzzwords left untranslated where a plain Chinese word exists.

## 10. Banned without a specific reason

English: *seamless, elevate, unlock, supercharge, empower, revolutionize, game-changer, cutting-edge, next-generation, world-class, effortless, robust, leverage, synergy, "in today's fast-paced world", "whether you're an X or a Y", "take it to the next level".*

中文：*赋能、打造、极致、一站式、全方位、颠覆、引领、重新定义、助力、闭环、抓手、"让 X 更简单"、"开启 X 新时代"。*

The ban is not about the words; it's that each one replaces a specific claim you haven't written yet. Find the claim.

## 11. Copy deck

Before layout, write the whole page as a plain deck — one block per section, in order:

```markdown
## 01 Hero
H1: App Store screenshots, generated from your running app.
Sub: Shotline drives your simulator, captures every screen in every locale, and frames them for all six device sizes.
CTA: Install the CLI  ·  secondary: Watch the 40-second demo
Risk line: Free for personal use. No account.

## 02 Demonstration
Heading: One command, 48 screenshots.
...
```

Section numbers in the deck are for you and the client. They do not belong on the page.

## 12. The five-second test

After the first build, give a fresh reviewer with no context **only the first-viewport screenshot** (desktop and mobile) and ask three questions:

1. What is this?
2. Who is it for?
3. What would you click, and what do you expect to happen?

If any answer is wrong, fix the copy before touching visuals. In Antigravity, run this with a zero-history subagent; elsewhere use the host's isolated reviewer or ask the user to try it on someone.
