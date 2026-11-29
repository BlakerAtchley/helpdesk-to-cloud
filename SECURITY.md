# Security policy

HelpDesk to Cloud runs entirely in the browser. It has no server and no accounts, and it stores progress only in the browser's local storage (or the viewer's own Claude account when opened as a Claude artifact).

## What matters most

- **Script injection (XSS)**: any way to run code through ticket text, notes, names or imported progress files.
- **API key exposure**: the optional AI coach key must stay in the browser and go only to `api.anthropic.com`.
- **Unsafe content**: anything in the lessons that would teach harmful behavior outside a lab.

## Supported versions

Only the latest version on the `main` branch is supported.

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Report privately through GitHub's
**Security → Report a vulnerability** on this repository. Include steps to reproduce and the browser you used.

You can expect an acknowledgement within 7 days. Fixes are credited in the changelog unless you'd rather stay anonymous.
