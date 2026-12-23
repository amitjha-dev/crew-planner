# Two-crew day planner

Picks which proposed duties two crews should fly, and replans when flight times change.

Requires Node.js 18 or later. No dependencies, so there is nothing to install.

## Run

    node src/cli.js "Example input.json"

## Test

    npm test

## Layout

| File | Purpose |
| --- | --- |
| `src/timetable.js` | Builds the base timetable and applies updates cumulatively |
| `src/rules.js` | Duty legality: stations, 15-minute connection, 90-minute span |
| `src/planner.js` | Chooses duties and plans every snapshot |
| `src/validator.js` | Separately callable check of a plan (feasibility and reporting only) |
| `src/cli.js` | Command-line runner |

## Validator

    const { validatePlan } = require('./src/validator');
    validatePlan(input, plan); // { valid: boolean, errors: string[] }

`plan.snapshot` is `base` or an update name. The planner runs this on every plan
and throws if one is rejected.

## Assumptions

- Input is well formed, as the assignment states, so it is not re-validated.
- "Waiting" is the sum of gaps between consecutive legs inside the selected duties.
- The crews are interchangeable. Duties need not be disjoint in time, only in legs,
  because each crew takes at most one.
