export type Vec2 = [number, number];

export type FurnitureType =
  | 'sofa'
  | 'chair'
  | 'officeChair'
  | 'bed'
  | 'coffeeTable'
  | 'diningTable'
  | 'desk'
  | 'tvCabinet'
  | 'bedsideTable'
  | 'sideboard'
  | 'bookshelf'
  | 'plant'
  | 'floorLamp'
  | 'rug'
  | 'artwork'
  | 'window'
  | 'wallShelf'
  | 'kitchenCounter'
  | 'washVanity'
  | 'mashrabiya';

export interface SeatInteraction {
  kind: 'sit' | 'lie';
  radius: number;
  height: number;
  entry: Vec2;
  anchor: Vec2;
  exit: Vec2;
  exitYawOffset: number;
}

export interface FurnitureItem {
  id: string;
  type: FurnitureType;
  name: string;
  floor?: 1 | 2;
  position: [number, number, number];
  rotationY: number;
  scale?: number;
  size?: [number, number];
  lit?: boolean;
  collider?: { halfX: number; halfZ: number };
  interaction?: SeatInteraction;
}

export interface InteriorWall {
  id: string;
  floor: 1 | 2;
  from: Vec2;
  to: Vec2;
  doorAt?: number;      // normalized position 0..1 along wall
  doorWidth?: number;   // default 1.7m
  hasDoor?: boolean;    // true = swinging wooden plank door, false = open carved archway
}

export interface SavedPlayerState {
  x: number;
  z: number;
  rotation: number;
}
