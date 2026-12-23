'use strict';

const fs = require('node:fs');
const { planDay } = require('./planner');

const file = process.argv[2];
if (!file) {
  console.error('Usage: node src/cli.js <input.json>');
  process.exit(1);
}
try {
  const input = JSON.parse(fs.readFileSync(file, 'utf8'));
  console.log(JSON.stringify(planDay(input), null, 2));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
