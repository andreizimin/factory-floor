# Factory Floor

A public web page that shows the software factory's runs as crates moving through a 3D factory, as they happen. It only shows; it controls nothing.

## LID
- Mode: Full
- Version: 1.5.0

## Linked-Intent Development (MANDATORY)

**Consult the `linked-intent-dev` skill for ALL code changes.** All changes flow through the arrow of intent in one direction:

```
HLD → LLDs → EARS → Tests → Code
```

- **All changes**: consult the `linked-intent-dev` skill if your harness provides it; otherwise read `docs/lid/workflow.md` before making changes, and if it is missing and `## LID` records no decline, offer the user once to add it from https://raw.githubusercontent.com/jszmajda/lid/v1.5.0/plugins/linked-intent-dev/skills/update-lid/references/workflow-doc.md (on decline, add `- Workflow doc: declined` to `## LID`). The workflow in one line: HLD check → LLD → EARS specs → edge audit → failing tests first → code.
- **Bug fixes**: walk the arrow like any other change — find where behavior diverged from intent and cascade from there. No short-circuit.

Ambiguous spec readings go back to the user. **Docs carry current intent, written to be read cold** — write each doc as if authored fresh today, from current intent alone: no narration of how it changed, no meaning that needs the conversation that produced it, no rebuttals to questions only a past discussion raised. Rationale, considered alternatives, and constraints a fresh author would independently write stay; record rejected alternatives and why in the LLD's Decisions & Alternatives table, not as asides in body prose.

**Memory vs. intent.** Before saving durable project knowledge to agent or tool memory, test whether it is project *intent* — would a fresh agent, in any tool, next session, need it to build this system correctly? If yes, record it in the arrow (HLD / LLD / EARS / decision doc), which travels and cascades — not in private, per-tool memory, where intent escapes the arrow. Knowledge about the user or how they like to work stays in memory.

### Navigation

| What you need | Where to look |
|---|---|
| High-level design | `docs/high-level-design.md` |
| Design tree (sub-HLDs, LLDs, their specs) | `docs/intent/` — one folder per node |
| EARS specs | beside each design doc as `{node}-specs.md` in the node's folder under `docs/intent/` |
| Decision docs | `docs/decisions/` (project-level) and `docs/intent/<segment>/decisions/` |
| Change orders | `docs/change-orders/` — one file per change, from `TEMPLATE.md` |

### Terminology

- **HLD**: High-Level Design — single project-level doc at `docs/high-level-design.md`.
- **LLD**: Low-Level Design — detailed component design doc in `docs/intent/`. The design layer is a recursive tree: the root is the HLD, leaf LLDs own EARS, and a component deep enough to outgrow one doc becomes a sub-HLD (HLD-shaped, owns no EARS) with children beneath it. "HLD" and "LLD" are roles by position; depth-2 (one HLD over flat leaf LLDs) is the default.
- **EARS**: Easy Approach to Requirements Syntax — structured one-line requirements beside each design doc as `{node}-specs.md` in the node's folder under `docs/intent/`. IDs are path-concatenated — the root-to-leaf path of the owning segment plus a number — so a prefix grep gathers a subtree. Markers: `[x]` implemented, `[ ]` active gap, `[D]` deferred.
- **Arrow**: the unidirectional chain from vision to code (HLD → LLDs → EARS → Tests → Code). Strictly a DAG of intent.
- **Arrow segment**: the territory owned by one leaf LLD — the LLD itself, its spec file, and the tests and code whose `@spec` annotations name its EARS IDs. The boundary is the leaf prefix. Cascade runs free within a segment and into every segment that relies on what changed; a change that would decide something new for another segment pauses for the user.
- **Cascade**: propagating a change downstream through the arrow so adjacent levels stay coherent.

### Code annotations

Annotate code and tests with `@spec` comments citing EARS IDs:

```
// @spec AUTH-UI-001, AUTH-UI-002
```

Place the annotation at the *entry point of the behavior's implementation graph* — the topmost function or module owning the specified behavior, not every helper. When a behavior spans multiple subsystems (UI + API + database, for example), annotate at the entry point in each subsystem. Tests follow the same rule: annotate the test that directly exercises the spec, not every inner assertion.

## Change Orders (MANDATORY)

**Every change, whether feature, bug or minor fix, starts with a change order, before any design doc, spec, test or code is touched.** Changes are carried by the software factory, which owns the branch, the pushes, the pull request, the two approvals and the merge. Work inside this repository follows these rules:

1. The change order is a copy of `docs/change-orders/TEMPLATE.md` at `docs/change-orders/CO-NNN-short-slug.md`, numbered with the next unused number, with a row in `docs/change-orders/README.md`. Fill in every level of the Predicted Impact, and write "None" where a level is unaffected. Name every spec by ID, every design node by its folder name and every file by its path: scripts read them.
2. Nothing else is touched until the requester has approved the change order's commit.
3. Then walk the LID arrow as declared, tests before code, without stopping between phases. Commit the work; do not push.
4. The Predicted Impact, Cross-Segment Effects and Must-Stop Areas are never edited after approval. If the work needs a spec, a design doc or a file the change order does not declare, stop and say so: the change order is amended and approved again.
5. Fill in the Outcome before the work is handed back: predicted vs actual per level, surprises, commits, measurements.
6. Never push, merge, deploy or approve from here.

## Fast browser tests

Every change waits for the browser tests on GitHub, and again when it goes live. The limit for how long they may take is `LIMIT_SECONDS` in `.github/workflows/ci.yml`; a change that goes over it is reported. These rules keep them short:

1. Run at least two tests at a time on GitHub. Set `workers` in `playwright.config.ts` for this, because Playwright by itself takes only one on a small machine.
2. Run the tests of one file side by side too (`fullyParallel`), and let no test rely on another.
3. Draw the picture only in tests about the picture itself, and in all of those on at least one device. Turn the drawing off in every other test.
4. Ask for reduced motion in tests that look only at where something ends up, and do not wait for the movement.
5. Drop no check, and raise no time limit, to be faster.

## LID Tooling

- **Coherence check**: `scripts/check-specs.mjs` (`npm run check:specs`): every `@spec` citation and every spec ID named in a doc other than a change order exists, and every implemented spec is cited by a test.
