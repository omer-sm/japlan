# Japlan

Hebrew winter Japan itinerary, pre-rendered with Qwik and served as static assets at `/japlan/`. Node 22 and npm are sufficient.

```sh
npm ci
npm run check
npm run build
npm run preview
```

`src/data/plan.json`, `tiktoks.json`, `weather.json`, and `tips.json` hold content. Photos and illustrations are under `public/images/`. `photo-sources.json` records the original existing Unsplash image URLs used for the local WebP copies. Two URLs returned 404 when checked, and those cards show their category icon instead of a broken image. `public/images/aero-fuji.svg`, `winter.svg`, and the torii icon are first-party artwork for this version.

The build emits `dist/japlan/index.html`, resumable Qwik chunks, the install manifest and service worker, and `dist/japlan/offline.html`. The offline HTML stands on its own when saved. Live weather, map background, videos, and external links need a connection. The first successful visit keeps the app's local files in the browser; if browser storage is removed, download the standalone file or open the live site again while connected. Existing theme and checklist local storage keys are unchanged.

GitHub Pages already serves `main` from the repository root. To prepare the physical Pages files from the same successful build, run `npm run stage:pages`, review the diff, and commit the generated files along with the source change. Do not edit the generated root HTML directly. `.nojekyll` keeps the GitHub Pages build from transforming the output. No repository settings or external Drive copy are needed.

Third-party notices are in `public/licenses/`. Interface icons are by Fonticons, Inc., from Font Awesome Free.
