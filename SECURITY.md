# Security and privacy notes

## Design
- All video work runs in the user's browser. The app makes one same-origin request: `/assets/bg_96.png` (the reference sparkle).
- No cookies, localStorage, sessionStorage, IndexedDB, analytics, ads or third-party scripts/fonts (Manrope is bundled via Fontsource).
- Videos live only in memory and as Blob URLs, revoked on reset, change of video and unmount. A `beforeunload` warning is active during processing.
- File names are rendered as React text (no `dangerouslySetInnerHTML`, no `eval`).
- File validity is decided by MediaBunny's container parsing, not by extension.

## Headers
`vercel.json` sets a CSP (`default-src 'self'`; scripts/styles `'unsafe-inline'` because the Next.js static export inlines bootstrap scripts; `blob:` for media/connect/worker), `nosniff`, `no-referrer`, `X-Frame-Options: DENY`, and a restrictive Permissions-Policy. **The CSP has not been tested in a live browser session**; check the console after deploying.

## Dependencies
- Versions pinned in `package.json`, lockfile committed. No production dependency has an install script.
- `npm audit --omit=dev`: 0 vulnerabilities (at time of writing).
- `npm audit` (including dev): 1 low-severity advisory in `esbuild` (via `tsx`, dev only; affects esbuild's dev server on Windows, which this project does not run). Not resolved.

## Honest limits
Static hosts may log ordinary request metadata. No malware-free certification is claimed.
