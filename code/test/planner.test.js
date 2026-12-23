'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { planDay } = require('../src/planner');
const { validatePlan } = require('../src/validator');

const leg = (id, origin, destination, depart, arrive) => ({ id, origin, destination, depart, arrive });
const day = (legs, proposals, updates = []) => ({ legs, proposals, updates });
const chosen = (plan) => [...plan.selected].sort();
const example = () =>
  JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'Example input.json'), 'utf8'));

test('worked example: an update makes P1 invalid and the plan changes', () => {
  const input = example();
  const [base, delayed] = planDay(input).plans;
  assert.deepEqual(chosen(base), ['P1', 'P4']);
  assert.equal(base.status, 'COMPLETE');
  assert.equal(delayed.status, 'PARTIAL');
  assert.equal(delayed.uncovered.length, 1);
  // P2+P4 and P3+P4 tie, so either is accepted.
  assert.ok(['P2,P4', 'P3,P4'].includes(chosen(delayed).join()));
  // The old plan must not pass against the new timetable.
  assert.equal(validatePlan(input, { ...base, snapshot: 'delay-L3' }).valid, false);
});

test('connection boundary: 15 minutes is legal, 14 is not', () => {
  const run = (depart) =>
    planDay(day([leg('a', 'A', 'B', 0, 20), leg('b', 'B', 'C', depart, 60)], { D: ['a', 'b'] })).plans[0];
  assert.deepEqual(run(35).selected, ['D']);
  assert.deepEqual(run(34).selected, []);
});

test('span boundary: 90 minutes is legal, 91 is not, even for one leg', () => {
  const run = (arrive) => planDay(day([leg('a', 'A', 'B', 0, arrive)], { D: ['a'] })).plans[0];
  assert.deepEqual(run(90).selected, ['D']);
  assert.deepEqual(run(91).selected, []);
});

test('stations must match', () => {
  const input = day([leg('a', 'A', 'B', 0, 10), leg('b', 'C', 'D', 30, 40)], { D: ['a', 'b'] });
  assert.deepEqual(planDay(input).plans[0].selected, []);
});

test('choosing the longest duty first would lose coverage', () => {
  const input = day(
    [leg('a', 'A', 'B', 0, 10), leg('b', 'B', 'C', 25, 35), leg('c', 'C', 'D', 50, 60), leg('d', 'D', 'E', 75, 85)],
    { LONG: ['b', 'c', 'd'], FIRST: ['a', 'b'], SECOND: ['c', 'd'] },
  );
  const [plan] = planDay(input).plans;
  assert.deepEqual(chosen(plan), ['FIRST', 'SECOND']);
  assert.equal(plan.status, 'COMPLETE');
});

test('equal coverage: fewer crews wins', () => {
  const input = day(
    [leg('a', 'A', 'B', 0, 10), leg('b', 'B', 'C', 25, 35)],
    { A: ['a'], B: ['b'], AB: ['a', 'b'] },
  );
  assert.deepEqual(planDay(input).plans[0].selected, ['AB']);
});

test('equal coverage and crews: less waiting wins', () => {
  const input = day(
    [leg('a', 'A', 'B', 0, 10), leg('slow', 'B', 'C', 40, 50), leg('fast', 'B', 'C', 25, 35)],
    { SLOW: ['a', 'slow'], FAST: ['a', 'fast'] },
  );
  assert.deepEqual(planDay(input).plans[0].selected, ['FAST']);
});

test('updates accumulate and do not mutate the input', () => {
  const input = day(
    [leg('a', 'A', 'B', 0, 20), leg('b', 'B', 'C', 35, 55)],
    { D: ['a', 'b'] },
    [
      { name: 'late-a', leg: 'a', depart: 5, arrive: 25 },
      { name: 'late-b', leg: 'b', depart: 40, arrive: 60 },
    ],
  );
  const copy = structuredClone(input);
  assert.deepEqual(planDay(input).plans.map((p) => p.selected), [['D'], [], ['D']]);
  assert.deepEqual(input, copy);
});

test('empty inputs', () => {
  assert.deepEqual(planDay(day([], {})).plans, [
    { snapshot: 'base', selected: [], uncovered: [], status: 'COMPLETE' },
  ]);
  assert.equal(planDay(day([leg('a', 'A', 'B', 0, 10)], {})).plans[0].status, 'PARTIAL');
});

test('validator rejects each kind of bad plan', () => {
  const input = example();
  const good = { snapshot: 'base', selected: ['P1', 'P4'], uncovered: [], status: 'COMPLETE' };
  assert.equal(validatePlan(input, good).valid, true);
  const bad = {
    snapshot: { snapshot: 'nope' },
    unknownDuty: { selected: ['P9'] },
    inheritedKey: { selected: ['toString'] },
    crewLimit: { selected: ['P2', 'P4', 'P3'] },
    overlap: { selected: ['P2', 'P3'], uncovered: ['L4', 'L5'], status: 'PARTIAL' },
    illegalDuty: { snapshot: 'delay-L3' },
    uncovered: { uncovered: ['L1'] },
    status: { status: 'PARTIAL' },
  };
  for (const [name, change] of Object.entries(bad)) {
    assert.equal(validatePlan(input, { ...good, ...change }).valid, false, name);
  }
});

test('validator accepts a legal plan that is not the best', () => {
  const plan = { snapshot: 'base', selected: [], uncovered: ['L1', 'L2', 'L3', 'L4', 'L5'], status: 'PARTIAL' };
  assert.equal(validatePlan(example(), plan).valid, true);
});
