'use strict';

const { LIMITS, checkDuty } = require('./rules');
const { snapshots } = require('./timetable');

/**
 * Checks feasibility and reporting of a proposed plan. It does not check optimality.
 * Returns { valid, errors }.
 */
function validatePlan(input, plan) {
  if (!plan || !Array.isArray(plan.selected) || !Array.isArray(plan.uncovered)) {
    return { valid: false, errors: ['plan needs "selected" and "uncovered" arrays'] };
  }
  const snapshot = snapshots(input).find((s) => s.name === plan.snapshot);
  if (!snapshot) {
    return { valid: false, errors: [`unknown snapshot "${plan.snapshot}"`] };
  }

  const errors = [];
  if (plan.selected.length > LIMITS.maxCrews) errors.push('crew limit exceeded');

  const covered = new Set();
  const seenDuties = new Set();
  for (const dutyId of plan.selected) {
    if (!Object.hasOwn(input.proposals, dutyId)) {
      errors.push(`unknown duty "${dutyId}"`);
      continue;
    }
    if (seenDuties.has(dutyId)) errors.push(`duty ${dutyId} selected twice`);
    seenDuties.add(dutyId);

    const legIds = input.proposals[dutyId];
    const check = checkDuty(legIds, snapshot.timetable);
    if (!check.legal) errors.push(`duty ${dutyId} is illegal: ${check.reason}`);
    for (const legId of legIds) {
      if (covered.has(legId)) errors.push(`leg ${legId} covered more than once`);
      covered.add(legId);
    }
  }

  const expected = [...snapshot.timetable.keys()].filter((id) => !covered.has(id));
  const reported = new Set(plan.uncovered);
  if (
    reported.size !== plan.uncovered.length ||
    reported.size !== expected.length ||
    !expected.every((id) => reported.has(id))
  ) {
    errors.push(`uncovered should be [${expected.join(', ')}]`);
  }

  const status = expected.length === 0 ? 'COMPLETE' : 'PARTIAL';
  if (plan.status !== status) errors.push(`status should be ${status}`);

  return { valid: errors.length === 0, errors };
}

module.exports = { validatePlan };
