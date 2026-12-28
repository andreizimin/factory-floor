---
parent: high-level-design
prefix: HOST
---

# Hosting

## Context and Design Philosophy

The page is static files on AWS, set up with SST like the fleet's other web apps. What sets it apart is one file that does not come from the build: the run data, which the factory puts there from Andrei's machine. Hosting keeps the two apart and gives the factory the least access that will do.

## Addresses

| Stage | Address |
|---|---|
| `production` | https://andrei-factory.andreizimin.com |
| `dev` | https://andrei-factory-dev.andreizimin.com |

Any other stage gets an address of AWS's choosing. Neither address is offered to search engines: people get to the floor through a link from Andrei.

A shared link shows a title, a sentence and a still picture of the floor.

## The run data

Run data has a bucket of its own, and only the production stage has one. A deploy removes everything from the site's bucket that the build did not make, so a file from elsewhere would not survive there.

The factory writes one object, `runs.json`. It is served as `/data/runs.json` at the production address, and copies of it are kept no longer than its own caching rule says. Until the factory has sent it, that address answers with status 404, not with the page. The bucket itself cannot be read from outside.

The dev page reads the same file from the production address, and so does a developer's machine. The production address therefore lets any origin read the file. It is public already.

## The factory's access

The production stage has an AWS role that may put `runs.json` into the data bucket. It may do nothing else: it cannot read or delete it, and cannot touch another file or service. The role can be taken on only by Andrei's own AWS user, from his machine, so no new long-lived key exists.

A deploy prints the bucket's name and the role's identifier, which go into the factory's `floor.json` and into an AWS profile on Andrei's machine.

## Caching

Files whose names carry a fingerprint of their content are kept for a year. Everything else is checked on each visit, so a new version of the page is seen at once. A page left open keeps running the version it was opened with until it is loaded again.

## The live-site check

After each deploy the check opens the address in `LIVE_URL` in a browser and passes when:

- the page of the version just deployed loads without an error,
- the picture is drawn, or the list stands in for it,
- on production, the run data is either there, in a form the page accepts, or answered with 404,
- the made-up day can be chosen on dev, and does not exist on production.

It never fails because of what the factory is doing at that moment.

## Decisions & Alternatives

| Decision | Chosen | Alternatives Considered | Rationale |
|---|---|---|---|
| Where the run data is | A bucket of its own | In the site's bucket, with the removal of old files turned off | Old files would then pile up, and one forgotten setting would delete the run data at the next deploy. |
| What dev shows | The production run data | A second file sent by the factory; made-up data only | A second sending could fail on its own and doubles what the factory must know. Made-up data alone would hide problems with the real file. |
| The factory's access | A role that Andrei's user takes on | A user of its own with a key | A key has to be stored, renewed and could leak. |
| Where the run data is checked | After a production deploy only | After a dev deploy too | Dev reads the file from the production address, so its check would depend on production: it could not pass before production exists, and a fault there would block every change. The cost: a change to what the page accepts that wrongly refuses the real file is noticed only after it is live. |
| Search engines | Kept out on both addresses | Production can be found | Ticket titles are public for those who are shown the floor. Being found by strangers brings Andrei nothing. |

## Relies on

- The factory writes `runs.json` with a caching rule of at most two seconds, using a profile that `floor.json` names (`andreizimin/software-factory-andrei`, `floor` § Sending, § Access to AWS, FLOOR-021, FLOOR-024, FLOOR-040). Unpinned: checked by sending once after the first production deploy.
- The commands, the workflow and the two environments are the contract's (`andreizimin/software-factory-andrei`, `contract` § Commands, § CI and environments, CON-041, CON-042, CON-043). Checked by the factory's conformance check.
- What the page accepts as run data, and that the made-up day is left out of production (`feed` § What it accepts, § The made-up day). Pinned in `e2e/live.spec.ts`.

## References

- HLD § The page asks for the file; § The dev page can show every situation.
