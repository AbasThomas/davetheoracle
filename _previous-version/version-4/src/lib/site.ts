import scenes from '../data/scenes.json';
import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import order from '../data/contacts.json';

export type Release = CollectionEntry<'releases'>['data'];
export type Video = CollectionEntry<'videos'>['data'];

export const NAME = 'Dave The Oracle';
export const DESCRIPTOR = 'Rapper and singer. Lagos, Nigeria.';
export const APPLE_ARTIST = 1561152745;
export const nav = [['Music', '/music'], ['Shows', '/shows'], ['Label', '/label'], ['About', '/about'], ['Media', '/media'], ['Press', '/press'], ['Contact', '/contact']] as const;
export const listen = [['Spotify', 'https://open.spotify.com/artist/5KbCVC6DvprtEp30AA093z'], ['Apple Music', 'https://music.apple.com/ng/artist/davetheoracle/1561152745'], ['YouTube', 'https://www.youtube.com/@davetheoracle20s'], ['Audiomack', 'https://audiomack.com/davetheoracle'], ['Tidal', 'https://tidal.com/artist/davetheoracle/24328226']] as const;
export const follow = [['Instagram', 'https://www.instagram.com/swagbackdto'], ['TikTok', 'https://www.tiktok.com/@davetheoracle'], ['X', 'https://x.com/Swagbackdto']] as const;

const all = async <T extends 'releases' | 'shows' | 'videos' | 'press' | 'appearances'>(k: T) => (await getCollection(k)).map((e) => e.data as CollectionEntry<T>['data']).sort((a, b) => b.date.localeCompare(a.date));
export const releases = () => all('releases'); export const videos = () => all('videos'); export const press = () => all('press'); export const appearances = () => all('appearances');
/** A show moves from upcoming to past by itself the next time the site is built after its date. */
export const shows = async () => { const s = await all('shows'), now = new Date().toISOString().slice(0, 10); return { upcoming: s.filter((x) => x.kind === 'stage' && x.date >= now).reverse(), past: s.filter((x) => x.date < now) }; };
export const contacts = async () => { const c = (await getCollection('contacts')).map((e) => e.data), at = order.map((o) => o.id); return c.sort((a, b) => at.indexOf(a.id) - at.indexOf(b.id)); };

export const list = (a: string[]) => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
export const date = (iso: string, month: 'long' | 'short' = 'long') => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d || 1)).toLocaleDateString('en-GB', { ...(d && { day: 'numeric' }), month, year: 'numeric', timeZone: 'UTC' }); };
export const len = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
export const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five'];
export const say = (n: number) => words[n] ?? String(n);
export const Say = (n: number) => say(n)[0].toUpperCase() + say(n).slice(1);

/**
 * Pictures are found by file name, so adding one never means touching code.
 *   src/assets/portraits/hero.jpg      the opening portrait
 *   src/assets/portraits/about.jpg     the profile portrait
 *   src/assets/covers/prayer.jpg       cover art, named after the release id
 *   src/assets/posters/evEs6nqpzb8.jpg video stills, named after the YouTube id
 *   src/assets/photos/anything.jpg     the photo archive
 */
type Files = Record<string, { default: ImageMetadata }>;
const portraits = import.meta.glob('../assets/portraits/*.{jpg,jpeg,png,webp,avif}', { eager: true }) as Files;
const covers = import.meta.glob('../assets/covers/*.{jpg,jpeg,png,webp,avif}', { eager: true }) as Files;
const posters = import.meta.glob('../assets/posters/*.{jpg,jpeg,png,webp,avif}', { eager: true }) as Files;
const photos = import.meta.glob('../assets/photos/*.{jpg,jpeg,png,webp,avif}', { eager: true }) as Files;
const sceneFiles = import.meta.glob('../assets/scenes/*.jpg', { eager: true }) as Files, depthFiles = import.meta.glob('../assets/depth/*.png', { eager: true }) as Files;
const find = (f: Files, name: string) => Object.entries(f).find(([k]) => k.split('/').pop()!.replace(/\.\w+$/, '') === name)?.[1].default;
/** Only the exact file, for the picture desk. */
export const slotted = (n: 'hero' | 'about') => find(portraits, n);
export const portrait = (n: 'hero' | 'about') => find(portraits, n) ?? (n === 'hero' ? Object.values(portraits).find((p) => p.default !== find(portraits, 'about'))?.default : undefined);
/** The photographs behind the site, with their depth maps. Settings and credits are in src/data/scenes.json. */
export const scenery = () => scenes.map((s) => ({ ...s, image: find(sceneFiles, s.id)!, depth: find(depthFiles, s.id)! }));
export const cover = (id: string) => find(covers, id);
export const poster = (id: string) => find(posters, id);
/** Everything in the photos folder, then any further pictures in the portraits folder. */
export const archive = () => [...Object.entries(photos), ...Object.entries(portraits).filter(([, v]) => v.default !== portrait('hero'))].map(([k, v]) => ({ name: k.split('/').pop()!.replace(/\.\w+$/, '').replace(/[-_]+/g, ' '), image: v.default }));
