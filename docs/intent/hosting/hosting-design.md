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
| A ticket's own, such as `zzf-110` | One that AWS chooses |
| `dev` | https://andrei-factory-dev.andreizimin.com |

A ticket is tried on a temporary stage named after it. The contract's workflow creates the stage from the ticket's branch and removes it when the branch is deleted. `dev` is for branches that belong to no ticket. No address is offered to search engines: people get to the floor through a link from Andrei.

Several tickets and the live page can be open side by side, and an address AWS chose says nothing about the ticket. So every stage other than production puts its name in capitals before the page's title, as in "ZZF-110 Factory floor", and the board shows it as a marker. A build without a stage, as on a developer's machine, is called "LOCAL".

A deploy returns the address of its stage as `url`, where the workflow reads it. A stage other than production is removed whole. Production is set to `retain`, with which SST would keep its buckets, the run data's included, and nothing else.

A shared link shows a title, a sentence and a still picture of the floor.

## The run data

Run data has a bucket of its own, and only the production stage has one. A deploy removes everything from the site's bucket that the build did not make, so a file from elsewhere would not survive there.

The factory writes one object, `runs.json`. It is served as `/data/runs.json` at the production address, and copies of it are kept no longer than its own caching rule says. Until the factory has sent it, that address answers with status 404, not with the page. The bucket itself cannot be read from outside.

The page of every other stage reads the same file from the production address, and so does a developer's machine. The production address therefore lets any origin read the file. It is public already.

A browser adds headers of its own to such a request, for example about caching. The address gives the permission whatever they are, by a response headers rule of our own that replaces what a bucket says and lets no sign-in be sent along. The rule also covers an answer with status 404, so that a page can tell "no file yet" from "no answer". Every stage has it, though only production's address is asked for run data: that way a change to the rule is tried on a ticket's own site before it reaches production.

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
- another site may read what the address gives, asked as a browser asks, with a header about caching: on production the run data, on every other stage the page,
- the demo can be switched on and off again and is marked while it is on,
- on every stage other than production, the marker shows the stage's name; on production there is none.

On a stage other than production the page comes from the site's bucket, which gives a permission of its own and names the allowed methods with it. The address's own rule names none in such an answer. So the check fails if the methods are named: the bucket would then hide that the rule does not work.

It never fails because of what the factory is doing at that moment.

## Decisions & Alternatives

| Decision | Chosen | Alternatives Considered | Rationale |
|---|---|---|---|
| Where the run data is | A bucket of its own | In the site's bucket, with the removal of old files turned off | Old files would then pile up, and one forgotten setting would delete the run data at the next deploy. |
| What stages other than production show | The production run data, and the demo like every stage | A second file sent by the factory; the demo only | A second sending could fail on its own and doubles what the factory must know. The demo alone would hide problems with the real file. |
| The factory's access | A role that Andrei's user takes on | A user of its own with a key | A key has to be stored, renewed and could leak. |
| Where the run data is checked | After a production deploy only | After every deploy | The other stages read the file from the production address, so their check would depend on production: it could not pass before production exists, and a fault there would block every change. The cost: a change to what the page accepts that wrongly refuses the real file is noticed only after it is live. |
| How another site is allowed to read the run data | A response headers rule of our own, on every stage | AWS's ready-made rule SimpleCORS; a rule on the data bucket | SimpleCORS gives the permission only to a request with none but the plainest headers, and a browser always sends more. A rule on the bucket exists only in production, so no ticket's site could try it. |
| Search engines | Kept out on every address | Production can be found | Ticket titles are public for those who are shown the floor. Being found by strangers brings Andrei nothing. |

## Relies on

- The factory writes `runs.json` with a caching rule of at most two seconds, using a profile that `floor.json` names (`andreizimin/software-factory-andrei`, `floor` § Sending, § Access to AWS, FLOOR-021, FLOOR-024, FLOOR-040). Unpinned: checked by sending once after the first production deploy.
- The commands, the workflow and the two environments are the contract's (`andreizimin/software-factory-andrei`, `contract` § Commands, § CI and environments, CON-041, CON-042, CON-043). Checked by the factory's conformance check.
- The workflow deploys a ticket's branch to a stage named after the ticket, removes that stage and no other when the branch is deleted, and fails when the title lacks the stage's name (`andreizimin/software-factory-andrei`, `contract` § CI and environments, CON-042, CON-046, CON-048). The workflow is the contract's own, compared by the factory's conformance check.
- What the page accepts as run data, and that the demo is there on every stage and marked (`feed` § What it accepts, § The made-up day; `board` § The page). Pinned in `e2e/live.spec.ts`.

## References

- HLD § The page asks for the file; § A demo shows every situation.
