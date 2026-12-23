'use strict';

const { LIMITS, checkDuty } = require('./rules');
const { snapshots } = require('./timetable');
const { validatePlan } = require('./validator');

/** All subsets of `items` with at most `size` members, including the empty one. */
function subsets(items, size, start = 0) {
  const result = [[]];
  if (size === 0) return result;
  for (let i = start; i < items.length; i++) {
    for (const rest of subsets(items, size - 1, i + 1)) {
      result.push([items[i], ...rest]);
    }
  }
  return result;
}

/** Negative if a is better than b: more legs, then fewer crews, then less waiting. */
function compare(a, b) {
  return b.covered.size - a.covered.size || a.crews - b.crews || a.waiting - b.waiting;
}

/** Score of a set of duties, or null if a leg would appear twice. */
function score(duties) {
  const covered = new Set();
  let waiting = 0;
  for (const duty of duties) {
    for (const legId of duty.legIds) {
      if (covered.has(legId)) return null;
      covered.add(legId);
    }
    waiting += duty.waiting;
  }
  return { duties, covered, crews: duties.length, waiting };
}

/** Exhaustive search over every combination of legal duties. */
function bestPlan(proposals, timetable) {
  const legal = [];
  for (const [id, legIds] of Object.entries(proposals)) {
    const check = checkDuty(legIds, timetable);
    if (check.legal) legal.push({ id, legIds, waiting: check.waiting });
  }
  let best = score([]);
  for (const duties of subsets(legal, LIMITS.maxCrews)) {
    const candidate = score(duties);
    if (candidate && compare(candidate, best) < 0) best = candidate;
  }
  return best;
}

/** Plans base and then each update, validating every result before returning it. */
function planDay(input) {
  const plans = snapshots(input).map(({ name, timetable }) => {
    const best = bestPlan(input.proposals, timetable);
    const uncovered = [...timetable.keys()].filter((id) => !best.covered.has(id));
    const plan = {
      snapshot: name,
      selected: best.duties.map((duty) => duty.id),
      uncovered,
      status: uncovered.length === 0 ? 'COMPLETE' : 'PARTIAL',
    };
    const { valid, errors } = validatePlan(input, plan);
    if (!valid) throw new Error(`invalid plan for ${name}: ${errors.join('; ')}`);
    return plan;
  });
  return { plans };
}

module.exports = { planDay };
