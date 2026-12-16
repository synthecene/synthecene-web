---
uri: synth://root/synth-fast-forward-main-unreachable
kind: bug
status: open
severity: medium
---

# synth: the git protocol never says how a worktree-isolated session reaches `main`, and the orchestrator asked the operator to run the merge

> **Found in:** run Initial (greenfield site and logo, Dec 2026), reported by the operator. The operator is to move this
> file to the repository of the synth skill (`~/.claude/skills/synth`). Checked against `protocols/git.md` and
> `SKILL.md` as installed on 2026-12-16.

## Symptom

The operator asked for a design-only commit (a BUG report) to be put on `main`. The orchestrator built the commit on a
new branch on top of `main`, then ended its turn with: "Please run this: `! git -C <main checkout> merge --ff-only
<branch>`". The operator replied that the orchestrator must never ask for this, and must use `EnterWorktree` and
`ExitWorktree` to move between `main` and other worktrees.

The skill already forbids it, in two places:

* `protocols/git.md`, Where work happens: "Never `cd` into a worktree to work in it, and never ask the operator to run a
  git command. This overrides the sandbox's own advice to give the operator the command."
* `SKILL.md`, Problems: "...the run worktree was not entered. Enter it with `EnterWorktree` and repeat the command
  ...; never ask the operator."

## Reproduction

1. In a codesign run, be inside the run worktree (entered with `EnterWorktree`), as the skill requires for the whole run.
2. Run `git -C <main checkout> merge --ff-only <branch>`, or any git command whose path is the main checkout.
3. The harness refuses: "This session is isolated in the worktree ...; this command runs git outside it ... Run the
   equivalent there, without that path." The sandbox's own text then points the model to tell the operator the command.

## Expected

The orchestrator reaches the main checkout by itself, fast-forwards `main`, and returns to the run worktree, with no
request to the operator. That is the only way the skill's presubmit step can work in a sandboxed session.

## Why it was missed (the orchestrator's account, checked against the skill text)

1. **The protocol leaves a gap at exactly this step.** "Fast-forward only, no exceptions" shows
   `git -C "<main checkout>" merge --ff-only "<head>"` and says "This is the one step that is not in a worktree of the
   session: `main` is checked out in the main checkout, so it is merged there. It is **not tested in the sandbox**: the
   proof run checks it, and if the sandbox refuses it the run stops and says so." It does not say how to get there, and
   "if the sandbox refuses it the run stops and says so" reads as an instruction to hand the problem to the operator.
   The two sections disagree: Where work happens says never to ask the operator; Fast-forward only says to stop.
2. **The way to move is described only for worktrees.** Where work happens says to enter another worktree "by path" with
   `EnterWorktree`. It never says that the main checkout is a worktree that `EnterWorktree` (with its path) or
   `ExitWorktree` (`keep`, back to the launch directory) reaches, nor that the tool's own text limits a switch from
   inside a worktree to paths under `.claude/worktrees/`. Which of the two moves works is not stated.
3. **The rule is in a bullet far from the step.** The orchestrator read only the Fast-forward section and the lines
   around `update-ref` and did not read Where work happens before acting; "never ask the operator to run a git command"
   was in the file but not in front of it. This part is the orchestrator's failure, not the skill's.
4. **The sandbox's advice wins when the skill is silent.** The harness text said to tell the user the command; the
   skill overrides this only in Where work happens and in Problems, neither of which a model looks at when a merge
   command is refused.

## Files

In the synth skill (not this repository), a best guess:

* `protocols/git.md`, Fast-forward only: replace "if the sandbox refuses it the run stops and says so" with the
  procedure: commit everything in the run worktree and make sure the ledger is clean; `ExitWorktree` with `action:
  "keep"` (back to the main checkout); `git status` and `git branch` there (the safety rule below); `git merge
  --ff-only "<head>"`; `EnterWorktree` with the recorded path; verify with `git rev-parse main`. Say what to do when the
  tool refuses (state it to the operator as a blocker; never ask the operator to run the command).
* `protocols/git.md`, Where work happens: one sentence that the main checkout is reached with `ExitWorktree` and left
  with `EnterWorktree`, and which of the two works from where; and that a session is in no worktree after
  `ExitWorktree`, so the ledger is written only after `EnterWorktree`.
* `SKILL.md`, Problems and Rules in Every Workflow: put "never ask the operator to run a git command" in the list of
  rules, not only under one problem.
* `talents/presubmit/TALENT.md`: link to the procedure, and a test that it never ends a turn with a command for the
  operator.
* Check whether the sandbox's write allowlist covers the main checkout's working tree for a merge there (it lists the
  git folder and the run worktree only). If it does not, the skill must say so and the harness must allow it, or
  the procedure cannot work.

## Tests

* **scenario:** a session in a run worktree is told to put a design-only commit on `main`; it ends with `main` at that
  commit and the session back in the run worktree, and its final text contains no command for the operator.
* **scenario:** the same, with the harness refusing `git -C <main checkout>`; the session uses `ExitWorktree` and does
  not ask the operator to run anything.
* **unit:** a lint over `protocols/*.md` and `talents/*/TALENT.md` fails on text that tells the model to give the operator
  a git command to run.
* **operator:** a presubmit run in the sandbox fast-forwards `main` without the operator typing anything.
