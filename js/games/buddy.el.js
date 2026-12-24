// A space buddy on the screen.
import { h, img } from '../ui.js';
import { buddyLayers } from './buddy.js';
export const buddyEl = (b, flip) => h('span.buddy.b-' + b.shape + (flip ? '.flip' : ''), buddyLayers(b).map((n) => img(n)));
