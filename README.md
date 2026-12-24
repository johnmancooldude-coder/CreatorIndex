# CreatorIndex

A private, fictional creator-universe dashboard hosted on GitHub Pages, with Supabase Auth and per-save cloud storage.

## Project files
- `index.html` — page structure and script loading order.
- `config.js` — Supabase project URL and browser-safe publishable key. Keep this file when updating the project; never put a service-role/secret key here.
- `css/style.css` — application styling.
- `js/app.js` — dashboard state, navigation, creator/video tools, rendering, and simulation.
- `js/auth.js` — sign-in, sign-up, and password reset.
- `js/saves.js` — cloud save manager and persistence.

## Deployment
Keep the directory paths exactly as shown. Publish the repository root with GitHub Pages. Do not delete `config.js` when replacing application files.

## Database
The app expects the existing `ci_*` Supabase tables and row-level security policies. Do not rerun destructive schema setup against a populated project.
