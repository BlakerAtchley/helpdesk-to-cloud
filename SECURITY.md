# Security policy

HelpDesk to Cloud runs in the browser. It has no database server of its own. Progress is stored in the browser's local storage (or the viewer's own Claude account when opened as a Claude artifact).

## How sign-in and admin access work

| Where it runs | Sign-in | Admin | Strength |
| --- | --- | --- | --- |
| Azure Static Web Apps (recommended host) | GitHub or Microsoft through `/.auth/login/*`; the provider handles bot protection and MFA | The `admin` role, assigned by invitation in the Azure portal | Server-side: identities and roles come from Azure |
| Anywhere else (a file, GitHub Pages) | A local profile with a password, hashed on the device (PBKDF2-SHA-256, random salt, 210,000 iterations); 5 wrong tries lock it, doubling up to an hour. Names: letters, numbers and spaces only | The owner account: only a salted PBKDF2 hash (600,000 iterations) of its name and password is in the code | Keeps people on a shared computer apart; **not** protection against someone with full access to the device or browser |

The profile-creation form has a human check: a word sum, a hidden field that bots fill in, and a minimum time on the page. On the hosted site, GitHub and Microsoft sign-in do the real bot and abuse protection.

## Hardening in place

- **Security headers** on Azure (`staticwebapp.config.json`): Content-Security-Policy allowing only this site, the Python runtime CDN and Google Fonts; `frame-ancestors 'none'` and `X-Frame-Options: DENY` (no clickjacking); `nosniff`, HSTS, a strict referrer policy, and a Permissions-Policy that blocks camera, microphone, location and payment.
- **The sign-in page** carries its own strict CSP (scripts only from this site, no inline script).
- **Output escaping**: user and ticket text is escaped before it's shown.
- **Imported backups** are size-limited, stripped of prototype-pollution keys and shape-checked before use.
- **Secrets**: no keys or passwords in the repository; GitHub secret scanning and push protection are recommended on the repo. API keys are no longer accepted; AI pairs with the learner's Claude account, and any previously saved key is deleted on load.

## Recommended repository settings

- Branch protection on `main`: require a pull request, block force pushes and deletion.
- Secret scanning and push protection, Dependabot alerts.
- Two-factor authentication on every account with write access.

## What matters most

- **Script injection (XSS)**: any way to run code through ticket text, notes, names or imported progress files.
- **Account pairing**: AI features use the learner's own Claude account when the simulator is opened inside Claude. No API keys are accepted or stored.
- **Unsafe content**: anything in the lessons that would teach harmful behavior outside a lab.

## Supported versions

Only the latest version on the `main` branch is supported.

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Report privately through GitHub's
**Security → Report a vulnerability** on this repository. Include steps to reproduce and the browser you used.

You can expect an acknowledgement within 7 days. Fixes are credited in the changelog unless you'd rather stay anonymous.
