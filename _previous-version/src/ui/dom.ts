export const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const icon = { play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2v16l14-8z"/></svg>', pause: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 2h5v16H3zM12 2h5v16h-5z"/></svg>' };

/** Size one line of lettering to the space it has. */
export function fit(el: HTMLElement, width: number, maxPx: number) {
  el.style.setProperty('--fit', '100px'); const r = document.createRange(); r.selectNodeContents(el);
  const w = r.getBoundingClientRect().width || 1; el.style.setProperty('--fit', `${Math.min(maxPx, (100 * width) / w).toFixed(1)}px`);
}
