// The page's own copy of the line, for when the factory has not described it in a way that can be used.
import type { Line, LineStep } from './format';

const step = (id: string, name: string, description: string, more: Partial<LineStep> = {}): LineStep => ({ id, name, description, approval: null, gate: false, backTo: null, beside: [], ...more });
/** In the factory's words of 2027-01-01. */
// @spec FEED-040
export const OWN_LINE: Line = {
  own: true,
  steps: [
    step('intake', 'Intake', 'A ticket is picked up from the queue and gets a first guess at its size.'),
    step('change-order', 'Change order', 'The change is written down before anything is built: what was asked for, what will be different, and what could go wrong. Reviewers read it, then the owner decides whether to build it.', { approval: { name: 'Intent approval', description: 'The owner agrees to what will be built. Nothing is built before that.' } }),
    step('build', 'Build', 'Claude Code makes the change: first the design documents, then the tests, then the code.'),
    step('gate', 'Gate', 'Scripts check that the change does what was approved and nothing else, and that all tests pass. If not, the change goes back to the build with a report. If it needs something that was never approved, it goes back to the change order. After too many failures the run stops for the owner.', { gate: true, backTo: 'build' }),
    step('deploy-dev', 'Trial version', 'The change is put on a web address of its own, apart from the live site, and that address is checked.'),
    step('preview', 'Preview', 'Reviewers try the change, then the owner does. If something is wrong, it goes back to the build or the change order. If another ticket is released in the meantime, the change takes that in and goes through the gate, the review and the owner\'s approval with it. Changes that wait for this do it one at a time, in the order in which their first review was done, unless the owner puts one first.', { approval: { name: 'Behavior approval', description: 'The owner has tried the change and agrees that it goes live. This holds for exactly the version that was tried.' }, backTo: 'build' }),
    step('deploy-prod', 'Release', 'The change is merged and the live site is updated.'),
    step('check-and-record', 'Check and record', 'The live version is checked and the run is closed. If the check fails, the harm is written down and a change that undoes the release is prepared for the owner to approve.'),
  ],
};
