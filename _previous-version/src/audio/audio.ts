/** One audio context for the previews, the instruments and the night outside. */
let ctx: AudioContext | undefined;
export const audio = () => {
  ctx ??= new (window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
};
export const awake = () => !!ctx;
