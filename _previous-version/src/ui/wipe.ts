import gsap from 'gsap';
import { calm } from '../lib/math';

/** The louvre shuts, the place changes behind it, the louvre opens. */
const el = document.createElement('div'); el.className = 'wipe'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i>'.repeat(9);
if ('popover' in el) el.setAttribute('popover', 'manual');
document.body.append(el);
let busy: gsap.core.Timeline | undefined;
export function wipe(change: () => void) {
  if (calm.matches) return change();
  busy?.progress(1);
  const top = () => { try { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } catch { /* older browsers just use z-index */ } };
  el.classList.add('on'); top();
  const b = [...el.children];
  busy = gsap.timeline({ onComplete: () => { el.classList.remove('on'); try { el.hidePopover(); } catch { /* same */ } busy = undefined; } })
    .fromTo(b, { rotateX: -92 }, { rotateX: 0, duration: 0.34, ease: 'power2.in', stagger: 0.022 })
    .add(() => { change(); top(); })
    .to(b, { rotateX: 92, duration: 0.5, ease: 'power3.out', stagger: 0.025 }, '+=0.05');
}
