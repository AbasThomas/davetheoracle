# DaveTheOracle

One night, from ten in the evening to six in the morning. Vite, TypeScript, Three.js, GSAP.

## Run it

```
npm install
npm run dev
```

`npm run build` writes the finished site to `dist/`. Upload that folder to any static host (Netlify, Vercel, Cloudflare Pages). It has to be served over http; opening `index.html` by double-click will not work.

Before launch, set `siteUrl` in `src/content/site.ts` so share cards work.

## Change things

| To do this | Edit |
| --- | --- |
| Add a song | Add a line to `src/content/catalogue.ts`. It gets a window, ironwork, a curtain colour, its own page and a place in the gate's answers. The last song in the list is treated as the new single everywhere. The paragraph about PRAYER in the morning chapter is in `index.html`. |
| Add a video | `videos` in `src/content/site.ts` |
| Add photographs | Put them in `public/photos`, list them in `src/content/photos.ts`. The section is hidden until you do. |
| Change what a floor says | `yearNotes` and `songNotes` in `src/content/site.ts` |
| Links, press, chapter times | `src/content/site.ts` |
| Everything else you can read | `index.html` |

For a new song's `shape` (loudness, 48 digits from 0 to 9), copy a similar song's if you can't measure it.

## Where things are

- `src/world` the 3D scene: `louvre` (the glass), `block` (the building), `city`, `sky`, `paint` (light), `ironwork` (patterns), `world` (camera and power cut)
- `src/chapters` one file per part of the night
- `src/audio` `player` for Apple's previews, `foley` for every other sound, all synthesised
- `src/ui` menu, song room, now playing, louvre wipe

Song pages have addresses you can share: `/#/song/prayer`.

Research, sources and the thinking behind the design are in `docs/direction.md`.

Fonts: Danfo (Afrotype) and Familjen Grotesk, both SIL Open Font License, licences in `src/fonts`.
