"use strict";
/* Reel Legends — species catalogue, fishing spots and gear definitions.
   depth: 0 = near shore … 1 = far, deep water. fight: how hard it pulls. */
const FISH_SPECIES = [
  { name:"Sunny Perch",     rarity:"Common",    pts:10,  w:[0.2,0.9],  depth:0.05, fight:0.25, body:"#f4b942", fin:"#e07b2a", belly:"#ffe3a3", size:0.8 },
  { name:"Bluegill",        rarity:"Common",    pts:12,  w:[0.2,0.8],  depth:0.10, fight:0.30, body:"#5b8dd9", fin:"#2f5aa8", belly:"#cfe3ff", size:0.75 },
  { name:"Silver Dace",     rarity:"Common",    pts:14,  w:[0.1,0.6],  depth:0.18, fight:0.38, body:"#c9d6df", fin:"#8fa9ba", belly:"#f4f9fb", size:0.7 },
  { name:"Rainbow Trout",   rarity:"Uncommon",  pts:30,  w:[0.6,2.4],  depth:0.32, fight:0.50, body:"#7fb069", fin:"#e76f51", belly:"#f6e8c8", size:1.0, stripe:"#e98bb0" },
  { name:"Golden Carp",     rarity:"Uncommon",  pts:36,  w:[1.0,4.0],  depth:0.40, fight:0.45, body:"#e9a13b", fin:"#c46a10", belly:"#ffd98a", size:1.1 },
  { name:"Midnight Catfish",rarity:"Uncommon",  pts:42,  w:[1.5,6.0],  depth:0.48, fight:0.60, body:"#4a5d7e", fin:"#2c3a54", belly:"#9fb2cc", size:1.25, whiskers:true },
  { name:"Crystal Koi",     rarity:"Rare",      pts:80,  w:[1.2,3.5],  depth:0.62, fight:0.62, body:"#fdf6ec", fin:"#e4572e", belly:"#ffffff", size:1.05, spots:"#e4572e" },
  { name:"Ember Pike",      rarity:"Rare",      pts:95,  w:[2.0,7.5],  depth:0.72, fight:0.78, body:"#b5442c", fin:"#7c2d1a", belly:"#f2c094", size:1.35, long:true },
  { name:"Moon Jellyfish",  rarity:"Rare",      pts:110, w:[0.5,1.8],  depth:0.78, fight:0.55, body:"#b8a9e8", fin:"#8f7fd6", belly:"#e6defc", size:1.0, jelly:true },
  { name:"Aurora Salmon",   rarity:"Epic",      pts:180, w:[3.0,9.0],  depth:0.86, fight:0.88, body:"#3aa99e", fin:"#7b5ea7", belly:"#d8f3ee", size:1.3, stripe:"#9be15d" },
  { name:"Gilded Sturgeon", rarity:"Epic",      pts:220, w:[6.0,18.0], depth:0.92, fight:0.95, body:"#8a7a4a", fin:"#5e5128", belly:"#e8d9a8", size:1.55, long:true },
  { name:"The Starwhale",   rarity:"Legendary", pts:500, w:[25,60],    depth:0.98, fight:1.00, body:"#2b4c8c", fin:"#ffd93d", belly:"#cfe0ff", size:1.9, stars:true },
];
const RARITY_COLOR = { Common:"#bfe3ff", Uncommon:"#8ff0b3", Rare:"#ffd93d", Epic:"#e0aaff", Legendary:"#ffb3d9" };
const RARITY_WEIGHT = { Common:1, Uncommon:0.55, Rare:0.30, Epic:0.16, Legendary:0.07 };

/* Three spots, three different lakes-within-the-lake:
   depthOffset shifts which species can bite, biteSpeed scales the wait,
   tint recolours the water so the choice is visible at a glance. */
const FISHING_SPOTS = [
  { name:"Sunny Shallows", depthOffset:-0.28, biteSpeed:0.72, tint:[70,190,170],
    blurb:"Warm, quick bites — perch & bluegill country." },
  { name:"Reed Bay",       depthOffset:0.00,  biteSpeed:1.00, tint:[52,140,168],
    blurb:"Balanced water. A bit of everything." },
  { name:"Deep Trench",    depthOffset:0.24,  biteSpeed:1.30, tint:[26,66,120],
    blurb:"Slow, dark, dangerous — legends live here." },
];

/* Gear shop: earnings from the catch log buy real mechanical edges. */
const GEAR = {
  rod:  { icon:"🎣", name:"Carbon Rod",    desc:"Casts reach deeper, rarer water",
          costs:[40,90,180] },
  bait: { icon:"🪱", name:"Glow Bait",     desc:"Fish bite noticeably sooner",
          costs:[30,70,140] },
  line: { icon:"🧵", name:"Braided Line",  desc:"Wider safe tension, slower to fray",
          costs:[35,80,160] },
};

/* Pick a species for a cast that landed at the given effective depth.
   Species near that depth are favoured; rarity taxes the rest. */
function rollFishSpecies(depth){
  const pool = FISH_SPECIES.filter(f => depth >= f.depth - 0.12);
  const weights = pool.map(f => {
    const closeness = 1 - Math.abs(depth - f.depth);
    return Math.pow(closeness, 2.2) * RARITY_WEIGHT[f.rarity] + 0.004;
  });
  let r = Math.random() * weights.reduce((a,b) => a+b, 0), pick = pool[0];
  for (let i=0;i<pool.length;i++){ r -= weights[i]; if (r <= 0){ pick = pool[i]; break; } }
  const kg = pick.w[0] + Math.random() * (pick.w[1] - pick.w[0]);
  return Object.assign({}, pick, { kg, seed: Math.random() * 6.28 });
}
