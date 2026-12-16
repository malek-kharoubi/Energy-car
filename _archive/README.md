# Archive (not used by the site)

Older versions kept for reference. The site no longer needs any of them: it is fully static, and the admin is encrypted (see `../README.md`).

- `server-login/`: the server-side admin login used before the switch to the encrypted static admin.
  - `_middleware.js`: Cloudflare Pages Function.
  - `middleware.js`: Vercel middleware.
  - `admin.php`: PHP hosting.
  - `hash-password.mjs`: tool that produced their hashed passwords.

  These only worked with the old file layout (`site/admin.html`, `/admin` without the trailing slash) and would need adapting before reuse.
- `old-pages/`: the flat pages from before the switch to folders (`flotte.html` → `flotte/index.html`), plus the old `admin.html` and `admin.js`. The current admin source is in `../admin-src/`.
