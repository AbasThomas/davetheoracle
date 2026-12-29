import { tracks, type Track } from './catalogue.ts';

/** The live address, once there is one, for example 'https://davetheoracle.com'. Share cards need it. */
export const siteUrl = '';

/** The night. Times drive the clock in the corner; order drives everything else. */
export const chapters = [
  { id: 'window', name: 'The window', from: 22 * 60, to: 22 * 60 + 38 },
  { id: 'block', name: 'Block 19', from: 22 * 60 + 40, to: 24 * 60 + 55 },
  { id: 'party', name: 'The party', from: 25 * 60, to: 26 * 60 + 50 },
  { id: 'gate', name: 'The gate', from: 27 * 60, to: 28 * 60 + 30 },
  { id: 'four', name: '4:44', from: 28 * 60 + 44, to: 28 * 60 + 44 },
  { id: 'mirror', name: 'Me vs me', from: 29 * 60, to: 29 * 60 + 40 },
  { id: 'dawn', name: 'Morning', from: 29 * 60 + 45, to: 30 * 60 + 30 },
] as const;

export const links = {
  spotify: 'https://open.spotify.com/artist/5KbCVC6DvprtEp30AA093z',
  apple: 'https://music.apple.com/ng/artist/davetheoracle/1561152745',
  youtube: 'https://www.youtube.com/@davetheoracle',
  audiomack: 'https://audiomack.com/davetheoracle',
  tidal: 'https://tidal.com/artist/davetheoracle/24328226',
  instagram: 'https://www.instagram.com/swagbackdto',
  tiktok: 'https://www.tiktok.com/@davetheoracle',
  x: 'https://x.com/Swagbackdto',
};

/** Song pages on Spotify that were found and checked. Every other song links to his Spotify profile. */
export const spotifyTracks: Record<string, string> = {
  'online-talk': 'https://open.spotify.com/track/67zxwshKIyc9yqYwkJTe8a',
  'glacier-girl': 'https://open.spotify.com/track/7DjCte93Dk2YIVMixhUqHO',
  'faaji': 'https://open.spotify.com/track/1iHO0TuhXAXpuR2Ed4mkTM',
  'die-for-nothing': 'https://open.spotify.com/track/3hnetBWBEtLXg2m3VFrUsN',
  'e-dey-my-head': 'https://open.spotify.com/track/2PAVLywBMAx3G3tgkSNeaR',
  'nonstop': 'https://open.spotify.com/track/7ouXwnprsO9tZgy55IIZ9h',
  'birl': 'https://open.spotify.com/album/4OidX2snngC4E7StesNMGD',
  'gbuzaa-riddim': 'https://open.spotify.com/album/4OidX2snngC4E7StesNMGD',
  'need-it': 'https://open.spotify.com/album/4OidX2snngC4E7StesNMGD',
};

export const appleUrl = (t: Track) => `https://music.apple.com/ng/album/${t.album}?i=${t.id}`;

export interface Video { id: string; title: string; kind: string; date: string; song?: string; ratio?: string; by?: string }
export const videos: Video[] = [
  { id: 'evEs6nqpzb8', title: 'PRAYER', kind: 'Visualiser', date: '2026-12-26', song: 'prayer' },
  { id: 'V4JEKI2PKsA', title: 'MANYA', kind: 'Live session', by: 'AKtivated TV', date: '2026-12-17', song: 'manya' },
  { id: 'nL2ZHJln1JY', title: 'POPSTAR', kind: 'Music video', by: 'DIRECTORSWITCH', date: '2026-11-28', song: 'popstar' },
  { id: '-d89f4xEzTg', title: 'NONSTOP', kind: 'Music video, with Semzi', date: '2026-11-20', song: 'nonstop', ratio: '4/3' },
  { id: 'fx6kM0bSEGI', title: 'DiE FoR NOTHING', kind: 'Music video', by: 'DIRECTORSWITCH', date: '2026-11-09', song: 'die-for-nothing', ratio: '4/3' },
  { id: 'BEyhf_lYvAk', title: 'He really is an oracle', kind: 'Interview, 25 minutes', by: 'THE ROOM', date: '2026-10-23' },
  { id: 'E0pgZOlPFx4', title: 'ONLINE TALK', kind: 'Video', date: '2026-10-08', song: 'online-talk' },
  { id: 'FbBV3Cp48Gs', title: 'OJAKWU', kind: 'Performance video, with DaniTheeGreatt', date: '2026-09-24', song: 'ojakwu', ratio: '4/3' },
  { id: 'AWDX61GuM2w', title: 'GLACIER GIRL', kind: 'Visualiser, with scottyolorin and Kobilou', date: '2026-08-18', song: 'glacier-girl' },
  { id: 'xohBQZneYZs', title: 'BIRL', kind: 'Visualiser', date: '2026-07-18', song: 'birl' },
  { id: 'SvnAbk3he8w', title: 'FAAJI + GLACIER GIRL', kind: 'Live, with scottyolorin and Kobilou', by: 'Glitch Africa', date: '2026-06-27', song: 'faaji' },
  { id: 'Ci6aeDiIK6Q', title: 'FAAJI', kind: 'Visualiser, with scottyolorin', date: '2026-06-21', song: 'faaji' },
  { id: 'h9JbLCjQrDc', title: 'I DON’T MiND', kind: 'Visualiser, with Suono Sai', date: '2026-04-13', song: 'i-dont-mind' },
  { id: 'iQEppz6-1yQ', title: 'DAVE’S PRAYER', kind: 'Performance on breakfast television', by: 'TVC', date: '2024-08-22', song: 'daves-prayer' },
];
export const freestyleVideo: Video = { id: 'oGNyezcljXE', title: '4:44 FREESTYLE', kind: 'Music video', date: '2026-06-20', song: '4-44-freestyle' };

/** What each floor of the block says. A 2026 floor shows the note of the first listed song that lives on it. */
export const yearNotes: Record<number, { head: string; text: string }> = {
  2021: { head: 'No Drill', text: 'The first single. He wrote it while living with friends and learning how to make a song stick. The cover photo came from a modelling job.' },
  2022: { head: 'Love Is War', text: 'Four songs, and the first EP.' },
  2023: { head: 'No light', text: 'Nothing came out this year. He stepped back to work out what it was all for, and kept recording in the dark.' },
  2024: { head: 'Block 19', text: 'Six songs that open with a prayer. His twin brother is on it too, because Dave insisted, before DaniTheeGreatt even had a Spotify page.' },
  2025: { head: 'Veni Vidi Vici', text: 'Another long quiet, then two songs in December.' },
};
export const songNotes: { slug: string; head: string; text: string }[] = [
  { slug: 'i-dont-mind', head: 'The run starts', text: 'Out of the quiet with I DON’T MiND in March. By the end of May there is FAAJI, which has since passed four million plays on Spotify.' },
  { slug: 'faaji', head: 'Faaji', text: 'Made with scottyolorin. It has since passed four million plays on Spotify.' },
  { slug: 'glacier-girl', head: 'Glacier Girl', text: 'With scottyolorin and Kobilou. In The FADER’s telling, it became the song of the scene’s year.' },
  { slug: 'brown-skin-girl', head: 'On everybody’s record', text: 'Guest verses, one after another.' },
  { slug: 'ojakwu', head: 'Ojakwu', text: 'For their father. Dave made it with his twin, posted it one week and released it the next.' },
  { slug: 'online-talk', head: 'One take', text: 'Online Talk was recorded straight through, with no chorus, while the internet argued.' },
  { slug: 'prayer', head: 'Prayer', text: 'He ends the year the way BLOCK 19 began. Out on Christmas Day, 2026.' },
  { slug: 'nonstop', head: 'Me vs me', text: 'Four songs in November, and a second EP in the bag before the year is out.' },
  { slug: 'popstar', head: 'Popstar', text: 'The video came out a week after ME vs ME.' },
  { slug: 'top-swag', head: 'Top Swag', text: 'With WAVE$TAR and scottyolorin.' },
];
export const nextNote = 'This one is not out yet. In October he said to expect SWAGA VOL 2, a first 20s World Collective project, and a joint tape with scottyolorin.';

export const press = [
  { who: 'The NATIVE', what: 'Named him one of its best new artists for June 2026.', url: 'https://thenativemag.com/under-best-new-artists-june-2026/' },
  { who: 'The FADER', what: 'Heard a Lagos crowd sing GLACIER GIRL on into Saturday morning.', url: 'https://www.thefader.com/2026/10/05/nigeria-ug-scene-list-danpapa-gta-scottyolorin' },
  { who: 'The Upper', what: 'Asked him what comes after the next release.', url: 'https://theupperent.com/2026/10/20/davetheoracle-thinking-beyond-his-next-release/' },
  { who: 'YNaija', what: 'Counted Top Swag and MANYA in the Lagos circle’s busy December.', url: 'https://ynaija.com/5-underground-artistes-who-broke-through-in-2026/' },
];

export const bySlug = new Map(tracks.map((t) => [t.slug, t]));
export const latest = tracks[tracks.length - 1];

export const guests = (() => {
  const map = new Map<string, Track[]>();
  for (const t of tracks) for (const n of new Set([...t.artists, ...t.feat])) {
    if (n === 'DaveTheOracle') continue;
    map.set(n, [...(map.get(n) ?? []), t]);
  }
  return [...map].map(([name, songs]) => ({ name, songs })).sort((a, b) => b.songs.length - a.songs.length);
})();

export const credit = (t: Track) => {
  const list = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  return list(t.artists) + (t.feat.length ? ` with ${list(t.feat)}` : '');
};
export const fmtDate = (iso: string) =>
  new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const fmtLen = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

/** Curtain colours. Which one a song gets depends on how it sounds: bass-heavy goes warm, airy goes cool. */
const curtains = ['#ff8a2b', '#ff5fa2', '#ffc629', '#f0483e', '#ff9ec4', '#ffe08a', '#7fe0c0', '#6fb4ff'];
export const curtain = (t: Track) => {
  const rank = [...tracks].sort((a, b) => b.low - a.low).indexOf(t);
  return curtains[Math.floor((rank / tracks.length) * curtains.length)];
};
