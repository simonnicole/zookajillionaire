// Wild Acres: static game data (terrain, paths, placeable items)
export const TW = 64, TH = 32, HS = 8, MAXH = 48; // room for mountains
export const MAP_W = 64, MAP_H = 64;
export const DAY_SECONDS = 12;
export const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// Terrain index is stored per tile. Keep order stable: saves depend on it.
export const TERRAIN = [
  { id:'grass',   name:'Grass',            cost:5,  top:['#668e3e','#557d34','#789b4b'], side:['#9a774b','#7a5b38'] },
  { id:'savanna', name:'Savanna grass',    cost:8,  top:['#cdb85c','#bca74c','#dcc86d'], side:['#9a774b','#7a5b38'] },
  { id:'dirt',    name:'Dirt',             cost:5,  top:['#9c7449','#8a643d','#ac8455'], side:['#8a653f','#6c4d2f'] },
  { id:'sand',    name:'Sand',             cost:8,  top:['#e8d49c','#dac489','#f1e0ad'], side:['#c9ad74','#a98e5b'] },
  { id:'forest',  name:'Rainforest floor', cost:10, top:['#3e7a36','#336a2d','#4b8b40'], side:['#7d5d3a','#5f452a'] },
  { id:'rock',    name:'Rock',             cost:12, top:['#9d9b92','#8b8981','#adaba2'], side:['#8a8880','#6c6a63'] },
  { id:'snow',    name:'Snow',             cost:12, top:['#eef3f7','#dde6ee','#fafcfe'], side:['#9aa6b0','#7d8892'] },
  { id:'water',   name:'Fresh water',      cost:25, top:['#3b8dc4','#327db1','#4a9ad0'], side:['#2f6e9a','#245679'], water:true },
];

// Path index 0 = none. Keep order stable.
export const PATHS = [
  null,
  { id:1, name:'Gravel path', cost:12, base:'#cdbd9c', dots:['#b9a985','#ddd0b4'], curb:'#9b8b6c' },
  { id:2, name:'Paved path',  cost:25, base:'#c9c4b9', dots:['#b7b1a5','#d8d4cb'], curb:'#8d877c' },
  { id:3, name:'Brick path',  cost:30, base:'#bd6f4f', dots:['#a95e41','#cc8062'], curb:'#7f4631' },
];

// Placeable items. cat: scenery | building | special
// biome tags are used by habitat ratings later on.
export const ITEMS = [
  { id:'oak',      cat:'scenery', name:'Oak tree',       cost:60,  w:1, d:1, biome:['temperate'] },
  { id:'pine',     cat:'scenery', name:'Pine tree',      cost:60,  w:1, d:1, biome:['temperate','tundra'] },
  { id:'palm',     cat:'scenery', name:'Palm tree',      cost:80,  w:1, d:1, biome:['tropical'] },
  { id:'acacia',   cat:'scenery', name:'Acacia tree',    cost:80,  w:1, d:1, biome:['savanna'] },
  { id:'baobab',   cat:'scenery', name:'Baobab tree',    cost:140, w:1, d:1, biome:['savanna'] },
  { id:'jungle',   cat:'scenery', name:'Jungle tree',    cost:110, w:1, d:1, biome:['tropical'] },
  { id:'bamboo',   cat:'scenery', name:'Bamboo',         cost:50,  w:1, d:1, biome:['tropical','temperate'] },
  { id:'bush',     cat:'scenery', name:'Bush',           cost:25,  w:1, d:1, biome:['temperate','savanna','tropical'] },
  { id:'fern',     cat:'scenery', name:'Fern',           cost:20,  w:1, d:1, biome:['tropical'] },
  { id:'flowers',  cat:'scenery', name:'Flowering shrub',cost:30,  w:1, d:1, biome:['temperate'] },
  { id:'tallgrass',cat:'scenery', name:'Tall grass',     cost:15,  w:1, d:1, biome:['savanna'] },
  { id:'reeds',    cat:'scenery', name:'Reeds',          cost:20,  w:1, d:1, biome:['wetland'] },
  { id:'cactus',   cat:'scenery', name:'Cactus',         cost:45,  w:1, d:1, biome:['desert'] },
  { id:'rock',     cat:'scenery', name:'Rock',           cost:40,  w:1, d:1, biome:['savanna','desert','tundra','temperate'] },
  { id:'boulder',  cat:'scenery', name:'Boulder',        cost:90,  w:1, d:1, biome:['savanna','desert','tundra'] },
  { id:'icerock',  cat:'scenery', name:'Ice rock',       cost:80,  w:1, d:1, biome:['tundra'] },
  { id:'log',      cat:'scenery', name:'Fallen log',     cost:35,  w:1, d:1, biome:['temperate','tropical','wetland'] },

  { id:'bench',    cat:'building', name:'Bench',          cost:120,  w:1, d:1 },
  { id:'trash',    cat:'building', name:'Trash can',      cost:80,   w:1, d:1 },
  { id:'lamp',     cat:'building', name:'Lamp post',      cost:150,  w:1, d:1 },
  { id:'flowerbed',cat:'building', name:'Flower bed',     cost:100,  w:1, d:1 },
  { id:'burger',   cat:'building', name:'Burger stand',   cost:1800, w:1, d:1 },
  { id:'drinks',   cat:'building', name:'Drink stand',    cost:1200, w:1, d:1 },
  { id:'icecream', cat:'building', name:'Ice cream cart', cost:1400, w:1, d:1 },
  { id:'vending',  cat:'building', name:'Vending machine',cost:600,  w:1, d:1 },
  { id:'restaurant',cat:'building',name:'Restaurant',     cost:7500, w:3, d:2 },
  { id:'reptiles', cat:'building', name:'Reptile house',  cost:14000, w:6, d:2 },
  { id:'insects',  cat:'building', name:'Insect house',   cost:9000, w:6, d:2 },
  { id:'aviary',   cat:'building', name:'Aviary',         cost:12000, w:3, d:3 },
  { id:'restroom', cat:'building', name:'Restrooms',      cost:2400, w:2, d:2 },
  { id:'gifts',    cat:'building', name:'Gift shop',      cost:3500, w:2, d:2 },
  { id:'keeper',   cat:'building', name:'Keeper hut',     cost:2000, w:2, d:2 },
  { id:'fountain', cat:'building', name:'Fountain',       cost:1600, w:2, d:2 },
  { id:'koi',      cat:'building', name:'Koi pond',       cost:4500, w:6, d:2 },
  { id:'trough',   cat:'animal',   name:'Water trough',   cost:250,  w:1, d:1 },
  { id:'shelter',  cat:'animal',   name:'Rock shelter',   cost:900,  w:1, d:1 },
  { id:'hut',      cat:'animal',   name:'Wooden shelter', cost:800,  w:1, d:1 },
  { id:'icecave',  cat:'animal',   name:'Ice cave',       cost:1100, w:1, d:1 },
  { id:'climber',  cat:'animal',   name:'Climbing frame', cost:600,  w:1, d:1 },

  { id:'entrance', cat:'special',  name:'Zoo entrance',   cost:0,    w:3, d:1 },
];
export const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));

// Fence index is stored per tile edge. Keep order stable.
export const FENCES = [
  null,
  { id:1, name:'Wooden rail', cost:30, strength:1, h:12 },
  { id:2, name:'Chain-link',  cost:45, strength:2, h:15 },
  { id:3, name:'Stone wall',  cost:70, strength:3, h:13 },
  { id:4, name:'Iron bars',   cost:90, strength:4, h:17 },
  { id:5, name:'Gate',        cost:150, strength:4, h:14, gate:true },
];
export const STAFF = {
  keeper: { name:'Zookeeper', wage:1000, desc:'Feeds animals and cleans enclosures. Needs a gate to get in. Works twice as fast near a keeper hut.' },
  vet:    { name:'Vet',       wage:1400, desc:'Treats sick animals.' },
  maint:  { name:'Maintenance worker', wage:800, desc:'Picks up litter and empties trash cans.' },
};
// indoor exhibits: guests step inside for a look; each counts as one more exhibit for variety and crowds
export const HOUSES = {
  reptiles: { name:'Reptile house', upkeep:600, gift:4, visit:7, joy:14, says:['The snakes were amazing!', 'I saw a giant tortoise!', 'That lizard waved at me', 'Chameleons are so cool'] },
  koi:      { name:'Koi pond',      upkeep:120, gift:2, visit:4, joy:10, outdoor:true, says:['Look at the big orange one!', 'The fish came right up to me!', 'So peaceful here', 'I fed the koi!'] },
  aviary:   { name:'Aviary',        upkeep:500, gift:4, visit:7, joy:14, says:['A parrot said hello!', 'Look at the toucan’s beak!', 'The birds flew right over me!', 'So many colours!'] },
  insects:  { name:'Insect house',  upkeep:400, gift:3, visit:6, joy:12, says:['So many butterflies!', 'The stick insects are tiny!', 'I held a beetle!', 'Ants are so busy'] },
};
// what guests can buy: price paid by the guest, cost to you
export const SHOPS = {
  burger:   { sells:'a burger',    need:'hunger', serves:['hunger'], price:6,  cost:1.5, fill:60 },
  icecream: { sells:'an ice cream', need:'hunger', serves:['hunger'], price:4, cost:.8, fill:35, alsoThirst:15 },
  drinks:   { sells:'a soda',      need:'thirst', serves:['thirst'], price:3,  cost:.7, fill:65 },
  vending:  { sells:'a snack and a drink', need:'thirst', serves:['thirst', 'hunger'], price:3, cost:.9, fill:35, alsoHunger:25 },
  // a sit-down meal: fills guests up for a long while, rests their feet and cheers them up
  restaurant: { sells:'a meal', need:'hunger', serves:['hunger', 'thirst'], price:22, cost:6, fill:100, alsoThirst:80, energy:70, full:60, dine:5, joy:12 },
  gifts:    { sells:'a souvenir',  need:'gift',   serves:['gift'], price:12, cost:4, fill:0 },
  restroom: { sells:null,          need:'bladder', serves:['bladder'], price:0, cost:0, fill:100 },
};
