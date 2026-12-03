---
applyTo: '**'
description: 'Plan, implement, and review changes to the OECD chart library.'
---

# Three-stage implementation workflow

Use these stages for implementation requests. One Copilot session can perform all three; separate agents and written plan files are not required.

## 1. Planner

- Inspect the relevant code, tests, and existing changes before choosing an approach.
- Identify affected public APIs, chart types, controls, languages, and sizing behavior when relevant.
- Choose the smallest change and targeted verification. Ask for clarification when a behavioral or scope decision is ambiguous.
- For substantial changes, briefly communicate the plan; for simple changes, plan internally.

## 2. Implementer

- Follow existing patterns and the other applicable repository instructions. Preserve unrelated work and existing behavior.
- Keep React and web component exports consistent when changing shared public behavior.
- Add focused tests for changed behavior and edge cases using the existing Jest and React Testing Library setup.
- Update directly affected documentation. Run the smallest relevant tests and checks; expand validation when warranted.

## 3. Reviewer

- Review the resulting diff against the request for regressions, missing edge cases, and unintended changes.
- Run `npm run lint` for code changes and review the results.
- Confirm tests and checks passed, or report exactly what could not be verified and why.
- Fix issues introduced by the change before reporting the outcome.

For questions, reviews, or planning-only requests, do not implement changes unless requested.
