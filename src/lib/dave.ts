/** Dave's photographs and the 20s patch, with the layers cut from them. Every picture on the site comes from here or is a cover. */
import roof from '../assets/dave/roof.jpg'; import roofPlate from '../assets/dave/roof-plate.jpg'; import roofCut from '../assets/dave/roof-cut.png'; import roofChain from '../assets/dave/roof-chain.png';
import mirror from '../assets/dave/mirror.jpg'; import mirrorCut from '../assets/dave/mirror-cut.png'; import pray from '../assets/dave/pray.jpg'; import prayCut from '../assets/dave/pray-cut.png'; import patch from '../assets/dave/patch.png';
import booth from '../assets/dave/booth.png'; import boothTone from '../assets/dave/booth-tone.png';
export { roof, roofPlate, roofCut, roofChain, mirror, mirrorCut, pray, prayCut, patch, booth, boothTone };
export const photographs = [
  { image: roof, alt: 'Dave The Oracle at night above the city, hands raised to his head, looking into the camera', name: 'Rooftop', at: '50% 38%' },
  { image: pray, alt: 'Dave The Oracle in near darkness, eyes closed, hands pressed together', name: 'Prayer', at: '38% 30%' },
  { image: booth, alt: 'Dave The Oracle in headphones at a studio microphone, printed in dots', name: 'Booth', at: '26% 40%' },
  { image: mirror, alt: 'Dave The Oracle in a scarf and glove beside a mirror', name: 'Mirror', at: '50% 40%' },
];
