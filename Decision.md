# Decision Notes

What I was trying to achieve: In this project I tried to resolve a small crew planning problem, where a set of duties and a timetable are given, and choose a combination of duties without breaking the rules. I wanted the planner to make the same decision for the same input.


## The approach

The solution is divided into the following three responsibilities:

- `rules.js` contains the limits and the checks for an individual duty.
- `timetable.js` builds the timetable and applies updates to create snapshots.
- `planner.js` finds the best combination of legal duties for each snapshot and validates the result.

Keeping these files separate for better understanding of the code as well as easier maintenance in future.

## Decision Points:

#a. How does the code go about deciding between competing duties?

The planner first looks at the list of proposed duties and sees which of those are actually possible under the timetable. It doesn't go through the entire list. A duty has to be possible in terms of the operating rules (number of legs, connection points, minimum connection time, maximum duty time etc).

Once the valid duties have been established the planner then looks at various combinations of those duties, having regard to the two crew limit.

I want to prioritise the number of distinct flight legs. If two options cover the same number of legs then the planner will prefer the one with the fewest crews. If there's still a tie it will go with the one which has the least total waiting time.

For example if one option covers 5 flight legs with 2 crews and the other covers 4 flight legs with just 1 crew then the planner will go with the first option as the objective is to cover as many legs as possible.

I've been very careful not to go for a simple greedy approach of taking the next best duty. A duty that looks like a good choice in isolation can turn out to be the wrong choice and can actually end up blocking you from achieving a better overall combination. You can only really get to the best possible outcome given the constraints by looking at the full combinations.


#b. My example: one flight time changes the best plan

Consider the case of two duties both being valid in the original timetable.

Duty A links Flight 1 and Flight 2, Duty B links Flight 2 and Flight 3. Both of those duties initially tick all the boxes in terms of connection and timing.

Now imagine that the departure time of Flight 2 is changed as a result of a timetable update.

That one change can affect both duties. Duty A may well no longer be a duty with the requisite 15 minute connection time, while Duty B may still be a valid duty.

The planner should not be proceeding with the combination that was selected for the original timetable. It needs to go right back and recheck the duties against the new flight times and select the appropriate combination in the light of the new circumstances.

That's why I'm running the planning process independently for each timetable snapshot. Each snapshot has its own set of valid duties and its own best plan.

I think that's absolutely vital in a real world scheduling scenario. A small change to one flight can have a huge impact on crew availability and the overall coverage. You don't just assume that the solution from yesterday or the previous snapshot is still valid, you have to react to that change.


#c. A design choice and the alternative I set aside

One of the key decisions we made was to go with an exhaustive search rather than a greedy selection approach or some more sophisticated optimisation algorithm.

A greedy approach would simply pick the best duty available at each stage. That's easier to implement and can be faster, but it may well end up with a sub-optimal solution as the early choice could effectively rule out some of the better options that are available later on.

I also considered whether a more sophisticated optimisation technique might be in order. The current assignment though limits the planner to a maximum of two crews so the number of combinations isn't actually huge.

For that reason I went with exhaustive search for this implementation. It allows me to compare the full combinations and apply the selection criteria in a consistent way without introducing any extra complexity.

There's a trade-off there in that exhaustive search can get quite expensive if the number of duties you're looking at or the number of crews available increases significantly. If this were going to be a much larger production scheduling system I'd probably look at a different approach and consider things like Integer Linear Programming or constraint programming.

For the current requirements I'd actually go with the simpler one. It's easier to understand, easier to test and most importantly gives the same results for the same input.


## What I tested:
I would focus tests on the boundaries and on changes between snapshots:
1. A one leg duty is only accepted if the span is 90 minutes or less.
2. The input guarantees 1 to 3 legs per duty so this is a defensive check and low priority.
3. A connection at the wrong location is rejected.
4. A connection shorter than 15 minutes is rejected, a connection of precisely 15 minutes is accepted.
5. A duty of 90 minutes is accepted, any duty over 90 minutes is rejected.
6. A combination comprising the same leg in two duties is rejected.
7. Test each tie-break in isolation so that a failure will show you which rule is at fault.
8. A timetable update can turn a previously lawful duty into an illegal duty.
9. Multiple updates are accumulated in the order supplied.
10. The original input legs are left untouched following the creation of snapshots.
11. Include the empty timetable (it must be complete).
12. A failed validation prevents the planner from returning the invalid plan.

## Possible future improvements-
If the number of crewed or proposals increases in the future I’d also look at a more scalable search method.
A straightforward approach is the right for the current scenario. It’s readable, it's easy to explain and easy to test.

## Final note
The key decision was clarity and predictable behaviour. The planner goes through the rules for each timetable state, checks the allowable combinations and validates each result prior to returning it. The result is a fairly compact solution which can of course be expanded if necessary.