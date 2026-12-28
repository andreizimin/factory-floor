# Hosting Specs

Prefix `HOST`. Design: [hosting-design.md](hosting-design.md).

## Addresses

- [x] **HOST-001**: The `production` stage shall be served at `https://andrei-factory.andreizimin.com`, the `dev` stage at `https://andrei-factory-dev.andreizimin.com`, and any other stage at an address AWS chooses.
- [x] **HOST-002**: Every stage shall tell search engines not to index the page.
- [x] **HOST-003**: The page shall carry a title, a description and a still picture of the floor for links that are shared.

## The run data

- [x] **HOST-010**: The `production` stage shall have a bucket for the run data that is separate from the bucket of the site's files, and no other stage shall have one.
- [ ] **HOST-011**: The production address shall serve the data bucket's object `runs.json` at `/data/runs.json`.
- [ ] **HOST-012**: The content network shall keep a copy of `/data/runs.json` no longer than the object's own caching rule allows.
- [ ] **HOST-013**: While the data bucket holds no `runs.json`, a request for `/data/runs.json` shall be answered with status 404.
- [ ] **HOST-014**: The data bucket shall not be readable from outside other than through the production address.
- [ ] **HOST-015**: The production address shall let pages of any origin read `/data/runs.json`.
- [x] **HOST-016**: The page of every stage shall take the run data from the production address.
- [ ] **HOST-017**: A deploy shall neither change nor remove `runs.json` in the data bucket.

## The factory's access

- [x] **HOST-020**: The `production` stage shall have an AWS role whose only permission is to put the object `runs.json` into the data bucket.
- [x] **HOST-021**: Only Andrei's own AWS user shall be able to take on the role of HOST-020.
- [ ] **HOST-022**: When the `production` stage has been deployed, the deploy shall print the data bucket's name and the role's identifier.

## Caching

- [x] **HOST-030**: Files of the site whose names carry a fingerprint of their content shall be served with a caching rule of one year, and every other file of the site with one that makes the browser check it on each visit.

## The live-site check

- [x] **HOST-040**: `test:live` shall fail if the page at the address in `LIVE_URL` does not load, reports an error, or is not the version that was just deployed.
- [x] **HOST-041**: `test:live` shall fail if neither the picture nor the list with the message of BOARD-034 appears.
- [ ] **HOST-042**: On the `production` stage, `test:live` shall fail if `/data/runs.json` at the production address answers with anything other than a file the feed accepts (FEED-010, FEED-011) or status 404.
- [x] **HOST-043**: `test:live` shall fail if the made-up day cannot be chosen on the `dev` stage, or can be chosen on the `production` stage.
- [x] **HOST-044**: The result of `test:live` shall not depend on which runs the run data holds.
