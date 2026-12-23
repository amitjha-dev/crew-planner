'use strict';

const BASE = 'base';

/** Map of leg ID to a private copy of the leg, so the input is never mutated. */
function toTimetable(legs) {
  return new Map(legs.map((leg) => [leg.id, { ...leg }]));
}

/** Returns a new timetable with one update applied. */
function applyUpdate(timetable, update) {
  const next = new Map(timetable);
  next.set(update.leg, { ...next.get(update.leg), depart: update.depart, arrive: update.arrive });
  return next;
}

/** Every snapshot in order: base, then one per update. Changes accumulate. */
function snapshots(input) {
  let timetable = toTimetable(input.legs);
  const result = [{ name: BASE, timetable }];
  for (const update of input.updates) {
    timetable = applyUpdate(timetable, update);
    result.push({ name: update.name, timetable });
  }
  return result;
}

module.exports = { BASE, snapshots };
