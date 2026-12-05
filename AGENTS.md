# Code rules for HelpDesk to Cloud

These rules are for anyone changing the code, people and AI coding agents alike. They follow
[ponytail](https://github.com/DietrichGebert/ponytail) (MIT): write the least code that does the job,
and never cut corners that hurt learners.

New here? Open `contribute.html` in a browser for a map of every file and a ticket builder.

## Before you write code

Take the first answer that fully works:

1. **Does it need to exist?** Do what was asked, nothing extra. No "for later" options or settings.
2. **Is it already here?** Reuse the helper or pattern the codebase already has (`HTC.esc`, `HTC.pick`, `HTC.award`, the ticket `rows()` helper...).
3. **Does the browser already do it?** Use the platform: `<details>` for drop-downs, `<input type="search">`, CSS variables for themes.
4. **Can it be data instead of code?** A new ticket, lesson or badge is a data entry, not new engine code.
5. **Can a reader understand it at a glance?** Short and clear beats short and clever.
6. Otherwise, write the minimum code that works.

## While you write

- Keep the existing structure: one global `HTC`, plain scripts, no build step, no dependencies.
- Deleting code beats adding code. Remove what your change makes unused.
- Comments explain *why*, in one line. The code says *what*.
- Fix a bug once, at its source, after checking every caller.
- If you knowingly take a shortcut, mark it: `// shortcut: <the limit>, <when to upgrade>`.

## Never cut

- Escaping user-visible text (`HTC.esc`) and checks at trust boundaries (sign-in, imported backups).
- Anything that could lose a learner's progress. Never rename or remove a course item, badge or ticket ID; bump `HTC.VERSION` each release (see CONTRIBUTING.md).
- Accessibility: labels, keyboard use, focus, contrast.
- What the request actually asked for.

## Check your change

- Open `index.html` (and `commandpath/index.html` if you changed shared code) and use the feature the way a learner would.
- New tickets and lessons: solve them with the expected answer, and again a different correct way.
- New logic that branches or parses: add one small self-check.
