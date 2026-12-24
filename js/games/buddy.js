// Space buddies: faces put together from layers of the same size (art/mo_*). No screen code here.
export const SHAPE = ['round', 'tall', 'wide'], COLOR = ['green', 'blue', 'pink', 'yellow', 'violet', 'orange'], EYES = ['1', '2', '3', 'sleepy', 'wink'], TOP = ['feelers', 'one', 'horns', 'ears', 'hair', 'cap'], MARK = ['none', 'cheeks', 'star', 'spots', 'freckles'];
export const MOUTH = ['smile', 'o', 'open', 'two', 'left', 'right', 'one']; // the last ones differ only by a tooth
export const makeBuddy = (R) => { const color = R.pick(COLOR); return { shape: R.pick(SHAPE), color, eyes: R.pick(EYES), mouth: R.pick(MOUTH), top: R.pick(TOP), mark: R.pick(marksFor(color)) }; };
export const marksFor = (color) => MARK.filter((m) => !(m === 'star' && color === 'yellow') && !(m === 'cheeks' && color === 'pink')); // things that can be seen on this color
export const buddyLayers = (b) => [`mo_top_${b.top}`, `mo_body_${b.shape}_${b.color}`, ...(b.mark === 'none' ? [] : [`mo_mark_${b.mark}`]), `mo_eyes_${b.eyes}`, `mo_mouth_${b.mouth}`];
