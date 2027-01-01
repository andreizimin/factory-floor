# CO-010: Test sites can load the live runs

| | |
|---|---|
| Type | Bug |
| Status | Done |
| Requested | 2026-12-31 |
| Approved | 2026-12-31 |
| Completed | 2026-12-31 |
| Ticket | ZZF-237 |

## Request

> On every site except the live one, the factory floor page says "Asking the factory" and after about 15 seconds "Cannot reach the factory." Replay stays disabled and the guided walk is not offered. Only the made-up "Busy day" can be looked at, so a ticket's preview never shows real runs. The live site itself loads its runs.
>
> **Wanted**
>
> * A test site shows the live runs as the live site does (HOST-015, HOST-016).
> * The check of a deployed site catches this. Today it skips the run data on a ticket's site, and on the live site it asks without the header that makes the difference.

## Intent

A page on a test site reads the runs from the live address, and a browser allows that only if the answer says that any site may read it. The answer should say so to every browser. Today it says so only to a request without any header beyond the plainest ones, and a browser always sends more, so no test site can show real runs. This violates HOST-015.

**Cause.** `sst.config.ts` uses AWS's ready-made response headers policy SimpleCORS. AWS describes it as being for simple cross-origin requests. Asked on 2026-12-31 with an `Origin` of another site, the live address gave `access-control-allow-origin: *` in every try without a further header, with `Referer` or with `Range`, and in none with `Cache-Control: max-age=0`, `Cache-Control: no-cache` or a made-up header `X-a`. From a page on the dev site, Chromium and WebKit were refused in all of 12 tries each, whatever caching the page asked for.

## Predicted Impact

### HLD

None.

### LLDs

| Component | Section | Change |
|---|---|---|
| `hosting` | The run data | That every answer of an address lets any origin read it whatever headers the browser adds to the request, by a rule of our own, and why every stage has the rule |
| `hosting` | The live-site check | That it asks as a browser does: on production for the run data, elsewhere for the page; and why the bucket's header counts as a failure there |
| `hosting` | Decisions & Alternatives | A row: how another site is allowed to read the run data |

### Specs

| ID | Action | Text (new or revised) |
|---|---|---|
| `HOST-015` | Revise | The production address shall let pages of any origin read `/data/runs.json` with a `GET` request to which they add no header of their own, whatever headers the browser adds. |
| `HOST-045` | Add | On the `production` stage, `test:live` shall fail if `/data/runs.json` at the production address, asked for with the `Origin` of another site and `Cache-Control: max-age=0`, answers without `access-control-allow-origin: *`, whether its status is 200 or 404. |
| `HOST-046` | Add | On every stage other than `production`, `test:live` shall fail if the page at the address in `LIVE_URL`, asked for with the `Origin` of another site and `Cache-Control: max-age=0`, answers without `access-control-allow-origin: *`, or with `access-control-allow-methods`, which shows that the site's bucket gave the permission and not the address's own rule. |

`HOST-015` is marked `[x]` with this change, because `HOST-045` and the test of the configuration hold it. The new ones are marked `[x]`.

### Tests

| File | Action | Specs covered |
|---|---|---|
| `deploy/hosting.test.ts` | Change | `HOST-015`: on every stage the address uses the rule, and the rule allows any origin and any header and replaces what the bucket says |
| `e2e/live.spec.ts` | Change | `HOST-015`, `HOST-045`, `HOST-046` |

### Code

| File | Action | What changes |
|---|---|---|
| `sst.config.ts` | Change | A response headers policy of our own in place of SimpleCORS |
| `deploy/hosting.ts` | Change | What that policy says |

### Other

- `docs/change-orders/README.md`: this change order's row in the index.

## Cross-Segment Effects

None. `feed` asks for the file as before, and what it does with an answer does not change.

## Decisions Needed

None.

## Must-Stop Areas

- deploy-settings

## Risks and Edge Cases

- **Nothing more becomes readable.** The page and the run data are public, and the present rule is meant to let any site read them already. No sign-in or cookie is involved, and the rule does not allow any to be sent along.
- **The effect on `/data/runs.json` shows only after the release,** because only production has run data, and a ticket's site asks the live address. So the same rule is on every stage, and `HOST-046` tries it on the ticket's own site before the release. The site's bucket sends a header of its own there, which today hides whether our rule works; the check tells the two apart.
- **A site that adds a header of its own to its request** is still refused, because the browser then asks for permission first, and the address answers that question with 403, as today. The floor's page adds none.
- **If the rule does not do on the ticket's site what is described here,** the change stops there and comes back with another plan. Nothing has reached production by then.
- **The same kind of rule works elsewhere.** Another address in the same AWS account has one that allows any origin and any header. It gave the permission with `Cache-Control: max-age=0`, with `no-cache` and with a made-up header, also on error answers.
- **No check opens a test site and waits for the real runs.** It would depend on production, which the hosting design rules out, so a fault there would block every change. The new checks look at the permission alone.
- **After the release,** production's own check tries the real address. If it fails, the release fails and is taken back as usual. The live page reads the file from its own address and needs no permission, so it works either way.
- **Test sites that are open during the release** work as soon as the live address has the new rule. They need no new deploy.
- **The 404 before the first file** keeps its permission, so that a test site can tell "no file yet" from "no answer".
- **Cost and limits.** AWS makes no charge for such a rule and allows 20 in an account. Each stage has one, which goes with the stage, and no more than five stages are there at a time.

## Verification

- `npm test`: the configuration uses the rule on `production`, `dev` and a ticket's stage.
- On the ticket's own site, by `test:live` in CI: `HOST-046`. The same request today gets `access-control-allow-methods` from the bucket, so the check fails without the change.
- After the production deploy, by `test:live` in CI: `HOST-045`. The same request today gets no permission, so the check fails without the change.
- After the release, by hand: the ticket's or the dev site shows "Live" with the real runs, and offers Replay.

---

## Outcome

Filled in before the work is handed over.

### Predicted vs Actual

| Level | Predicted | Actual | Notes |
|---|---|---|---|
| HLD | none | none | |
| LLDs | 3 sections | 3 sections | |
| Specs | +2 ~1 | +2 ~1 | |
| Tests | 2 files | 2 files | |
| Code | 2 files | 2 files | |

### Surprises

None in the build. Both new live checks fail against the sites as they were before this change.

### Commits

One commit on this branch after the change order's.

### Measurements

| | |
|---|---|
| Tests before → after | unit 325 → 328, live-site 3 → 4 |
| Lines changed | +15 −4 (code), +46 −7 (tests), +9 −1 (design and specs) |
| Agent time | not measured |
| Released | the ticket's own site on push; production on merge |
