import type { FurnitureItem, InteriorWall } from '@/game/types';

export const ROOM = {
  width: 24,
  depth: 18,
  floorHeight: 4.0,
  wallHeight: 8.0,
  wallThickness: 0.28,
  slabThickness: 0.2,
} as const;

export const STAIRCASE = {
  minX: -1.4,
  maxX: 1.4,
  bottomZ: 1.5,
  topZ: -4.5,
  rise: 4.0,
  steps: 16,
} as const;

export const SPAWN = { x: 0, z: 5.8, yaw: Math.PI } as const;

/**
 * Interior partition walls dividing both floors into distinct Yemeni rooms
 * with arched wooden plank doors and carved white gypsum (Guss) archways.
 */
export const INTERIOR_WALLS: InteriorWall[] = [
  // Floor 1 Partitions
  { id: 'f1_majlis_east', floor: 1, from: [-2.8, -9.0], to: [-2.8, 0.8], doorAt: 0.8, doorWidth: 1.7, hasDoor: true },
  { id: 'f1_dining_east', floor: 1, from: [-2.8, 0.8], to: [-2.8, 9.0], doorAt: 0.49, doorWidth: 1.7, hasDoor: true },
  { id: 'f1_left_cross', floor: 1, from: [-12.0, 0.8], to: [-2.8, 0.8], doorAt: 0.54, doorWidth: 2.0, hasDoor: false },
  { id: 'f1_guest_west', floor: 1, from: [2.8, -9.0], to: [2.8, 0.8], doorAt: 0.61, doorWidth: 1.7, hasDoor: true },
  { id: 'f1_wash_west', floor: 1, from: [2.8, 0.8], to: [2.8, 9.0], doorAt: 0.49, doorWidth: 1.7, hasDoor: true },
  { id: 'f1_right_cross', floor: 1, from: [2.8, 0.8], to: [12.0, 0.8], doorAt: 0.35, doorWidth: 1.6, hasDoor: true },

  // Floor 2 Partitions
  { id: 'f2_mafraj_east_n', floor: 2, from: [-2.8, -9.0], to: [-2.8, 0.6], doorAt: 0.31, doorWidth: 2.2, hasDoor: false },
  { id: 'f2_mafraj_east_s', floor: 2, from: [-2.8, 0.6], to: [-2.8, 9.0], doorAt: 0.48, doorWidth: 1.7, hasDoor: true },
  { id: 'f2_master_west', floor: 2, from: [2.8, -9.0], to: [2.8, 0.6], doorAt: 0.31, doorWidth: 1.7, hasDoor: true },
  { id: 'f2_study_west', floor: 2, from: [2.8, 0.6], to: [2.8, 9.0], doorAt: 0.48, doorWidth: 1.7, hasDoor: true },
  { id: 'f2_right_cross', floor: 2, from: [2.8, 0.6], to: [12.0, 0.6], doorAt: 0.45, doorWidth: 1.7, hasDoor: true },
];

const HALF_PI = Math.PI / 2;
const F2 = ROOM.floorHeight;

// Local conventions: every piece faces +Z in its own frame. Seated guests face +Z.
// Interaction points are local offsets, rotated by rotationY into world space.
export const FURNITURE: FurnitureItem[] = [
  // ============================================================================
  // FLOOR 1 (y = 0) — Grand Foyer, Majlis, Kitchen & Dining, Guest Bed, Washroom
  // ============================================================================

  // Grand Entrance Foyer (Al-Dehliz)
  { id: 'rug_foyer', type: 'rug', name: 'Foyer kilim', floor: 1, position: [0, 0, 5.2], rotationY: 0, size: [4.0, 3.8] },
  { id: 'lamp_foyer_l', type: 'floorLamp', name: 'Entrance Fanous', floor: 1, position: [-2.1, 0, 7.8], rotationY: 0, lit: true, collider: { halfX: 0.22, halfZ: 0.22 } },
  { id: 'lamp_foyer_r', type: 'floorLamp', name: 'Entrance Fanous', floor: 1, position: [2.1, 0, 7.8], rotationY: 0, lit: false, collider: { halfX: 0.22, halfZ: 0.22 } },
  { id: 'plant_foyer_l', type: 'plant', name: 'Olive plant', floor: 1, position: [-2.1, 0, 2.8], rotationY: 0, scale: 1.05, collider: { halfX: 0.35, halfZ: 0.35 } },
  { id: 'plant_foyer_r', type: 'plant', name: 'Olive plant', floor: 1, position: [2.1, 0, 2.8], rotationY: 0, scale: 1.05, collider: { halfX: 0.35, halfZ: 0.35 } },

  // Al-Majlis (Ground Left-Back Room)
  { id: 'rug_living', type: 'rug', name: 'Majlis kilim rug', floor: 1, position: [-7.4, 0, -4.6], rotationY: 0, size: [6.2, 4.8] },
  {
    id: 'sofa_01',
    type: 'sofa',
    name: 'West Majlis',
    floor: 1,
    position: [-11.35, 0, -4.6],
    rotationY: HALF_PI,
    collider: { halfX: 1.32, halfZ: 0.52 },
    interaction: {
      kind: 'sit',
      radius: 1.8,
      height: 0.22,
      entry: [0, 1.15],
      anchor: [0, 0.08],
      exit: [0, 1.25],
      exitYawOffset: 0,
    },
  },
  {
    id: 'sofa_02',
    type: 'sofa',
    name: 'North Majlis',
    floor: 1,
    position: [-7.4, 0, -8.35],
    rotationY: 0,
    collider: { halfX: 1.32, halfZ: 0.52 },
    interaction: {
      kind: 'sit',
      radius: 1.8,
      height: 0.22,
      entry: [0, 1.15],
      anchor: [0, 0.08],
      exit: [0, 1.25],
      exitYawOffset: 0,
    },
  },
  {
    id: 'sofa_03',
    type: 'sofa',
    name: 'East Majlis',
    floor: 1,
    position: [-3.55, 0, -5.2],
    rotationY: -HALF_PI,
    collider: { halfX: 1.32, halfZ: 0.52 },
    interaction: {
      kind: 'sit',
      radius: 1.8,
      height: 0.22,
      entry: [0, 1.15],
      anchor: [0, 0.08],
      exit: [0, 1.25],
      exitYawOffset: 0,
    },
  },
  { id: 'coffee_01', type: 'coffeeTable', name: "Siniya & Mada'a", floor: 1, position: [-7.4, 0, -4.6], rotationY: 0, collider: { halfX: 0.62, halfZ: 0.38 } },
  { id: 'lamp_floor', type: 'floorLamp', name: 'Brass Fanous', floor: 1, position: [-11.2, 0, -8.2], rotationY: 0, lit: true, collider: { halfX: 0.22, halfZ: 0.22 } },
  { id: 'plant_living', type: 'plant', name: 'Olive plant', floor: 1, position: [-11.2, 0, -0.6], rotationY: 0, scale: 1.1, collider: { halfX: 0.35, halfZ: 0.35 } },
  { id: 'window_back_1', type: 'window', name: 'Qamariya window', floor: 1, position: [-7.4, 2.0, -8.95], rotationY: 0, size: [2.4, 1.9] },
  { id: 'window_left_1', type: 'window', name: 'Qamariya window', floor: 1, position: [-11.95, 2.0, -4.6], rotationY: HALF_PI, size: [2.2, 1.9] },
  { id: 'art_living', type: 'artwork', name: "Sana'ani print", floor: 1, position: [-11.95, 2.0, -0.8], rotationY: HALF_PI, size: [1.0, 0.72] },

  // Al-Matbakh & Feast Dining Room (Ground Left-Front Room)
  { id: 'kitchen_01', type: 'kitchenCounter', name: 'Stone hearth & kitchen', floor: 1, position: [-11.45, 0, 4.2], rotationY: HALF_PI, collider: { halfX: 1.15, halfZ: 0.4 } },
  { id: 'kitchen_02', type: 'sideboard', name: 'Spice sideboard', floor: 1, position: [-11.45, 0, 7.0], rotationY: HALF_PI, collider: { halfX: 0.82, halfZ: 0.26 } },
  { id: 'plant_entry', type: 'plant', name: 'Herb pot', floor: 1, position: [-11.2, 0, 8.3], rotationY: 0, scale: 1.0, collider: { halfX: 0.35, halfZ: 0.35 } },
  { id: 'dining_table', type: 'diningTable', name: 'Feast table', floor: 1, position: [-6.6, 0, 5.2], rotationY: 0, collider: { halfX: 1.02, halfZ: 0.54 } },
  ...[
    { id: 'dining_chair_n', position: [-6.6, 0, 3.8] as [number, number, number], rotationY: 0 },
    { id: 'dining_chair_s', position: [-6.6, 0, 6.6] as [number, number, number], rotationY: Math.PI },
    { id: 'dining_chair_e', position: [-5.1, 0, 5.2] as [number, number, number], rotationY: -HALF_PI },
    { id: 'dining_chair_w', position: [-8.1, 0, 5.2] as [number, number, number], rotationY: HALF_PI },
  ].map<FurnitureItem>((chair) => ({
    id: chair.id,
    type: 'chair',
    name: 'Dining chair',
    floor: 1,
    position: chair.position,
    rotationY: chair.rotationY,
    collider: { halfX: 0.27, halfZ: 0.27 },
    interaction: {
      kind: 'sit',
      radius: 1.4,
      height: 0.46,
      entry: [1.0, 0],
      anchor: [0, 0],
      exit: [1.0, 0],
      exitYawOffset: HALF_PI,
    },
  })),

  // Guest Bedroom (Ground Right-Back Room)
  {
    id: 'bed_01',
    type: 'bed',
    name: 'Guest bed',
    floor: 1,
    position: [7.6, 0, -7.2],
    rotationY: 0,
    collider: { halfX: 1.0, halfZ: 1.35 },
    interaction: {
      kind: 'lie',
      radius: 2.0,
      height: 0.62,
      entry: [-1.6, -0.1],
      anchor: [0, -0.05],
      exit: [-1.5, -0.1],
      exitYawOffset: -HALF_PI,
    },
  },
  { id: 'bedside_left', type: 'bedsideTable', name: 'Bedside lantern', floor: 1, position: [5.0, 0, -8.0], rotationY: 0, lit: true, collider: { halfX: 0.3, halfZ: 0.3 } },
  { id: 'bedside_right', type: 'bedsideTable', name: 'Bedside table', floor: 1, position: [10.2, 0, -8.0], rotationY: 0, collider: { halfX: 0.3, halfZ: 0.3 } },
  { id: 'rug_bed', type: 'rug', name: 'Guest kilim', floor: 1, position: [7.6, 0, -3.4], rotationY: 0, size: [3.4, 2.2] },
  { id: 'window_back_2', type: 'window', name: 'Qamariya window', floor: 1, position: [7.6, 2.0, -8.95], rotationY: 0, size: [2.2, 1.9] },
  { id: 'window_right_1', type: 'window', name: 'Side Qamariya', floor: 1, position: [11.95, 2.0, -4.2], rotationY: -HALF_PI, size: [1.9, 1.9] },

  // Ground Washroom / Hammam (Ground Right-Front Room)
  { id: 'mashrabiya_01', type: 'mashrabiya', name: 'Mashrabiya screen', floor: 1, position: [8.4, 0, 4.8], rotationY: HALF_PI, collider: { halfX: 0.82, halfZ: 0.08 } },
  { id: 'wash_01', type: 'washVanity', name: 'Washbasin & mirror', floor: 1, position: [11.55, 0, 5.2], rotationY: -HALF_PI, collider: { halfX: 0.58, halfZ: 0.32 } },
  { id: 'plant_office', type: 'plant', name: 'Snake plant', floor: 1, position: [11.2, 0, 8.2], rotationY: 0, collider: { halfX: 0.35, halfZ: 0.35 } },
  { id: 'sideboard_guest', type: 'sideboard', name: 'Towel chest', floor: 1, position: [5.4, 0, 8.4], rotationY: Math.PI, collider: { halfX: 0.82, halfZ: 0.26 } },
  { id: 'window_front_l', type: 'window', name: 'Front Qamariya', floor: 1, position: [-6.6, 2.0, 8.95], rotationY: Math.PI, size: [2.2, 1.8] },
  { id: 'window_front_r', type: 'window', name: 'Front Qamariya', floor: 1, position: [7.6, 2.0, 8.95], rotationY: Math.PI, size: [2.0, 1.8] },

  // ============================================================================
  // FLOOR 2 (y = 4.0) — Al-Mafraj Panoramic Hall, Master Suite, Library/Study
  // ============================================================================

  // Upper Landing Rug
  { id: 'upper_landing_rug', type: 'rug', name: 'Landing kilim', floor: 2, position: [0, F2, -6.8], rotationY: 0, size: [4.0, 2.8] },

  // Al-Mafraj (Top-Floor Panoramic Yemeni Gathering Hall — Left Room)
  { id: 'rug_mafraj', type: 'rug', name: 'Mafraj royal kilim', floor: 2, position: [-7.4, F2, -0.4], rotationY: 0, size: [6.4, 8.6] },
  {
    id: 'mafraj_sofa_w',
    type: 'sofa',
    name: 'Mafraj Majlis',
    floor: 2,
    position: [-11.35, F2, -2.6],
    rotationY: HALF_PI,
    collider: { halfX: 1.32, halfZ: 0.52 },
    interaction: {
      kind: 'sit',
      radius: 1.8,
      height: 0.22,
      entry: [0, 1.15],
      anchor: [0, 0.08],
      exit: [0, 1.25],
      exitYawOffset: 0,
    },
  },
  {
    id: 'mafraj_sofa_w2',
    type: 'sofa',
    name: 'Mafraj Majlis',
    floor: 2,
    position: [-11.35, F2, 2.4],
    rotationY: HALF_PI,
    collider: { halfX: 1.32, halfZ: 0.52 },
    interaction: {
      kind: 'sit',
      radius: 1.8,
      height: 0.22,
      entry: [0, 1.15],
      anchor: [0, 0.08],
      exit: [0, 1.25],
      exitYawOffset: 0,
    },
  },
  {
    id: 'mafraj_sofa_n',
    type: 'sofa',
    name: 'Mafraj Majlis',
    floor: 2,
    position: [-7.4, F2, -8.35],
    rotationY: 0,
    collider: { halfX: 1.32, halfZ: 0.52 },
    interaction: {
      kind: 'sit',
      radius: 1.8,
      height: 0.22,
      entry: [0, 1.15],
      anchor: [0, 0.08],
      exit: [0, 1.25],
      exitYawOffset: 0,
    },
  },
  {
    id: 'mafraj_sofa_s',
    type: 'sofa',
    name: 'Mafraj Majlis',
    floor: 2,
    position: [-7.4, F2, 8.15],
    rotationY: Math.PI,
    collider: { halfX: 1.32, halfZ: 0.52 },
    interaction: {
      kind: 'sit',
      radius: 1.8,
      height: 0.22,
      entry: [0, 1.15],
      anchor: [0, 0.08],
      exit: [0, 1.25],
      exitYawOffset: 0,
    },
  },
  { id: 'mafraj_table_1', type: 'coffeeTable', name: "Mafraj Siniya & Mada'a", floor: 2, position: [-7.4, F2, -2.5], rotationY: 0, collider: { halfX: 0.62, halfZ: 0.38 } },
  { id: 'mafraj_table_2', type: 'coffeeTable', name: 'Tea Siniya', floor: 2, position: [-7.4, F2, 2.5], rotationY: 0, collider: { halfX: 0.62, halfZ: 0.38 } },
  { id: 'mafraj_tv', type: 'tvCabinet', name: 'Mafraj media', floor: 2, position: [-3.4, F2, -1.6], rotationY: -HALF_PI, collider: { halfX: 0.9, halfZ: 0.25 } },
  { id: 'mafraj_lamp_1', type: 'floorLamp', name: 'Brass Fanous', floor: 2, position: [-11.2, F2, -8.2], rotationY: 0, lit: true, collider: { halfX: 0.22, halfZ: 0.22 } },
  { id: 'mafraj_lamp_2', type: 'floorLamp', name: 'Brass Fanous', floor: 2, position: [-11.2, F2, 8.2], rotationY: 0, lit: false, collider: { halfX: 0.22, halfZ: 0.22 } },
  { id: 'mafraj_win_n', type: 'window', name: 'Grand Qamariya', floor: 2, position: [-7.4, F2 + 2.0, -8.95], rotationY: 0, size: [2.8, 2.0] },
  { id: 'mafraj_win_w1', type: 'window', name: 'Grand Qamariya', floor: 2, position: [-11.95, F2 + 2.0, -3.0], rotationY: HALF_PI, size: [2.4, 2.0] },
  { id: 'mafraj_win_w2', type: 'window', name: 'Grand Qamariya', floor: 2, position: [-11.95, F2 + 2.0, 3.0], rotationY: HALF_PI, size: [2.4, 2.0] },

  // Master Bedroom Suite (Floor 2 Right-Back Room)
  {
    id: 'master_bed',
    type: 'bed',
    name: 'Master bed',
    floor: 2,
    position: [7.6, F2, -7.2],
    rotationY: 0,
    collider: { halfX: 1.0, halfZ: 1.35 },
    interaction: {
      kind: 'lie',
      radius: 2.0,
      height: 0.62,
      entry: [-1.6, -0.1],
      anchor: [0, -0.05],
      exit: [-1.5, -0.1],
      exitYawOffset: -HALF_PI,
    },
  },
  { id: 'master_side_l', type: 'bedsideTable', name: 'Master lantern', floor: 2, position: [5.0, F2, -8.0], rotationY: 0, lit: true, collider: { halfX: 0.3, halfZ: 0.3 } },
  { id: 'master_side_r', type: 'bedsideTable', name: 'Bedside table', floor: 2, position: [10.2, F2, -8.0], rotationY: 0, collider: { halfX: 0.3, halfZ: 0.3 } },
  { id: 'master_rug', type: 'rug', name: 'Master kilim', floor: 2, position: [7.6, F2, -3.2], rotationY: 0, size: [3.8, 2.6] },
  { id: 'master_win_n', type: 'window', name: 'Qamariya window', floor: 2, position: [7.6, F2 + 2.0, -8.95], rotationY: 0, size: [2.4, 1.9] },
  { id: 'master_art', type: 'artwork', name: 'Botanical print', floor: 2, position: [11.95, F2 + 2.0, -4.5], rotationY: -HALF_PI, size: [1.2, 0.8] },

  // Al-Maktab / Library & Study (Floor 2 Right-Front Room)
  { id: 'study_rug', type: 'rug', name: 'Study kilim', floor: 2, position: [7.6, F2, 5.0], rotationY: 0, size: [4.8, 4.4] },
  { id: 'desk_01', type: 'desk', name: 'Writing desk', floor: 2, position: [10.8, F2, 4.2], rotationY: -HALF_PI, collider: { halfX: 0.75, halfZ: 0.36 } },
  {
    id: 'desk_chair',
    type: 'officeChair',
    name: 'Study chair',
    floor: 2,
    position: [9.4, F2, 4.2],
    rotationY: HALF_PI,
    collider: { halfX: 0.28, halfZ: 0.28 },
    interaction: {
      kind: 'sit',
      radius: 1.5,
      height: 0.5,
      entry: [1.0, 0],
      anchor: [0, 0],
      exit: [1.0, 0],
      exitYawOffset: HALF_PI,
    },
  },
  { id: 'bookshelf_01', type: 'bookshelf', name: 'Bookshelf', floor: 2, position: [11.4, F2, 1.8], rotationY: -HALF_PI, collider: { halfX: 0.42, halfZ: 0.24 } },
  { id: 'bookshelf_02', type: 'bookshelf', name: 'Bookshelf', floor: 2, position: [11.4, F2, 6.8], rotationY: -HALF_PI, collider: { halfX: 0.42, halfZ: 0.24 } },
  { id: 'study_win_r', type: 'window', name: 'Qamariya window', floor: 2, position: [11.95, F2 + 2.0, 4.2], rotationY: -HALF_PI, size: [2.2, 1.9] },
  { id: 'study_win_s', type: 'window', name: 'Front Qamariya', floor: 2, position: [7.4, F2 + 2.0, 8.95], rotationY: Math.PI, size: [2.2, 1.9] },
  { id: 'mafraj_win_s', type: 'window', name: 'Front Qamariya', floor: 2, position: [-7.4, F2 + 2.0, 8.95], rotationY: Math.PI, size: [2.4, 1.9] },
  { id: 'hall_win_s', type: 'window', name: 'Hall Qamariya', floor: 2, position: [0, F2 + 2.0, 8.95], rotationY: Math.PI, size: [2.0, 1.9] },
  { id: 'study_plant', type: 'plant', name: 'Olive plant', floor: 2, position: [4.6, F2, 8.0], rotationY: 0, scale: 1.05, collider: { halfX: 0.35, halfZ: 0.35 } },
];
