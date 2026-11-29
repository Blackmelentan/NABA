---
name: naba-i18n-content
description: >-
  Use when adding or editing user-facing copy, navigation links, or translations
  on the NABA website across English, French, Spanish, Arabic (RTL), and Portuguese.
---

# NABA Multi-Language & Content Workflow

The NABA website supports 5 languages (`en`, `fr`, `es`, `ar` with RTL layout, `pt`) driven by `data-i18n` attributes and translation dictionaries.

## Key Files (in both `/` and `site/`)

- `js/i18n.js` — core translation engine, supported languages, RTL toggle, shared UI strings
- `js/i18n-dict.js` — extended dictionary entries
- `js/i18n-pages.js` — page-specific translations
- `js/layout.js` — shared navigation and footer links with `data-i18n` keys

## Steps

1. **Preserve or add `data-i18n` keys** on new HTML elements in both root and `site/` pages.
2. **Add corresponding entries** for all 5 languages (`en`, `fr`, `es`, `ar`, `pt`) in the appropriate `i18n*.js` file so switching languages leaves no untranslated fallback gaps.
3. **Avoid emoji brand icons** in public content; use the site's SVG icon helpers.
4. **Verify in browser** across at least `en` and `ar` (checking RTL alignment and header/nav wrapping) using `chrome-devtools`.
