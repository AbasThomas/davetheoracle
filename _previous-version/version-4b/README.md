# Dave The Oracle

The website for DaveTheOracle: music, 20s World Collective, shows, profile, films, press and booking.

## Run it

Needs Node 22 or newer.

    npm install
    npm run dev        # work on it, at http://localhost:4321
    npm run build      # make the finished site in dist/
    npm run preview    # look at the finished site

`dist/` is plain files. Any static host will serve it (Netlify, Vercel, Cloudflare Pages).

`npm install` reports a few audit warnings from an SVG tool inside Astro. It runs only while building, on your own files. Don't run `npm audit fix --force`: it installs an older Astro and breaks the build.

## Before it goes live

1. **Portrait.** Put Dave's photograph in `src/assets/portraits/`, with any file name. It takes over the opening and the About page, and a white backdrop is turned into a dark studio. Until then the opening is an empty stage. Where to find the right one: `docs/portrait-sources.md`.
2. **Address.** Change `SITE` in `astro.config.mjs`, and the sitemap line in `public/robots.txt`.
3. **Contacts.** All five enquiry paths go to one address, in `src/data/contacts.json`. Give each its own if the team has them.
4. **Approval.** Have Dave or his team approve the wording and the use of his name.

## Pictures

**The easy way:** run `npm run dev` and open http://localhost:4321/pictures. Drag Dave's portrait, the track covers, film stills and gallery photographs onto their places. Each one links to its official source, so you can see which picture belongs there. Drop many covers at once and they are matched by file name. This page works only on your computer and is never part of the finished site.

**Covers:** 12 of 26 show the official artwork already. The other 14 play through Apple's own player until you add the file. Every release, source and status is in `docs/artwork-library.md`.

**By hand:**

Drop a file in and build. No code to change. JPG, PNG, WebP or AVIF.

| File | Where it appears |
| --- | --- |
| `src/assets/portraits/` | Any picture here becomes the opening portrait. If there are several, name the main one `hero.jpg` |
| `src/assets/portraits/about.jpg` | A different portrait for the About page |
| `src/assets/scenes/` and `depth/` | The photographs behind the site, with their depth maps |
| `src/assets/covers/<release id>.jpg` | The cover, e.g. `block-19.jpg`. Your file always wins over Apple's |
| `src/assets/posters/<YouTube id>.jpg` | Replaces a film's title tile |
| `src/assets/photos/` | Gallery on the Media page |

Use only pictures you have permission for. `public/share.jpg` (1200 x 630) is the card shown when a link is shared.

## Words and dates

Everything lives in `src/data`. The build checks each file and stops with a message if something is missing.

| File | What it holds |
| --- | --- |
| `releases.json` | Releases. Each gets its own page. `"label": true` also lists it under 20s World Collective |
| `shows.json` | Shows. A future date appears as upcoming, a past one moves to past shows at the next build |
| `label.json` | Label artists, their other releases, and news |
| `videos.json`, `press.json`, `appearances.json`, `contacts.json` | Films, coverage, guest verses, enquiry paths |

A show:

    {
      "id": "lagos-2027",
      "name": "Name of the show",
      "date": "2027-05-01",
      "venue": "Venue",
      "city": "Lagos",
      "country": "Nigeria",
      "kind": "stage",
      "tickets": "https://..."
    }

A release: copy the first entry in `releases.json`. A track's `id` is the number after `?i=` in its Apple Music link, and is what makes the 30-second preview play. `shape` draws the player's progress bar. `shape`, `bpm`, `loud`, `air` and `low` can be left out. `art` is the official artwork address, used only when the cover holds no photograph of a person.

The biography is in `src/lib/bio.ts`, and the milestones are in `src/pages/about.astro`.

## How it works

- `src/scripts/camera.ts` draws the photographs. A section picks its shot with `data-shot="dusk"`. Lamps, focus point and effect for each shot are in `src/data/scenes.json`.
- `src/scripts/film.ts` holds the opening, title cards, turntable, corridor, screening room and page changes.
- `src/scripts/score.ts` is the score.

Previews stream from Apple. Each release page also carries Apple Music's own player, which shows the official artwork. On the home page the film in the screening room starts muted from YouTube when it scrolls into view. The enquiry form opens a finished email in the visitor's own mail app, so there is no server.

With reduced motion on, the camera holds still and the long scenes become normal sections. Slow machines get a softer picture instead of a stutter.

## Photo credits

All free to use under the Unsplash License: [Ladislav Bona](https://unsplash.com/photos/greyscale-photo-of-microphone-near-spotlight-io2UTMTJS-Y) (stage), [Zenith Wogwugwu](https://unsplash.com/photos/vehicles-on-roadway-during-daytime-DIYzsdvFxQw) (dusk), [Seun Idowu](https://unsplash.com/photos/time-lapse-photography-of-city-lights-during-night-time-0EhDwwtMDks) (night), [Sheyi Owolabi](https://unsplash.com/photos/yellow-vehicles-during-daytime-WSu7qcT3rVg) (danfo), [Peace Itimi](https://unsplash.com/photos/sea-near-the-city-during-daytime-gOdPARdRUtQ) (shore), [ActionVance](https://unsplash.com/photos/crowd-facing-lighted-stage-eXVd7gDPO9A) (crowd), [Brunxs](https://unsplash.com/photos/low-light-stage-microphone-photography-dtqlaz4HyHw) (voice), [Jonathan Velasquez](https://unsplash.com/photos/macro-photography-of-silver-and-black-studio-microphone-condenser-c1ZN57GfDB0) (studio). They are also named in the end credits.
