# Filament Guide

What each 3D printing filament does, how to print it, what it is good for, and which printer settings to tweak. In English and Hungarian, with notes for Bambu Lab printers.

**Live site:** https://uborka13.github.io/filament-guide/ ([magyarul](https://uborka13.github.io/filament-guide/?lang=hu))

## Run locally

Open `index.html` in a browser. There is no build step and there are no dependencies.

## Files

| File | Content |
|---|---|
| `index.html` | Layout, styles, UI labels and page logic |
| `filaments.js` | Filament data and references (English) |
| `settings.js` | Printer setting explanations (English) |
| `hu.js` | Hungarian translation of both data files |
| `check.mjs` | Data validation |

## Edit the content

Change the English data first, then the matching entry in `hu.js`. Then run the check (needs Node.js):

```sh
node check.mjs          # validate the data and the translation
node check.mjs --links  # also check every reference link
```

GitHub Pages publishes each change on `main`.
