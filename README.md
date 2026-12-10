# Kivi Media website

Single-page redesign of kivimedia.co (header → hero → approach/services → identity → testimonials → CTA → footer), served and built with [Vite](https://vite.dev).

## Run it

```sh
npm install
npm run dev       # local dev server with live reload
npm run build     # production build into dist/
npm run preview   # serve dist/ to check the build
```

`dist/` is plain static files: upload it to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages). Paths are relative, so it also works from a subfolder.

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | Page markup, in section order |
| `src/styles/NN-*.css` | Styles per section, bundled by Vite in this order |
| `public/js/NN-*.js` | Section scripts, loaded as classic `<script>` tags at their original spots in the page |
| `public/assets/` | Images and favicons, served as-is at `assets/…` |

The scripts stay classic (not ES modules) on purpose: they run in a fixed order while the page parses, share globals, and load GSAP 3.12.5, ScrollTrigger and Three.js r128 from cdnjs at runtime. Vite prints a "can't be bundled without type=module" notice for each one at build time; that's expected.

The page needs internet access for Google Fonts and the CDN libraries.
