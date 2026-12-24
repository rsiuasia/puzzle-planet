// Names of the pictures, for words on the screen and for reading aloud.
export const NAME = {
  it_airplane: 'airplane', it_backpack: 'backpack', it_ball: 'ball', it_balloon: 'balloon', it_battery: 'battery', it_boots: 'boots',
  it_camera: 'camera', it_cheese: 'cheese', it_compass: 'compass', it_cone: 'ice cream', it_cookie: 'cookie', it_crystal: 'crystal',
  it_flag: 'flag', it_glove: 'glove', it_goggles: 'goggles', it_helmet: 'helmet', it_jelly: 'jelly', it_juice: 'juice', it_lantern: 'lantern',
  it_map: 'map', it_noodle: 'noodles', it_pizza: 'pizza', it_planet: 'planet', it_plush: 'toy alien', it_pop: 'lollipop', it_radio: 'radio',
  it_rock: 'rock', it_rocket: 'rocket', it_sailboat: 'sailboat', it_star: 'star', it_tank: 'air tank', it_telescope: 'telescope',
  it_torch: 'flashlight', it_toyrover: 'toy rover', it_watch: 'watch', it_wrench: 'wrench', tri: 'triangle', coin: 'coin',
  sp_moon: 'Moon', sp_mars: 'Mars', sp_jupiter: 'Jupiter', sp_saturn: 'Saturn', sp_neptune: 'Neptune',
  rover: 'rover', gem: 'crystal', ...Object.fromEntries(['red', 'pink', 'teal', 'blue', 'green'].map((c) => ['av_helmet_' + c, 'explorer'])),
  head_Elena_happy: 'fox', head_Zoe_happy: 'cat', head_Hazel_happy: 'bear', head_Pluto_happy: 'robot',
};
export const cap = (s) => s[0].toUpperCase() + s.slice(1);
