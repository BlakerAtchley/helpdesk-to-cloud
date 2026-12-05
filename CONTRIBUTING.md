# Contributing to HelpDesk to Cloud

Thanks for helping people break into tech. Contributions of every size are welcome: a typo fix, a new ticket, a new lesson, or a bug report.

By contributing, you agree that your code is licensed under the PolyForm Noncommercial License 1.0.0 and your learning content under CC BY-NC-SA 4.0, the same as the rest of the project. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Getting started

Open `contribute.html` in a browser first: it maps every file, walks through common changes, and has a ticket builder. Code rules are in `AGENTS.md`.


1. Fork the repo and clone your fork.
2. Open `index.html` in a browser. There's no build step.
3. Make your change on a new branch, for example `ticket/vpn-not-connecting`.
4. Test it in the browser, including at phone width.
5. Open a pull request using the template.

## Adding a Help Desk ticket

Tickets live in `js/data/tickets.js`. Copy an existing template and change it. Each template has:

- `id`, `cat` (Access, Network, Hardware, Software or Security) and `type` (`incident` or `request`)
- `impact` and `urgency` (High, Medium or Low): priority is worked out from these
- `escalate`: a team name if Tier 1 should escalate it, otherwise leave it out
- `verify: true` if account changes need an identity check first
- `setup(world)`: changes the world (breaks something) and returns the ticket text
- `check(world)`: returns a score from 0 to 1 and feedback notes
- `hints`, `solution`, `kb` (related knowledge base articles), `obj` (exam objectives) and `kw` (keywords good notes would mention)

Then add the caller's facts to `FACTS` in `js/sim/caller.js` and a standard operating procedure to `HTC.data.sops` in `js/data/policies.js`.

Keep scenarios realistic, and never include real people, companies, passwords or internal hostnames.

## Adding a lesson

Courses live in `js/data/course-linux.js`, `course-python.js` and `course-ccna.js`. Each lesson has a **Learn** part and a **Practice** part; every few lessons, add a **project** that combines them. Assume the learner knows nothing.

- **Linux and CCNA lessons**: `learn` (HTML) and a list of `steps`. Each step has a `check(sim, last)` that looks at the simulator's state or the last command (`last.cmd`, `last.out`). Check the result, not the exact typing.
- **Python lessons**: `learn`, a `task`, `starter` code, and `tests` (Python asserts run after the learner's code; `__out__` holds what they printed and `__src__` their code).
- **Projects**: `kind: "project"` and a `brief` describing a realistic work scenario instead of `learn`.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full format.

## Exam objectives

Map content to certification objectives where you can, and keep wording general. Don't copy vendor exam questions or copyrighted study material.

## Style

- Plain HTML, CSS and JavaScript: no frameworks in the main edition.
- Escape anything that isn't trusted text with `HTC.esc()` before putting it into HTML.
- Write interface text in plain language and sentence case.
- Run `node --check` on JavaScript files you change.

## Reporting bugs and ideas

Use the issue templates. For security problems, see [SECURITY.md](SECURITY.md).

## Keeping learners' progress safe through updates

Saved progress is keyed by IDs, so every release must keep it loading:

- **Never rename or remove** a course item ID (`lx-05`), badge ID or ticket template ID. Add new ones instead. If one must change, map the old ID to the new one in `normalize()` in `js/state.js`.
- `normalize()` only adds defaults for new fields. It never drops or resets existing ones.
- **Bump `HTC.VERSION`** in `js/state.js` with every release. The first run of a new version backs up the previous progress, which learners can restore from Settings.
- Publish each version to the **same** app link, so browser storage and the account database carry over.

