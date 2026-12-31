# Direction

**An oracle sees, so the site is an eye.** It opens on his. Pages change with a blink. Films, photographs and the menu open like a lid. The menu button is an eye that closes.

**Four pictures, four rooms.** Every colour is sampled from the supplied pictures.

| Room | From | Colours | Where |
| --- | --- | --- | --- |
| Night | The rooftop | `#0a0d12`, ember `#ee5a1c` | Opening, About, footer |
| Prayer | The dark portrait | `#080c0c`, the red in his hair `#e4452b` | Latest release |
| Mirror | The mirror room | Its wall `#d3d2d6` | The records, Music, Press, Contact |
| Thread | The 20s patch | Black, thread `#e8e4da` | Label |

**The home page, in order.** His eyes through a slit, a blink, then his name standing behind him and hanging behind his chain. His eyes close and open on the dark room, where the pointer is the only light. The booth, where a line of sound gathers into him at the microphone. Three facts with a photograph showing through a gap in each. The records turning around him. Films. The patch. The gig poster. Ways to work with him. Credits.

**Type.** Grenze Gotisch, a blackletter, answers the lettering of the patch and the curves of his pendant. It is for the site's own words. Release titles stay in Host Grotesk, written the way he writes them.

**The patch.** Its stitching is lit in relief, and the lamp follows the pointer. The motto is taken from the patch itself.

**Left out.** Stock photographs, invented artwork, label details that could not be confirmed, and a show known only as "20s on the mainland".

**Covers are never invented.** Each release shows its real artwork, Apple's official player, or a plain title card.

**The booth.** The studio photograph is 193 by 242 pixels, so it is printed as ink dots, which are sharp at any size. The dots part around the pointer, and rings leave the microphone in time with the song.

**Film tiles.** Until real stills are added, films sit on the supplied photographs, not on frames from the video.

## Records, credits and footer

- **The records (wide screens).** Dave stands to one side and one record steps forward with its disc half out. The wall, the title and the floor light take that cover's colour. Scroll, drag, click a record or use the arrows. Below 1000px, and with reduced motion, the earlier versions remain.
- **Credits.** Every name comes from `releases.json` and `videos.json`. The name at the reading line, or under the pointer, deals out the records that person is on. Covers without Apple artwork use Spotify's player.
- **Footer.** An eye opens on the rooftop picture on every page. The latest release and the booking address fill themselves in from the data files.
- **The films.** One YouTube player, loaded while the records are still on screen and never reloaded. A picture stays up until YouTube reports that the film is moving (`src/scripts/tube.ts`). To use a real still from a film, add `src/assets/posters/<YouTube id>.jpg`.
- **Bookings.** The title, text, months and button share one column, so they cannot overlap. Each month opens the shows calendar on that month (`/shows?month=2027-03`).
