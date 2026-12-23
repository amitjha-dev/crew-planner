'use strict';

// Runs the example described in DECISIONS.md (question b).
// Create test/my-example.json: an input file with ONE update, plus
// "expected": { "before": [duty IDs], "after": [duty IDs] }.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { planDay } = require('../src/planner');

const file = path.join(__dirname, 'my-example.json');

test('changed-time example from DECISIONS.md', { skip: !fs.existsSync(file) && 'add test/my-example.json' }, () => {
  const input = JSON.parse(fs.readFileSync(file, 'utf8'));
  const [before, after] = planDay(input).plans;
  assert.deepEqual([...before.selected].sort(), [...input.expected.before].sort());
  assert.deepEqual([...after.selected].sort(), [...input.expected.after].sort());
});
