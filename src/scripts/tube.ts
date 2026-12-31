/**
 * One YouTube player for the whole film section. It is put on the page before it is needed, told what to play with
 * messages, and kept: changing film or coming back never loads it again. It says when a film is really moving.
 */
const HOST = 'https://www.youtube-nocookie.com';
export const PLAYING = 1, PAUSED = 2, ENDED = 0;
export interface Tube { play(id: string, sound: boolean): void; go(): void; pause(): void; sound(on: boolean): void; again(): void; ready: boolean; id: string; end(): void }
export function tube(box: HTMLElement, first: { id: string; title: string }, on: { state(s: number): void; time(t: number, of: number): void; ready(): void; error(): void }): Tube {
  // while one film is swapped for another, the old one still reports in: nothing counts until the new one starts loading
  const f = document.createElement('iframe'); let of = 0, last = -9, knock = 0, turning = false; const q: [string, unknown[]][] = [];
  const post = (m: object) => f.contentWindow?.postMessage(JSON.stringify(m), HOST), send = (func: string, args: unknown[] = []) => (me.ready ? post({ event: 'command', func, args }) : void q.push([func, args]));
  const hear = (e: MessageEvent) => {
    if (e.source !== f.contentWindow || e.origin !== HOST) return; let d: { event?: string; info?: { playerState?: number; currentTime?: number; duration?: number } | number | null }; try { d = JSON.parse(e.data); } catch { return; }
    if ((d.event === 'onReady' || d.event === 'initialDelivery') && !me.ready) { me.ready = true; clearInterval(knock); q.splice(0).forEach(([n, a]) => send(n, a)); on.ready(); }
    if (d.event === 'onError') return on.error(); if (!d.info || typeof d.info !== 'object') return; const i = d.info;
    if (i.duration) of = i.duration; if (i.currentTime !== undefined && of) on.time(i.currentTime, of); if (i.playerState !== undefined && i.playerState !== last) { last = i.playerState; if (turning && (last === PLAYING || last === PAUSED)) { last = -9; return; } turning = false; on.state(last); }
  };
  const me: Tube = {
    ready: false, id: first.id, go: () => send('playVideo'), pause: () => send('pauseVideo'), again: () => { send('seekTo', [0, true]); send('playVideo'); },
    sound: (s) => { send(s ? 'unMute' : 'mute'); if (s) send('setVolume', [100]); },
    play(id, s) { me.sound(s); if (id === me.id) return me.go(); me.id = id; of = 0; last = -9; turning = true; send('loadVideoById', [id]); },
    end() { clearInterval(knock); removeEventListener('message', hear); f.remove(); },
  };
  addEventListener('message', hear); f.addEventListener('load', () => { clearInterval(knock); knock = window.setInterval(() => post({ event: 'listening', id: 1, channel: 'widget' }), 150); });
  f.title = `${first.title}, official video`; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.src = `${HOST}/embed/${first.id}?autoplay=0&mute=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`; box.replaceChildren(f); return me;
}
