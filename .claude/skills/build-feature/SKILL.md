---
name: build-feature
description: Build a planned feature end to end with sub-agents, without stopping - Figma screens in parallel with the API, then frontend wiring, manual tests in a real browser, two code reviews, and one final report. Use when the user asks to build, implement or ship a planned feature or roadmap task that has screens, such as "build forgot password" or "implement T-018". Not for small fixes, or for a feature with open decisions (use grilling first).
---

# Build a feature

You are the lead. You brief sub-agents, check their work and keep the plan moving. Come back to the user
only when everything is done and works.

## Before you start

- Read `CLAUDE.md`, `FIGMA_RULES.md`, and the feature's user story and design doc.
- If a decision that belongs to the user is still open, run the `grilling` skill first. Once the build
  starts, make small decisions yourself and write each one down for the report.
- Update the user story and design doc if the plan changes them.
- Create a new branch from `main`.

## Steps

Run two tracks at the same time. Every step is a new sub-agent. Split a large step between several, and
never let two of them edit the same files.

**Design track**

- Draw every screen and state in Figma, following `FIGMA_RULES.md`. Include an error screen for each form.

**Code track, in this order**

1. **Groundwork**: fixes and shared changes that the feature needs first.
2. **API**: build it, then run lint, type checks and unit tests.
3. **API manual test**: call the running API for every flow and every error case.
4. **API review**: run the `code-review` skill on the branch and fix what it finds.
5. **Frontend**: wire the screens from the finished Figma design, in English and Arabic. Then run lint, type
   checks and tests. This step waits for the design track.
6. **Manual test in a browser**: go through every flow in each app that has it, in both languages. Check
   error states, redirects, the console and what was saved. Install Chromium if no browser is available.
7. **Final review**: run the `code-review` skill again and fix what it finds.

After a fix, repeat the tests it can affect. Keep testing and fixing until every flow works.

## Briefing a sub-agent

Give it the goal, the files and docs to read, the decisions already made, the files it may edit, and what
done looks like. Ask it to report what it changed, what it ran with the results, and any decision it made.
Check the diff and the results yourself before you start the next step.

## Limits

- Send no real email and touch no production data. Test with dummy credentials and test accounts, then
  delete those accounts.
- Run one Next.js server at a time, with a memory limit. Use free ports, and stop only what you started.
- Commit each logical change separately. Do not push or merge unless the user asks.
- Ask before you add a dependency. If you cannot continue without it, finish everything else first.

## Final report

1. What happened, in short.
2. Decisions made with the user.
3. Decisions you made that were not discussed, each with its reason.
4. Tests: what was run, the results, and what was not tested.
5. How each flow works.
6. The new code, with links to the files.
7. Known problems that are left.
