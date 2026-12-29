import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { file } from 'astro/loaders';

/** Every file in src/data is checked against these shapes when the site builds, so a typo stops the build instead of reaching the page. */
const day = z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/, 'Write dates as 2027-03-14');
const track = z.object({ id: z.number(), title: z.string(), artists: z.array(z.string()), feat: z.array(z.string()), ms: z.number(), explicit: z.boolean(), bpm: z.number().optional(), loud: z.number().default(0.2), air: z.number().default(0.12), low: z.number().default(0.6), shape: z.string().length(48).default('555666777666777888777666777888777666777888777666') });
export const collections = {
  releases: defineCollection({ loader: file('src/data/releases.json'), schema: z.object({ id: z.string(), title: z.string(), spotify: z.string().length(22).optional(), artists: z.array(z.string()), type: z.enum(['Album', 'EP', 'Single', 'Feature']), date: day, line: z.string(), label: z.boolean(), note: z.string(), producers: z.string(), links: z.record(z.string(), z.string()), /** Official artwork without a photograph of a person. See docs/artwork-library.md */ art: z.object({ src: z.url(), tone: z.string() }).optional(), tracks: z.array(track).min(1) }) }),
  appearances: defineCollection({ loader: file('src/data/appearances.json'), schema: z.object({ id: z.string(), title: z.string(), artists: z.array(z.string()), on: z.string(), kind: z.string(), date: day, url: z.url() }) }),
  shows: defineCollection({ loader: file('src/data/shows.json'), schema: z.object({ id: z.string(), name: z.string(), date: day, venue: z.string(), city: z.string(), country: z.string(), kind: z.enum(['stage', 'session']), detail: z.string().default(''), link: z.url().optional(), tickets: z.url().optional(), video: z.string().optional() }) }),
  videos: defineCollection({ loader: file('src/data/videos.json'), schema: z.object({ id: z.string(), title: z.string(), kind: z.enum(['Music video', 'Visualiser', 'Live', 'Interview']), date: day, release: z.string(), credit: z.string(), ratio: z.number() }) }),
  press: defineCollection({ loader: file('src/data/press.json'), schema: z.object({ id: z.string(), outlet: z.string(), title: z.string(), kind: z.string(), date: day, summary: z.string(), url: z.url() }) }),
  contacts: defineCollection({ loader: file('src/data/contacts.json'), schema: z.object({ id: z.string(), name: z.string(), line: z.string(), email: z.email(), subject: z.string(), ask: z.array(z.string()) }) }),
};
