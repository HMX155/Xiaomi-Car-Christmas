// Firework lift / burst / crackle samples from the reference Galaxy Christmas
// Tree page (https://zwxll.github.io/galaxy-christmas-tree/audio/fireworks/).
// Vite inlines these as data URLs in the single-file build; the ZIP build ships
// them as hashed assets beside the JS.
import lift1 from './fireworks/lift1.mp3?url';
import lift2 from './fireworks/lift2.mp3?url';
import lift3 from './fireworks/lift3.mp3?url';
import burst1 from './fireworks/burst1.mp3?url';
import burst2 from './fireworks/burst2.mp3?url';
import burstSm1 from './fireworks/burst-sm-1.mp3?url';
import burstSm2 from './fireworks/burst-sm-2.mp3?url';
import crackle1 from './fireworks/crackle1.mp3?url';
import crackleSm1 from './fireworks/crackle-sm-1.mp3?url';

export const FIREWORK_SAMPLES = {
  lift: [lift1, lift2, lift3],
  burst: [burst1, burst2],
  burstSmall: [burstSm1, burstSm2],
  crackle: [crackle1],
  crackleSmall: [crackleSm1],
};
