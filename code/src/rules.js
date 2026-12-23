'use strict';

const LIMITS = Object.freeze({ maxCrews: 2, maxLegs: 3, minConnection: 15, maxSpan: 90 });

/**
 * Checks one duty against one timetable.
 * Returns { legal: true, waiting } or { legal: false, reason }.
 */
function checkDuty(legIds, timetable) {
  if (legIds.length < 1 || legIds.length > LIMITS.maxLegs) {
    return { legal: false, reason: `must have 1 to ${LIMITS.maxLegs} legs` };
  }
  const legs = legIds.map((id) => timetable.get(id));
  let waiting = 0;
  for (let i = 1; i < legs.length; i++) {
    const prev = legs[i - 1];
    const next = legs[i];
    if (prev.destination !== next.origin) {
      return { legal: false, reason: `${prev.id} ends at ${prev.destination} but ${next.id} starts at ${next.origin}` };
    }
    const gap = next.depart - prev.arrive;
    if (gap < LIMITS.minConnection) {
      return { legal: false, reason: `connection ${prev.id} to ${next.id} is ${gap} min` };
    }
    waiting += gap;
  }
  const span = legs[legs.length - 1].arrive - legs[0].depart;
  if (span > LIMITS.maxSpan) {
    return { legal: false, reason: `span is ${span} min` };
  }
  return { legal: true, waiting };
}

module.exports = { LIMITS, checkDuty };
