# Deployment

The site is static HTML, CSS, JavaScript, and assets; it has no build step.

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` deploys the repository root on pushes to `main`. The root is the GitHub Pages copy.

## Netlify

Import the repository and set the publish directory to `site`. This mirror is kept in sync with the root for shared pages, styles, and scripts.

## Vercel

Import the repository with the root directory `/`. The checked-in `vercel.json` routes requests to the `site/` mirror.

## Supabase configuration

`js/supabase-config.js` (and `site/js/supabase-config.js`) includes the browser-safe publishable key. These files are served to visitors; they must never contain a Supabase `service_role` key. Database policies and staff roles enforce access. Adding deployment environment variables does not alter this static configuration.
