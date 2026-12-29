import { chapters } from '../content/site';
import { $ } from './dom';

const colours = ['#b9ecd8', '#6fb4ff', '#ff5fa2', '#f0584f', '#ffc629', '#ff8a2b', '#fbf0d9'];
const hour = (m: number) => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(Math.floor(m) % 60).padStart(2, '0')} ${h >= 12 ? 'pm' : 'am'}`; };
export function menu(go: (id: string) => void) {
  const dlg = $<HTMLDialogElement>('#menu');
  dlg.innerHTML = `<button class="close">Close</button><ol>${chapters.map((c, i) => `<li><a href="#${c.id}" style="--c:${colours[i]};--i:${i}">${c.name}<span>${hour(c.from)}</span></a></li>`).join('')}</ol>`;
  $('#clock').onclick = () => dlg.showModal(); $('.close', dlg).onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => { const a = (e.target as Element).closest('a'); if (!a) return; e.preventDefault(); go(a.hash.slice(1)); });
  const t = $('#time'); let last = '';
  return { close: () => dlg.close(), clock(m: number) { const s = hour(m); if (s !== last) { last = s; t.textContent = s; } }, get isOpen() { return dlg.open; } };
}
