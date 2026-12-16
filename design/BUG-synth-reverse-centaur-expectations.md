---
uri: synth://root/synth-reverse-centaur-expectations
kind: bug
status: open
severity: medium
---

# synth: the reverse-centaur protocol does not say how clear, ordered and complete a task's steps must be, and the operator rejected the deploy task twice

> **Found in:** run Initial (greenfield site and logo, Dec 2026), reported by the operator. The operator is to move this
> file to the repository of the synth skill (`~/.claude/skills/synth`). Checked against `protocols/reverse-centaur.md`
> as installed on 2026-12-16.

## Symptom

At the close of the run the orchestrator created one task for the operator to deploy and try out the site (Google Cloud
service account and key, a Google Sheet, a Netlify site, environment variables, four domains, two checks). The operator
rejected it twice, each time for a reason the protocol never mentions:

1. **Round 1 (5 steps): not enough instructions.** The steps said what to do ("create a service account", "create the
   Netlify site from the repository") but not how: no clicks, no console pages, no place to find the service account's
   email address, no way to create the JSON key, no links and nothing to copy. The operator asked for every step to be
   clear, with URL links and items to click to copy in place.
2. **Round 2 (10 steps): links and copy buttons out of order.** The steps had the right content, but all the text came
   first, then the links, then the copy buttons ("paste the first value below", "the second value", "the four buttons
   above"). The operator had to match a sentence to a button by position and jump up and down the step. The operator
   asked for the sections to follow the order of use: explain, link, explain, copy button, explain, link, and so on, with
   each link or button directly after the sentence that tells what to do with it.

The third version, written that way, was accepted ("looking great").

## What the protocol says today

`protocols/reverse-centaur.md`, How to write the steps, says only: one check per step, a key and a title, `sections` is
`markdown` "for what to do and what to look for", `action` "for a command exactly as it must be run (the operator copies
it with one click)", and `link` "for an http or https address". It says nothing about:

* the **order** of sections inside a step;
* how much **detail** a step needs, or who the reader is (a person who has never opened this console);
* what an `action` may hold besides a command (the operator, and later the orchestrator, used it for names, values and
  titles to paste, which works well but is not stated);
* how a step refers to a value produced in an earlier step;
* what to do when the steps set up a **third-party service** the orchestrator cannot see or test.

## Why it was missed (the orchestrator's account, checked against the protocol)

1. **"One check per step" fits a validation checklist, not a setup procedure.** The protocol's examples are checks
   ("a manual validation checklist"). A deployment is a procedure of many small actions in several consoles. With only a
   "one check per step" rule, the orchestrator wrote a step per topic and put the actions in prose.
2. **Sections are described by kind, not by sequence.** Each kind is defined on its own. A writer who groups text first
   and the clickable items after it satisfies every sentence of the protocol, and the page then reads badly.
3. **The deploy task rule is vague.** "The steps to deploy what was merged, with the checks that show it worked" does not
   say the reader may be new to Google Cloud or Netlify. The orchestrator also had `docs/DEPLOYMENT.md` and pointed to
   it, which made the task feel finished, but the operator asked to work from the task and not from a second document.
4. **No self-check before saving.** Nothing tells the orchestrator to read the task as the operator will see it (the
   order of the page) before it saves. The first version also contained a garbled sentence ("Reply with just the sheet's
   id ... is not needed either") that a read-through would have caught.
5. **Several smaller mismatches** the orchestrator made, which a clearer protocol would have prevented:
   * It saved one task titled "Deploy the portal and try it out", while the protocol names two tasks,
     `<Feature title>: Deploy` and `<Feature title>: Try It`, with `client_key` step `deploy` and `try`. The two names
     and the single task disagree in practice; the operator never asked for either form.
   * It used `client_key` `Initial-deploy-tryout-1`, not `<run>-<step>-<n>`.
   * Its `summary` held literal backslash-n sequences instead of line breaks (the argument is a plain string, and the
     protocol does not say whether `\n` is read as a line break).
   * Steps referred to other steps by number ("step 7", "step 6"), although the protocol says the page numbers the steps
     itself and a step must never start with a number. A rewrite that adds or reorders a step silently breaks every such
     reference; it needs to refer to a step by its title.
   * `get_reverse_centaur` refused a call that left out `task` with `not_allowed` ("belongs to a different project, task
     or agent"), although the schema lists `task` as optional. The protocol's own call shape,
     `get_reverse_centaur({project, task, agent, id})`, includes it, but the error text points the wrong way.

## Expected

The protocol says, in one short section, what a good operator task looks like, so that the first version is accepted.

## Files

In the synth skill (not this repository), a best guess:

* `protocols/reverse-centaur.md`, How to write the steps: a new subsection "Writing for the person doing it" with these
  rules:
  * **Order of use.** Inside a step, every `link` and `action` section comes directly after the `markdown` sentence that
    says what to do with it, in the order the operator does things: explain, link, explain, copy, explain, link. Never
    gather the text first and the buttons after. A `markdown` section that refers to "the value below" or "the button
    above" is wrong; name the value instead.
  * **One action per sentence, one value per button.** One thing to paste per `action`, with the field name it goes
    into in the sentence before it.
  * **Assume the reader is new to the console.** For a third-party service, give the page to open (a `link`), the exact
    label of each button or field to click, and where to find any value the step needs (for example "the Email column
    of the `waitlist-writer` row"). Say once that button names can change and the goal stays.
  * **Say what "done" looks like** for each step: a message, a status, a command output, and whether to paste anything
    back. A pure setup step may need nothing pasted back; say so, instead of leaving the rule "say in each step what
    result to paste back" unanswered.
  * **Refer to earlier steps by title**, never by number, and say what was produced there ("the service account's email
    address you copied in Create the service account").
  * **No secret in a step, ever,** and a step that handles a secret says where it may go and when to delete it. A copy
    button may hold names, fixed text and non-secret values only.
  * **Read it back before saving.** Walk through the task as the operator will see it, top to bottom, and check that each
    link and button sits after its sentence, that no step depends on a later one, and that no sentence is broken.
* `protocols/reverse-centaur.md`, The deploy and try-out tasks: say that a step list for a deployment is a procedure,
  not a checklist (several small actions per step is expected, and "one check per step" applies to the try-out checks);
  say that the task is written for someone doing it for the first time; and settle whether it is one task or two. Say
  which title and `client_key` to use (and make the example in the final report match).
* `protocols/reverse-centaur.md`, a line that `summary` and `text` take real line breaks, not backslash-n.
* `protocols/reverse-centaur.md`, How to react: a rejected task with no comment still means "read the steps as the
  operator would and fix the order, detail and wording"; ask a question only when the cause is not guessable.
* `talents/presubmit/TALENT.md` (the close step that creates the deploy and try-out tasks): link to the new section.
* Synthdeck (the server, not the skill): make `task` optional in `get_reverse_centaur` as its schema says, or say in
  the error that it is required.

## Tests

* **scenario:** given a merged run whose deployment needs a Google Cloud service account, a key, a Google Sheet and a
  Netlify site, the orchestrator saves a task whose every `link` and `action` section directly follows a `markdown`
  section that names it, and which has no `markdown` section containing "below" or "above" as a pointer to a button.
* **scenario:** the same task contains no step that starts with a number or refers to another step by its number.
* **unit:** a lint of a saved task (title, sections, kinds) fails when two `action`/`link` sections are adjacent without
  an explaining `markdown` section between them, when a `summary` or `text` holds a literal backslash-n, or when any
  section matches a secret pattern (a private key header, a token prefix).
* **scenario:** a setup step with a third-party console names the page (a link), the label of the control and where to
  find each value it needs.
* **operator:** the first version of the next deployment task is accepted without a rewrite.
