// Names of the pictures, for words on the screen and for reading aloud.
export const NAME = {
  it_airplane: 'airplane', it_backpack: 'backpack', it_ball: 'ball', it_balloon: 'balloon', it_battery: 'battery', it_boots: 'boots',
  it_camera: 'camera', it_cheese: 'cheese', it_compass: 'compass', it_cone: 'ice cream', it_cookie: 'cookie', it_crystal: 'crystal',
  it_flag: 'flag', it_glove: 'glove', it_goggles: 'goggles', it_helmet: 'helmet', it_jelly: 'jelly', it_juice: 'juice', it_lantern: 'lantern',
  it_map: 'map', it_noodle: 'noodles', it_pizza: 'pizza', it_planet: 'planet', it_plush: 'toy alien', it_pop: 'lollipop', it_radio: 'radio',
  it_rock: 'rock', it_rocket: 'rocket', it_sailboat: 'sailboat', it_star: 'star', it_tank: 'air tank', it_telescope: 'telescope',
  it_torch: 'flashlight', it_toyrover: 'toy rover', it_watch: 'watch', it_wrench: 'wrench', tri: 'triangle', coin: 'coin',
  sp_moon: 'Moon', sp_mars: 'Mars', sp_jupiter: 'Jupiter', sp_saturn: 'Saturn', sp_neptune: 'Neptune',
  // the newer things
  it_apple: 'apple', it_banana: 'banana', it_carrot: 'carrot', it_melon: 'watermelon', it_berry: 'strawberry', it_grapes: 'grapes', it_orange: 'orange', it_lemon: 'lemon', it_pear: 'pear',
  it_cherry: 'cherry', it_donut: 'donut', it_cake: 'cake', it_cupcake: 'cupcake', it_burger: 'burger', it_hotdog: 'hot dog', it_egg: 'egg', it_broccoli: 'broccoli', it_corn: 'corn',
  it_popcorn: 'popcorn', it_milk: 'milk', it_fish: 'fish', it_turtle: 'turtle', it_bee: 'bee', it_ladybug: 'ladybug', it_butterfly: 'butterfly', it_snail: 'snail', it_frog: 'frog',
  it_duck: 'duck', it_penguin: 'penguin', it_whale: 'whale', it_octopus: 'octopus', it_crab: 'crab', it_pig: 'pig', it_bird: 'bird', it_dino: 'dinosaur', it_owl: 'owl', it_car: 'car',
  it_bus: 'bus', it_train: 'train', it_ufo: 'flying saucer', it_heli: 'helicopter', it_sub: 'submarine', it_tractor: 'tractor', it_truck: 'truck', it_skate: 'skateboard',
  it_satellite: 'satellite', it_bike: 'bicycle', it_robot: 'robot', it_blocks: 'blocks', it_teddy: 'teddy bear', it_kite: 'kite', it_drum: 'drum', it_dice: 'dice', it_top: 'spinning top',
  it_puzzle: 'puzzle piece', it_guitar: 'guitar', it_trumpet: 'trumpet', it_cap: 'cap', it_crown: 'crown', it_scarf: 'scarf', it_shoe: 'shoe', it_sock: 'sock', it_hat: 'sun hat',
  it_shades: 'sunglasses', it_umbrella: 'umbrella', it_lamp: 'lamp', it_candle: 'candle', it_bulb: 'light bulb', it_signal: 'traffic light', it_loupe: 'magnifying glass',
  it_binoc: 'binoculars', it_sun: 'sun', it_crescent: 'crescent moon', it_cloud: 'rain cloud', it_comet: 'comet', it_earth: 'Earth', it_key: 'key', it_bell: 'bell', it_book: 'book',
  it_pencil: 'pencil', it_clock: 'alarm clock', it_mug: 'cup', it_gift: 'present', it_bucket: 'bucket', it_hammer: 'hammer', it_scissors: 'scissors', it_palette: 'paint box',
  it_anchor: 'anchor', it_heart: 'heart', it_tree: 'tree', it_flower: 'flower', it_cactus: 'cactus', it_mushroom: 'mushroom', it_snowman: 'snowman', it_tent: 'tent', it_trophy: 'trophy',
  it_phone: 'phone', it_magnet: 'magnet', it_brush: 'toothbrush',
  sh_arrow: 'arrow', sh_drop: 'drop', sh_dart: 'arrowhead', sh_house: 'house', sh_key: 'keyhole',
  rover: 'rover', gem: 'crystal', ...Object.fromEntries(['red', 'pink', 'teal', 'blue', 'green'].map((c) => ['av_helmet_' + c, 'explorer'])),
  head_Elena_happy: 'fox', head_Zoe_happy: 'cat', head_Hazel_happy: 'bear', head_Pluto_happy: 'robot',
};
export const cap = (s) => s[0].toUpperCase() + s.slice(1);
