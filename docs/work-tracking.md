# Work tracking

<!-- tp-doc
lifecycle: reference
audited: 2026-08-23
register: none
-->

How open work is recorded, prioritised, and closed. Open work is a
[Tasklines](https://github.com/curtcox/todo/blob/v0.1.0/docs/formats/tasklines.md)
list, [TASKS.md](../TASKS.md). The commands here are the supported way to add,
close, and reclassify its tasks; the checks in `npm run work:check` assume
nothing else does.

## Where the data lives

| File                                                | Holds                                                                                         |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| [TASKS.md](../TASKS.md)                             | Open work, in Tasklines: name, state, title, notes, dependencies, and the resources it needs. |
| `STATUS-COMPLETE*.md`                               | Ledgers of work finished before TASKS.md (pipe tables). Closed, not added to.                 |
| [work/metadata.json](../work/metadata.json)         | Per-ID classification, verification command, dates, and evidence once closed.                 |
| [work/history.jsonl](../work/history.jsonl)         | Append-only journal of every add, close, and audit.                                           |
| [work/audit-report.json](../work/audit-report.json) | The last recorded periodic review — findings, and the ratchet snapshot it compares against.   |

TASKS.md is the source of truth for **what exists, what state it is in, and what
it waits on**. Each of those facts lives in one place:

| Fact                           | Where                                                                                               |
| ------------------------------ | --------------------------------------------------------------------------------------------------- |
| Open, done, in progress        | The task's box: `[ ]`, `[x]`, `[/]`, `[-]` (cancelled). `#planned` and `#deferred` tag an open box. |
| Waits on other work            | `after:` on the task                                                                                |
| Waits on a resource            | `needs:` on the task, naming a `#resource` task that `gives:` it                                    |
| Kind of work, how to verify it | `work/metadata.json`, keyed by the task's `^name`                                                   |

Only named tasks (`^ID`) are tracked; a task without a name, such as those in the
**Optional** section, is invisible to `work:*`. Tasklines owns the file's layout,
so it is excluded from Prettier, and `work:check` runs `tasklines check --strict`
on it. `npx tasklines next`, `show` and `link` work on it directly, but use the
`work:*` commands to add and close: they keep the metadata and journal in step.

## Commands

```sh
npm run work:next          # the single best thing to do now, and why
npm run work:unblocked     # everything actionable, best first
npm run work:list          # everything remaining, with blocking reasons
npm run work:add -- ...    # record new work
npm run work:retype -- ... # reclassify, with a recorded reason
npm run work:done -- ...   # verify and close
npm run work:check         # validate the whole registry
npm run work:import        # turn baselined ratchet debt into quality items
npm run work:audit         # periodic review of what the tracking has produced
npm run work:log           # recent changes
npm run work:diff          # changes since a git revision, derived from commits
```

### Finding the next thing to do

```sh
npm run work:next
```

Candidates are items with status `open` and no unfinished prerequisites. Among
those, the order is fixed and total:

1. **Class** — `broken-gate` > `release-gate` > `bug` > `quality` > `docs` >
   `feature`. A feature is never proposed while an unblocked bug or code-quality
   item exists, and nothing at all is proposed while a gate is red.
2. **Unblock count** — how many other unfinished items transitively depend on it.
3. **Effort** — remaining files for a ratchet-imported item (live from the
   baseline), otherwise 1. Smaller first, so a 5-file fix outranks a 164-file
   campaign of the same class.
4. **Age** — oldest `added` date first.
5. **ID** — lexicographic, so the answer never depends on file order.

Unattended items — plan-duration soaks, anything that is a wait rather than a
decision — stay in that order, but `work:next` does not hand them to a person as
the thing to _do_. It prints "start these, then do this": start the waits that
outrank the hands-on pick, then name the hands-on item. A red gate still wins
outright, so a soak is never started against a tree whose checks are unverified.
Mark a row with `--unattended` on `work:add`, or `"unattended": true` in
[work/metadata.json](../work/metadata.json). The eight `RQ-*` soaks are one
action: `npm run validate:mac -- --stage 8 --plan-duration`.

`work:next` prints which rule decided the pick and what came second. Filter with
`--type=bug,quality`; `--json` for scripting.

### Red gates are derived, not filed

`broken-gate` items are the one class nobody writes down. They are computed on
every read from `checks.json` — the committed record of which static-analysis
gates passed, written by `npm run checks:status` — one `GATE-<ID>` item per gate
that is failing.

Derivation is the point. A hand-filed row can be typed as something milder, left
open after the fix, or closed while the check is still failing; all three have
happened, and each one ends with a red gate nobody is looking at. A derived item
appears the moment the gate goes red and vanishes the moment it goes green, so
the only way to clear it is to fix the check:

- `work:done` and `work:retype` refuse a `GATE-*` id and say what to run instead.
- `work:add` refuses the `GATE-` prefix and the `broken-gate` type, so a
  hand-written entry cannot shadow the derived one.
- There is no register row to flip and no journal event to record.

The escape hatch is a waiver, not a reclassification:

```sh
npm run checks:waive -- --gate=audit-policy --days=14 \
  --reason="upstream advisory has no fixed release yet"
npm run checks:waive -- --list
npm run checks:waive -- --revoke=audit-policy
```

A waived gate stops preempting the queue but stays visibly red in
`release:status` and `work:audit`, and the waiver expires (30 days maximum). An
expired waiver counts as none: the item returns to the top of the queue and the
soak guard refuses again. See the green-gate rule in
[RELEASE-PLAN.md](../RELEASE-PLAN.md) §3 for why the rule is shaped this way.

### A record from another commit is not evidence

Derivation only works if the record is about the tree in front of you. It was
not: `checks.json` was written by `npm run checks:status` and by nothing else,
so gates that ran only in CI could go red for a week while the queue kept
reporting whatever the last local run had said. Six gates were failing on the
published results page and `work:unblocked` reported a clean tree; by the time
the publish step below was written it was twenty-nine.

Three things close that:

- **Any gate whose result was measured at another commit derives
  `GATE-UNVERIFIED`.** One item, not one per gate, ranked behind every gate
  that is known red — a specific failure outranks "we do not know". It clears
  by measuring this commit. The rule is the _commit_, not the tree digest the
  soak guard uses: the digest changes on every keystroke, which is right for a
  guard and useless for a queue you would learn to ignore.
- **`npm run checks:status:import` reads back what CI already measured**, from
  the published `results/raw/summary.json` or a local `--from=<path>`. It is
  asymmetric on purpose: a CI **failure** imports as red, since a gate that
  failed somewhere is a real failure until shown otherwise, while a CI **pass**
  imports only its commit — a run on another commit cannot show this tree is
  green, and `GATE-UNVERIFIED` keeps saying so until the gates run here.
  On the 16 GB Mac mini that local write is often refused; see
  [16 GB host gate-run constraints](macos-dev-host-constraints.md).
- **The Pages workflow runs that import itself** and commits the record to
  `main`, so the pull is a convenience rather than the only channel. See
  [The Pages workflow records its own results](#the-pages-workflow-records-its-own-results)
  below.

```sh
npm run checks:status:import           # what did CI measure? (report only)
npm run checks:status:import -- --write
npm run checks:status                  # run the gates here and record them
```

A local `checks:status` is serial and preflighted. Heavy gates, including the
broad unit suite, refuse above 2 GiB of used swap or when Gradle/JDT heaps are
resident on a <32 GB machine; unit and coverage runs use one local Vitest worker.
Light gates tolerate moderate stale swap while free RAM remains healthy. If swap
is the only blocker and is draining, the runner waits for at most 60 seconds and
records a bounded host snapshot if it still refuses. Prefer the import on a
contended 16 GB Mac. `--force-headroom` bypasses the probe that exists to stop a
watchdog reset.

### The Pages workflow records its own results

The import above is a pull, and a pull only helps whoever remembers to run it.
The `record-gate-results` job in `.github/workflows/pages.yml` runs the same
import over the run's own `site-results/summary.json` and commits the result to
`main`, so every red gate CI measured is at the head of `work:next` by the next
`git pull` — nobody has to notice the results page.

Three properties keep that write honest:

- **It is off the publish path.** The job waits on `deploy`, so nothing it does
  can supersede the commit being published or fail a publish that worked. It
  runs whatever `build` and `deploy` concluded, because a build that died after
  the reports is exactly when the queue most needs to hear what the gates said.
- **It refuses a stale write.** If `main` has moved past the commit the run
  measured, the job leaves the record to the run for that commit rather than
  losing a race with it.
- **It cannot loop.** A push made with `GITHUB_TOKEN` does not start another
  workflow run, so the record commit does not trigger a fresh publish.

What it writes is still a claim about the commit CI measured, not about your
working tree: the imported passes carry no tree digest, and `GATE-UNVERIFIED`
goes on saying the record describes a different commit until the gates run here.
That was the objection this file used to raise against a write-back, and it is
answered by the asymmetry rather than by refusing to write.

### Adding work

```sh
npm run work:add -- --id=BUG-LINK-RETRY --type=bug \
  --title="Link retry backoff ignores the jitter cap" \
  --verify="npx vitest run packages/reticulum-ts/test/link.test.ts" \
  --requires=RQ-LINK,res:rnode-pair
```

`--type` is required and must be one of the hand-assignable classes above
(everything except `broken-gate`, which is derived) — this is the
field the prioritisation runs on. `--verify` is required because `work:done`
refuses to close an item with no way to check it. The task is added with
`tasklines add`, at the end of the **Backlog** section of TASKS.md unless
`--section` names another heading.

`--requires` takes item IDs and `res:` resource tokens in any mix; they are
written on the task as `after:` and `needs:`. A token must be a declared
`#resource` task; a typo is refused rather than leaving the item silently
parked forever.

### Reclassifying work

```sh
npm run work:retype -- --id=QL-TYPED-… --type=bug \
  --reason="unhandled rejections in protocol code, not a style issue"
```

Class decides ordering, so a retype silently changes what `work:next` proposes.
`--reason` is required and is journaled with the change; `npm run work:log`
prints it. Prefer this to editing `work/metadata.json` by hand, which leaves
`work:diff` reporting a reclassification nobody explained.

### Closing work

```sh
npm run work:done -- --id=BUG-LINK-RETRY --evidence=packages/reticulum-ts/test/link.test.ts
```

`work:done` refuses unless it can actually establish the work is finished:

- `--evidence` is required, and every path is checked to exist.
- The recorded `verify` command is **run**, streamed to the terminal and to
  `release/evidence-logs/`. A non-zero exit leaves the item open.
- An item with unfinished prerequisites cannot be closed at all.

On success the task is ticked in place with `tasklines done`, which adds
`done:` with today's date and an `Evidence:` note; the metadata gains
`completed` and `evidence`, and the journal gains a `close` event. The command
then reports which items the close just unblocked. Finished tasks stay in
TASKS.md as the record until `npx tasklines archive --all --before <date>` moves
them to `TASKS-done.md`, which is a register file too. The first archive creates
that file without a `tp-doc` header; add one (`lifecycle: live`, `register: work`)
in the same commit.

Hardware items are verified by a physical runbook, not a command, so their
`verify` reads `runbook:STATUS-HARDWARE.md#...`. Closing one requires
`--allow-unverified --reason="<what you actually ran>"`, and the reason is
recorded permanently — `npm run work:log --unverified` lists every such close.

### Closing work that takes days

A 72-hour soak cannot run inside `work:done` — it is started by
`npm run release:start-soaks` and watched separately. Point `work:done` at the
log it produced instead:

```sh
npm run work:done -- --id=RQ-TRANSPORT \
  --evidence=release/evidence/soaks-plan-duration.json \
  --from-log=release/evidence-logs/2026-09-01-rq-transport.log
```

The log must exist and be non-empty; its SHA-256 goes into the journal, so the
record names a specific artifact rather than a claim. This still counts as
verified — `verifiedFrom: "log"` rather than `"run"` — and is categorically
different from `--allow-unverified`, which records that nothing was checked.

### Importing quality debt

The ESLint-family ratchets already hold thousands of baselined violations that
can only shrink. `work:import` turns them into tracked `quality` items, one per
rule:

```sh
npm run work:import -- --top=5          # propose
npm run work:import -- --top=5 --write  # create
```

Grouping is by rule rather than by file on purpose: the lint ratchet holds 6,309
entries across 227 files but only seven distinct rules, so per-rule items stay
countable while per-file items would not. Each gets a verification that means
something — the ratchet's own check command, plus
`scripts/work/ratchet-clear.mjs`, which fails while any baselined entry for that
rule remains. Fixing the code is not enough; the baseline has to be re-recorded
too, which is exactly the condition worth gating on.

### Acquiring a resource

Resources are `#resource` tasks at the end of TASKS.md, one per prerequisite,
each assigned to @curt. When a device or account arrives, tick its task:

```sh
npx tasklines done res-rnode-pair --note "Two RNodes on the bench"
```

Every task that `needs:` it becomes actionable at once; `npm run work:unblocked`
shows the new list. To declare a new prerequisite, add a task such as
`- [ ] A LoRa gateway ^res-lora-gateway gives:lora-gateway who:curt #resource #external`.

## Reviewing what changed

Two independent views, deliberately not sharing a code path:

```sh
npm run work:log -- --since=2026-08-01     # from the journal
npm run work:diff -- --since=HEAD~20       # from committed content
```

`work:log` reads `work/history.jsonl` and knows things the files cannot show —
whether a verification actually ran, how long it took, and the reason attached to
any unverified close. Filter with `--id`, `--type`, `--action`, `--unverified`,
`--limit`.

`work:diff` reconstructs the registry from `git show` at a revision and diffs it
against the working tree, reporting items added, closed, reopened, retyped, and
prerequisite changes, plus resources that flipped. It never reads the journal.

The reason for keeping both: until 2026-12-20 closing an item moved its row
between files, and archiving still does, which git records as a delete plus an
unrelated add, so `git blame` and `git log -L` lose the item's own history. The journal follows the item; the diff follows the
commits.

## Auditing what the tracking produced

Both views above answer "what changed". Neither asks whether the result is any
good: whether a closed item's evidence still holds, whether an item that has been
open for months is still wanted, whether the debt the ratchets hold is shrinking.

```sh
npm run work:audit            # propose fixes and improvements
npm run work:audit -- --record # write the report and reset the clock
```

It writes no register row and creates no item — every finding is a proposal with
the judgement attached. `work:next` and `work:done` print a nudge once the audit
is 14 days or 5 closes old, which is what makes it periodic without a scheduler.
Families, checks, thresholds, and the report format are in
[work audit](work-audit.md).

## What `work:check` enforces

Run by `npm run test:doc-audit`, which is part of `npm run check:ci-base`.

| Check                | Fails when                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------- |
| metadata shape       | Unknown field, bad class, malformed ID or date, missing required field.                      |
| resources shape      | A `#resource` task gives a malformed token.                                                  |
| canonical form       | `work/metadata.json` is not sorted/keyed canonically. `--write` fixes it.                    |
| work list            | `tasklines check --strict` reports an error or warning in TASKS.md.                          |
| dependency source    | A TASKS.md task also has `requires` in metadata, a second copy that could drift.             |
| register coverage    | A register row has no metadata entry, or an entry has no row.                                |
| prerequisites        | A dependency resolves to nothing, a cycle exists, or a done item depends on unfinished work. |
| verify commands      | A `verify` names an npm script that does not exist, or a runbook file that does not.         |
| evidence paths       | Cited evidence does not exist in the repo.                                                   |
| journal shape        | A malformed line, unknown action, or a timestamp that goes backwards.                        |
| journal append-only  | The committed journal is not a byte prefix of the working copy.                              |
| journal vs registers | A row is `done` with no closing event, or an event contradicts the register.                 |

The last two are the ones that matter for trust. `AGENTS.md` says not to change
status registers merely to make a test pass; the journal reconciliation is what
makes that rule enforceable rather than advisory. Editing `open` to `done` by
hand fails CI, because there is no closing event — and re-writing the journal to
add one fails the append-only check.

### The epoch

Work that was already complete when the journal started cannot have a closing
event, so the journal's first `epoch` event names those items explicitly:

```json
{ "action": "epoch", "commit": "703e76ee…", "grandfathered": ["S0", "S1", "…"] }
```

The exemption is a list of IDs anchored to a commit, not a date. `work:check`
verifies each grandfathered item already read `done` in the registers **at that
commit**, that the commit is an ancestor of `HEAD`, that there is exactly one
epoch, and that it precedes any close. A date-based exemption would have been
widenable after the fact by backdating an item's `completed` field; this is not.

## Bootstrapping and repair

`npm run work:check -- --write` rewrites `work/metadata.json` in canonical form.
It does not fix anything else; every other failure is a real disagreement between
the files that needs a decision.
