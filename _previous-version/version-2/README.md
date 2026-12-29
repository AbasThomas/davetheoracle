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

1. **Portrait.** Save Dave's photograph as `src/assets/portraits/hero.jpg` and build. The stand-in figure and its caption disappear. Best: front facing, plain backdrop, head and shoulders, some space above the head, 2000 px or taller.
2. **Address.** Change `SITE` in `astro.config.mjs`, and the sitemap line in `public/robots.txt`.
3. **Contacts.** All five enquiry paths go to one address, in `src/data/contacts.json`. Give each its own if the team has them.
4. **Approval.** Have Dave or his team approve the wording and the use of his name.

## Pictures

Drop a file in and build. No code to change. JPG, PNG, WebP or AVIF.

| File | Where it appears |
| --- | --- |
| `src/assets/portraits/hero.jpg` | Opening portrait |
| `src/assets/portraits/about.jpg` | Profile. Uses `hero` if missing |
| `src/assets/covers/<release id>.jpg` | Replaces the drawn sleeve, e.g. `block-19.jpg` |
| `src/assets/posters/<YouTube id>.jpg` | Replaces a film's drawn tile |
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

A release: copy the first entry in `releases.json`. A track's `id` is the number after `?i=` in its Apple Music link, and is what makes the 30-second preview play. `shape`, `bpm`, `loud`, `air` and `low` only affect the drawn sleeve and can be left out.

The biography is in `src/lib/bio.ts`, and the milestones are in `src/pages/about.astro`.

## How it works

Previews stream from Apple and films from YouTube, only when someone presses play. The enquiry form opens a finished email in the visitor's own mail app, so nothing is stored and there is no server. With reduced motion switched on, the site is still.
