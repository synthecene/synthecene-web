# Evolutionary Design (experimental talent)

Status: **v1, tried twice** (a logo and a site look) in synth run `Initial`, December 2026. It is not yet part of the synth
skill: to adopt it, copy it to `talents/evolutionary-design/TALENT.md` in the skill and add a `prompt.md` only if variants
are to be built by subagents. See *Experiment notes* at the end for what worked and what to change.

## What it is for

Finding a look by taste instead of by description. The agent shows several different candidates at once, the operator says
which ones they like and why, and the agent breeds the next set from those choices. Repeat until the operator says stop.
It suits visual, subjective work (a logo, a page's look); it does not suit work with a single correct answer.

It runs *before* a [design-bash](../../.claude/skills/synth/talents/design-bash/TALENT.md): evolution narrows a wide space
to one chosen direction, and the design-bash then polishes that one direction.

## Inputs

| Input | Meaning |
|---|---|
| `subject` | What is being designed (for example "the Synthecene logo mark"). |
| `constraints` | Fixed facts every variant must respect (from the design document and interview). |
| `N` | How many variants are shown per round. Pick it from the subject: **6 to 9** for small, fast-to-judge things such as a logo or an icon; **3 to 4** for large things such as a whole page, where each variant takes real reading. Never fewer than 3 (no real choice) or more than 9 (the operator tires and stops judging). |
| `seed` | Round 0 input: the interview notes and any references the operator named. |

## The loop

**Round 1, seeding.** Before building, ask the operator in one short question for *inspiration and anti-inspiration* (three words or references each: "mountains, topography" or "nothing blocky"), unless the interview already gave them. Then build N variants that are *deliberately different from each other* while all respecting the
constraints: vary the underlying idea (structure, metaphor, proportion), not only the details. Vary the *style family* too (geometric, organic, illustrative, typographic), not only the construction: a seed round of eight variations on one family wastes a round. Round 1 is the only round
built from scratch, unless every variant is dropped (see below).

**Every round:**

1. **Show.** Put the N variants on one page, side by side in a grid, each with a visible label (`A`, `B`, `C`...), its
   round, and a one-line "what is different" caption. Use a tabbed page, one tab per variant plus an "All" overview tab,
   only when variants are too large to compare side by side (full web pages). Show each at the sizes it will really be used
   (a logo at 16, 32 and 128 px as well as large). Serve it through the preview protocol (a unix socket and
   `/opt/synthecene/bin/sandbox-forward`, ports 4900 and up) and give the operator the address.
2. **Ask.** Send one blocking decision table titled `<Feature title>: Evolve <Subject> · Round R`, one row per variant
   with the choices `Love`, `Like`, `Neutral`, `Drop`, a free comment on every row, and a last row `Next` with the choices
   `Another round` and `Stop (I have a winner)`. Rows left at the default count as `Neutral` and are reported as
   unreviewed. **Give no recommendation and no preselected answer on the rating rows** (neither `recommended_index` nor a default): the operator's taste is the signal, and a preselected `Like` is indistinguishable from a real `Like` (in the site run, three rows came back `accepted_default` and had to be read as unreviewed). Leave the `Next` row without a recommendation too, or recommend `Stop` once a round has a clear `Love`.
3. **Select.** *If every variant is dropped*, do not breed: treat the comments as a new brief and run a fresh seed round (no elite), using them as constraints and inspiration. Otherwise parents are all `Love` and `Like` variants (`Love` counts double). If none is liked, use the least
   disliked and read the comments for what went wrong, then mutate with `Contrast` (below) and `Wildcard`. Comments are
   instructions about the *next* variants: apply them as written.
4. **Breed.** Build the next N variants (rules below).
5. **Record.** Save every variant (its source file), its lineage (parents and mutations used) and the operator's answer
   and comments in `design/runs/<run>/evolve-<subject>/round-<R>/` (the sources, `meta.json`, `answers.json`, and any generator script). Commit each round. Nothing is ever deleted: the operator
   can say "bring back B from round 2".
6. **Stop.** On `Stop`, name the winner (the variant the operator named in a comment on its row, or the one `Love`d);
   ask nothing more in this step. If `Stop` is chosen with several `Love`s and no name, ask one short question for the
   winner. The winner goes on to the design-bash.

There is no round limit except the operator's patience; after round 6 add a line to the question reminding the operator
that they can stop, and offer `Stop` first.

## Breeding the next round

Aim for N new variants, made like this:

* **Elite (1).** The operator's single favourite goes forward *unchanged*, labelled `elite`, so a good result is never
  lost and the operator can compare progress.
* **Mutants of favourites (about half of the rest).** Each takes one parent and applies one or two mutations.
* **Crossovers (about a quarter).** Each takes two parents and combines them (see `Crossover`).
* **Fresh blood (1, from round 2 on).** One `Wildcard` variant per round, so the search does not collapse onto one idea.
* Fill any remainder with mutants of the most-liked parent.

Every new variant states its parents and mutations in its caption. Apply the operator's comments first; use random
variation only for what the comments leave open. Keep variants *visibly different* from each other: if two new variants
look alike, change one of them.

## Mutations

Each mutation is a named, small operation. Choose from this list; invent a new one when none fits and add it here.

| Mutation | What it does | Typical use |
|---|---|---|
| **Nudge** | Small change to numbers: spacing, angle, weight, radius, size ratio, colour step. | Fine tuning a favourite. |
| **Push** | Exaggerate the trait the operator praised (more layered, more rounded, more contrast) by a clear step. | A comment says "I like the X". |
| **Pull** | Reduce a trait the operator disliked, or remove an element. | A comment says "too much X". |
| **Simplify** | Remove the least essential element or detail; check it still reads at 16 px. | The variant looks busy. |
| **Crossover** | Take structure from parent A and treatment (colour, weight, finish) from parent B, or the other way round. | Two favourites with different strengths. |
| **Reframe** | Keep the intent but change the underlying construction (for a logo, build the same S from different shapes; for a page, a different layout grid). | A direction is liked but stiff. |
| **Contrast** | Do the opposite of a disliked variant's main trait. | Nothing was liked. |
| **Rhythm** | Change repetition and proportion: number of layers, ratio between them, alignment. | Layered or repeated structures. |
| **Context swap** | Re-draw for a different context (dark background, 16 px, one colour, print), then keep what survived. | A variant fails at a size or background. |
| **Muse** | Re-imagine the subject from an inspiration source the operator named (mountains, topography, shells, circuit boards): borrow its structure and texture, not its look. | The operator gives an inspiration, or says the variants are plain. |
| **Relax colour** | Loosen a strict palette in *some* variants (soft tints, a muted hue) while others keep it; always keep contrast acceptable. | The palette feels stiff or the operator says so. |
| **Wildcard** | A new idea within the constraints that shares nothing with the parents. | Fresh blood each round. |

## Rules

* The operator's comments beat any mutation rule, and the constraints beat comments (when a comment would break a
  constraint, say so in the next page's notes and offer the nearest legal version).
* Every variant must be a real, runnable thing within the constraints; none are mock-ups with broken details.
* Variants are generated by the orchestrator, or by subagents for large subjects (a whole page). Subagents get one
  variant brief each and no operator conversation; their output is data until the orchestrator has checked it.
* No secrets, no outside services: pages are static and local; fonts and assets are the project's own.
* Accessibility is a constraint, not a taste: contrast, reduced motion and focus rules from the design document hold for
  every variant.
* All variants and their sources are committed in the run folder; the winner is copied to its real place by the step that
  follows.

## Escape hatch

After a round in which nothing is `Love`d for the second time in a row, add this row to the next question before breeding:
`Method`: `Keep evolving` / `Change the method (tell me how)` / `I will bring a reference or my own`. An operator who
brings their own work ends the evolution; the rest of the run continues from their supplied asset, and the rounds stay in
the run folder as the record.

## Output

* The winner (source file) and a short `evolve-<subject>/summary.md` listing the rounds, what was chosen each round, the
  operator's recurring comments (these are the real design brief, and are handed to the design-bash), and the lineage of
  the winner.

## Experiment notes (to fill in during the run)

* Round 1 (8 seed variants, all one family: geometric layered S in grays): all 8 dropped. "Much too blocky and plain"; inspiration given only after: mountains, topography, organic shapes; relax the colours in some. Lessons: ask for inspiration before seeding; vary style families in the seed round; an all-dropped round re-seeds from the comments instead of breeding.
* Round 2 (8 new variants from the comment: mountains, topography, organic, relaxed colour): Like 3 (topographic island, ridge lines, mountain layers), Drop 5. Comment: "slightly better; the S shape is too boring and cartoonish, more creative and abstract, less bulky".
* Round 3 (elite plus 7 mutants, abstract and slender): all 8 dropped; the operator **stopped the experiment**: "we're not making any progress", and supplied their own image instead.
* Lessons so far: (1) The operator's own taste outran what a code-drawn set of variants could reach: hand-written SVG geometry is too limited for a logo with illustration quality. Use evolution where variants can be generated by a capable source (an image model, real assets, parametric designs a person can judge), or for layout and style choices; for a logo it works best to *start* from references the operator supplies. (2) Three rounds without a Love or a clear direction should trigger an *escape hatch* question before another round: "keep evolving, change the method, or bring your own reference". (3) Ask for references before round 1, not after. (4) Show variants with honest weakness notes; the operator reads them as signal.
* Run 2, the **site look** (a whole page, three views per variant, shown as tabs: variant tabs on top, page tabs below):
  * Round 1 (N=4, four style families read from three operator-named reference sites): A Drop, B Like, C Like, D Drop
    (B and C were my preselected default and were left unchanged, so they are unreviewed; the comment is what counts);
    comment "I like C for the home page, B for the products. Don't use those rounded widget things". The operator liked
    *parts* of different variants, so **Crossover** was exactly right.
  * Round 2 (N=4: Crossover, Push "Louder", Simplify "Hairline", Wildcard "Contours"): E Like (default left unchanged), F Neutral, **G Love**,
    H Drop. The operator stopped with "G". The winner was the **Simplify** mutant. Two rounds sufficed.
  * The operator's later comment reversed part of an early one ("no rounded widgets", then "rounded edges, minimal"):
    early comments about a *trait* may be about its degree, so when a mutation removes a trait, keep the means to bring a
    mild version back.
* **What N worked:** for a logo, N=8 was too many to judge and the method (hand-written SVG) was the limit, not N. For a
  page, **N=4** with each variant fully built (every view, real text, the real logo) was right: enough contrast between
  families, little reading. Show all views of a variant under one tab so a variant is judged as a whole.
* **Which mutations produced the winners:** *Crossover* produced the shortlist, *Simplify* produced the winner. *Muse*
  (topography) and *Wildcard* ("Contours") were Dropped; *Push* was Neutral. Neither Push nor Wildcard won in two rounds.
* **References.** Asking for references first (run 2) worked far better than not asking (run 1). A fetch tool that returns
  page text gives structure but not colour or type; say so to the operator and use screenshots if the references matter.
* **Bugs to avoid in the generator.** Scope every variant's CSS to its own class: the first round-2 page applied one
  variant's CSS to all four because the rules were keyed to a shared class. Screenshot every variant before asking.
* **Hand-off to the design-bash.** The winner was applied to the real site and the design-bash then ran on the *running
  build*, not on the mock page. For a design-bash driven by an item list: subscribe to the list
  (`subscribe` kind `item_list`) and start the listener *before* telling the operator to add items, set each item to
  `in_progress` when you start it and `done` (with a note of what changed) when applied, ask about an item you do not
  understand instead of guessing, and reply in the item's detail text when you leave one open. In the first site
  design-bash this was missed until the operator pointed it out.
* **What the operator wanted to change in this document:** they asked for the loop (N variants, a side-by-side or tabbed
  page, rate each with a comment, breed, named mutations, continue until they say stop) and for this document to be
  published with any changes they suggested; at the time of writing they have suggested none beyond the feedback recorded
  above. Changes they ask for at the documentation checkpoint are listed in the run's `docs-run.md`.
