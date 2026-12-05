import * as THREE from 'three';

export const palette = {
  plaster: '#f2ece1',      // Traditional Yemeni whitewashed gypsum (Guss) interior walls
  mudBrick: '#a47e58',     // Earthen mud-adobe masonry & slab edges
  wainscot: '#c9b092',     // Lower warm sandstone trim
  trim: '#faf6ee',         // Bright carved gypsum trim & arches
  oak: '#b88252',
  oakDark: '#7d502e',
  walnut: '#54331f',
  ebony: '#2b2420',
  sage: '#7d9278',
  cream: '#f3eadb',
  terracotta: '#b86243',
  crimson: '#9c2d30',
  indigo: '#2e4a63',
  slate: '#4d6679',
  denim: '#4b6880',
  charcoal: '#3b4148',
  brass: '#cfa65c',
  copper: '#b87048',
  clay: '#a86040',
  white: '#f8f5ee',
  leaf: '#4c7a47',
  leafDark: '#305437',
  pot: '#b5694a',
  linen: '#ede1cf',
  sheet: '#f9f7f2',
  blanket: '#b65b41',
  shade: '#f6e8cc',
  shoe: '#2b2624',
  glass: '#c8e2ea',
  rubyGlass: '#c43b3b',
  amberGlass: '#e09b2d',
  emeraldGlass: '#2e946e',
  cobaltGlass: '#3264ad',
  straw: '#d8bc82',
  stone: '#665e55',
} as const;

function standard(color: string, roughness: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, ...extra });
}

function createTapestryTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Rich crimson Yemeni kilim/majlis tapestry base
  ctx.fillStyle = '#992c30';
  ctx.fillRect(0, 0, 256, 256);

  // Stripes & woven geometric bands
  const bands = [
    { y: 12, h: 18, color: '#27445c' },
    { y: 42, h: 10, color: '#d8a348' },
    { y: 120, h: 24, color: '#27445c' },
    { y: 204, h: 10, color: '#d8a348' },
    { y: 226, h: 18, color: '#27445c' },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.color;
    ctx.fillRect(0, b.y, 256, b.h);
  }

  // Traditional diamond & zig-zag embroidery motifs
  for (let row = 0; row < 4; row++) {
    const cy = 76 + row * 36;
    for (let x = 16; x < 256; x += 32) {
      ctx.fillStyle = row % 2 === 0 ? '#f3eadb' : '#e0a947';
      ctx.beginPath();
      ctx.moveTo(x, cy - 10);
      ctx.lineTo(x + 11, cy);
      ctx.lineTo(x, cy + 10);
      ctx.lineTo(x - 11, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#2d7a64';
      ctx.beginPath();
      ctx.arc(x, cy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const tapestryTex = createTapestryTexture();

export const mat = {
  plaster: standard(palette.plaster, 0.94),
  mudBrick: standard(palette.mudBrick, 0.95),
  wainscot: standard(palette.wainscot, 0.9),
  trim: standard(palette.trim, 0.65),
  oakFloor: standard(palette.oak, 0.75),
  oak: standard(palette.oak, 0.65),
  oakDark: standard(palette.oakDark, 0.65),
  walnut: standard(palette.walnut, 0.58),
  ebony: standard(palette.ebony, 0.5),
  sage: standard(palette.sage, 0.92),
  cream: standard(palette.cream, 0.92),
  fabricTerracotta: standard(palette.terracotta, 0.92),
  crimson: standard(palette.crimson, 0.92),
  indigo: standard(palette.indigo, 0.92),
  slate: standard(palette.slate, 0.92),
  denim: standard(palette.denim, 0.92),
  charcoal: standard(palette.charcoal, 0.65),
  brass: standard(palette.brass, 0.35, { metalness: 0.7 }),
  copper: standard(palette.copper, 0.38, { metalness: 0.65 }),
  clay: standard(palette.clay, 0.88),
  straw: standard(palette.straw, 0.9),
  stone: standard(palette.stone, 0.9),
  white: standard(palette.white, 0.7),
  leaf: standard(palette.leaf, 0.85),
  leafDark: standard(palette.leafDark, 0.85),
  pot: standard(palette.pot, 0.8),
  linen: standard(palette.linen, 0.95),
  sheet: standard(palette.sheet, 0.95),
  blanket: standard(palette.blanket, 0.92),
  majlisTapestry: new THREE.MeshStandardMaterial({ map: tapestryTex, roughness: 0.92 }),
  shade: new THREE.MeshStandardMaterial({
    color: palette.shade,
    roughness: 0.9,
    emissive: '#ffd591',
    emissiveIntensity: 0.45,
    side: THREE.DoubleSide,
  }),
  glass: new THREE.MeshStandardMaterial({
    color: palette.glass,
    roughness: 0.1,
    metalness: 0,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  }),
  rubyGlass: new THREE.MeshStandardMaterial({
    color: palette.rubyGlass,
    emissive: palette.rubyGlass,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    transparent: true,
    opacity: 0.88,
  }),
  amberGlass: new THREE.MeshStandardMaterial({
    color: palette.amberGlass,
    emissive: palette.amberGlass,
    emissiveIntensity: 0.38,
    roughness: 0.2,
    transparent: true,
    opacity: 0.88,
  }),
  emeraldGlass: new THREE.MeshStandardMaterial({
    color: palette.emeraldGlass,
    emissive: palette.emeraldGlass,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    transparent: true,
    opacity: 0.88,
  }),
  cobaltGlass: new THREE.MeshStandardMaterial({
    color: palette.cobaltGlass,
    emissive: palette.cobaltGlass,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    transparent: true,
    opacity: 0.88,
  }),
  screen: new THREE.MeshStandardMaterial({
    color: '#111418',
    roughness: 0.25,
    emissive: '#1f3142',
    emissiveIntensity: 0.5,
  }),
  shoe: standard(palette.shoe, 0.6),
};

export const geo = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 14),
  sphere: new THREE.SphereGeometry(1, 14, 10),
  plane: new THREE.PlaneGeometry(1, 1),
  circle: new THREE.CircleGeometry(1, 16),
};
