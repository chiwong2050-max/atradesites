# atradesites (starter for E:\Trae2\atradesites)

This folder is the starting point for the **atradesites.com** Trae project and
the GitHub repo **https://github.com/chiwong2050-max/atradesites** (branch `main`).

atradesites.com is a WordPress site on OVH2. Its tradie mini-website builder is
the same **APD Sites** WordPress must-use plugin that aussieplatform.app uses
(repo `chiwong2050-max/aussieplatform-sites`), with an atradesites brand
drop-in. The code below was copied from the live atradesites.com on
15 Dec 2026. It holds only code: no WordPress core, no uploads, no database,
no passwords or keys.

## Layout

Files map to `wp-content/mu-plugins/` on the server like this:

    zz-apd-sites.php          -> mu-plugins/zz-apd-sites.php        loader (switches + includes)
    apd-sites-config.php      -> mu-plugins/apd-sites-config.php    atradesites brand settings (this site only)
    atradesites-us-dir.php    -> mu-plugins/atradesites-us-dir.php  atradesites /us/ directory pages (noindex)
    apd-sites/                -> mu-plugins/apd-sites/
      src/                      pure PHP: renderer, validator, i18n, designs, trial, pricing ...
      wp/                       routes, tables, uploads, admin, assets
      templates/                <id>/template.html, style.css, meta.json  (images left out, see below)
      i18n/                     translations
      bin/                      import helpers
      tests/                    run.php + fixtures
    reference/                  READ-ONLY. Do not edit, do not deploy.
      zz-apd-core.php             copy of the site's own core mu-plugin (the tests load it)
      zz-apd-rich.php             copy of the site's rich-page mu-plugin
      tradie-quotetool/           old Anything.com quote tool export, for porting the logic only

**Template images** (`apd-sites/templates/*/images/*.webp`, about 150 MB) are
not in this starter and are ignored by `.gitignore`. They stay on the server.
The bot's deploy copies only code files and never deletes server files, so the
images are safe.

## The add-on: tradie quote + job request tool

Port the **logic and screens** of `reference/tradie-quotetool/` into this
plugin as a new module. Do not copy the Next.js code over.

- Read first: `reference/tradie-quotetool/history/chat.md`,
  `apps/web/docs/PLUGIN-PORT.md`, `ROUTES.md`, `EMBED.md`, `TESTING.md`,
  `FINAL-CHECK.md`, and `apps/web/src/lib/pricing.ts`, `job-templates.ts`.
- The old export does not build (46 errors, missing helper files, Postgres +
  better-auth). Treat it as a reference only.
- aussieplatform.app already has a ported quote tool module
  (`apd-sites/src/quotetool-*.php`, `apd-sites/wp/quotetool*.php`,
  `apd-sites/assets/quotetool/`, switch `APD_QUOTETOOL_ON`). You can look at it
  in the public repo https://github.com/chiwong2050-max/aussieplatform-sites
  as a worked example, then adapt it to atradesites (US wording and dollars
  first, country settings so UK, Canada, NZ and Ireland can follow).
- Put the new module behind a switch that is **OFF by default**, for example:

      if (!defined('ATS_QUOTETOOL_ON')) {
          define('ATS_QUOTETOOL_ON', false);
      }

  While it is off the module must register nothing (no hooks, routes, tables
  or screens). The bot turns it on later, after checking.
- No payments, no better-auth, no Google Maps (use OpenStreetMap). Use
  WordPress users for sign-in. Estimates only, with a plain "estimate only"
  disclaimer. Quote pages are noindex.
- Keep the site's look, menu and rules. Keep it light and fast.

## Tests

    cd apd-sites
    php tests/run.php

On 15 Dec 2026 the live copy gave **211 passed, 4 failed**. The 4 failures are
old test expectations (trade family "aromatherapy", gallery count, plan text
wording, ended-trial state) and are the same in the current
aussieplatform-sites repo. Do not make them worse; add tests for the new
quote tool module.

## Rules

- Never put a password, key, token or database address in code or commits.
- Do not deploy and do not change DNS or Cloudflare. Push to `main`; the bot
  deploys after Tezza says it is pushed.
- End every task by committing and pushing to `main`.
