---
uri: synth://root/synth-plan-report-not-enforced
kind: bug
status: open
severity: medium
---

# synth: the synthdeck task plan can go stale for many steps and nothing notices

> **Found in:** run Initial (greenfield site and logo, Dec 2026), reported by the operator while step 18 was running.
> The operator is to move this file to the repository of the synth skill (`~/.claude/skills/synth`), which is not this
> one. Everything below was confirmed against the skill files named; none of it was run against a second session.

## Symptom

In run `Initial` the orchestrator (a Claude Code session following the synth skill) called `report_plan` for the last
time at step 9 (waiting on the design review). It then did steps 10 to 17 (two coding slices, two evolutionary-design
loops, two design-bashes, documentation) and started step 18 without sending any report. The operator's synthdeck page
showed "step 9, waiting" for about two hours of work, and, because the server sets `started_at`, `waiting_since` and
`ended_at` itself when it receives a report, a late catch-up would give steps 10 to 17 the same timestamp.

The run's own ledger was current the whole time: every plan step had its status, `validate` passed before each commit
and `turn-check` passed at the end of each turn.

A second miss in the same run has the same shape: during the site design-bash (step 16) the orchestrator did not
subscribe to the item list and did not set item states, until the operator asked. The design-bash talent already says
both (`talents/design-bash/TALENT.md`, steps 2 to 3: "watch only the list with one listener", "Mark the items you take
up `in_progress`, and `done` when they are done"). The orchestrator had not read that talent when it ran the step.

## Reproduction

Not deterministic; it depends on the session's behaviour. It happened in a long run that was compacted once:

1. Start a codesign run with a task plan and report steps 1 to 9 correctly.
2. Let the context be compacted at about step 9 to 10 (the summary keeps a "pending tasks" list).
3. Continue through the later steps, keeping the ledger valid and `turn-check` passing.
4. Open synthdeck: the plan still shows the last reported state.

## Expected

The plan shown in synthdeck follows the run's real state. The skill says so twice ([SKILL.md](../SKILL.md), How a Run
Works step 5: "print the step line and `report_plan`"; protocols/synthdeck.md, Reporting: "wherever the step line is
printed: at each step's start, wait and end"). It should also be hard to forget, as the ledger is.

## Why it was missed (the orchestrator's account, checked against the skill text)

1. **Only the ledger is enforced mechanically.** `ledger.mjs validate` gates every commit, `ledger.mjs turn-check` gates
   every turn end, and a Stop hook repeats it. Nothing fails when a report is skipped; the only symptom is a stale
   page that the orchestrator is not looking at. The skill therefore makes the ledger a hard requirement and the plan
   report a soft one.
2. **The instruction is one clause in a long sentence.** In SKILL.md step 5 it sits between "read its `TALENT.md`" and
   "record the result in the ledger, commit"; the rules (when, what may change, `structure_changed`,
   `stale_revision`) are about line 834 of an 800-line protocol file, read once early. After a context compaction the
   orchestrator worked from a summary, which turned the rule into a to-do item.
3. **Each report is costly.** It resends the whole step tree (about 40 steps) with exact structure, so reporting at
   every state change looks expensive, and batching looks reasonable.
4. **"The last report wins" and "a report is safe to repeat" read as permission to catch up later.** The skill does not
   say that the server stamps times at receipt, so a late catch-up is wrong, not just late.
5. **Per-step guidance is not re-surfaced.** SKILL.md says "read its `TALENT.md`" at each step, but nothing checks that
   the session did. After the compaction the design-bash guidance (subscribe, item states) was not in context and was
   not re-read.

## Files

In the synth skill (not this repository), a best guess:

* `scripts/ledger.mjs`: record the last reported state in the ledger (for example `plan_reported: {revision, states}`)
  and have `turn-check` fail with one line ("report the plan: step 12 is done, synthdeck shows step 9 waiting") when
  the ledger's plan statuses differ from it. `validate` accepts the field. A resume reads it.
* `protocols/synthdeck.md`, Reporting: say that report times are set by the server at receipt, so a late report falsifies
  them; say that the report is part of the step's end, before the ledger commit.
* `SKILL.md`, How a Run Works step 5: a short per-step checklist (read TALENT.md; print the step line; `report_plan`;
  do; ledger; commit; `report_plan` again at the end) in place of the one long sentence.
* Optional: let `report_plan` take one step's state change as a patch, so that reporting at every change is cheap. That
  is a change to the synthdeck server, not the skill.
* After a compaction or a resume, the skill's resume step should re-read the plan from synthdeck (`get_plan`), compare
  it with the ledger and correct it before anything else, and re-read the TALENT.md of the step that is running.

## Tests

* **unit:** `turn-check` exits 1 when the ledger plan has a step `done` that `plan_reported` still shows `waiting`, and
  exits 0 after the report is recorded; a run without `plan_id` is unaffected.
* **unit:** `validate` rejects a `plan_reported` revision that is not the run's approved revision.
* **scenario:** a scripted session that finishes three steps without calling `report_plan` is refused at turn end.
* **operator:** after a run with a compaction in the middle, the synthdeck plan matches the ledger at every step.
