import type { ReactNode } from 'react';
import { BedsideTable, Bed } from '@/game/scene/furniture/Bedroom';
import { DiningChair, OfficeChair, Sofa } from '@/game/scene/furniture/Seating';
import { Artwork, FloorLamp, Plant, Rug, Window } from '@/game/scene/furniture/Decor';
import { CoffeeTable, DiningTable, Desk } from '@/game/scene/furniture/Tables';
import { Bookshelf, KitchenCounter, Mashrabiya, Sideboard, TvCabinet, WallShelf, WashVanity } from '@/game/scene/furniture/Storage';
import type { FurnitureItem } from '@/game/types';

function renderFurniture(item: FurnitureItem): ReactNode {
  switch (item.type) {
    case 'sofa':
      return <Sofa />;
    case 'chair':
      return <DiningChair />;
    case 'officeChair':
      return <OfficeChair />;
    case 'bed':
      return <Bed />;
    case 'bedsideTable':
      return <BedsideTable lit={item.lit} />;
    case 'coffeeTable':
      return <CoffeeTable />;
    case 'diningTable':
      return <DiningTable />;
    case 'desk':
      return <Desk />;
    case 'tvCabinet':
      return <TvCabinet />;
    case 'sideboard':
      return <Sideboard />;
    case 'bookshelf':
      return <Bookshelf />;
    case 'wallShelf':
      return <WallShelf />;
    case 'plant':
      return <Plant id={item.id} scale={item.scale} />;
    case 'floorLamp':
      return <FloorLamp />;
    case 'rug':
      return <Rug size={item.size ?? [1, 1]} />;
    case 'artwork':
      return <Artwork size={item.size ?? [1, 1]} variant={item.id === 'art_living' ? 'sunset' : 'botanical'} />;
    case 'window':
      return <Window size={item.size ?? [1, 1]} />;
    case 'kitchenCounter':
      return <KitchenCounter />;
    case 'washVanity':
      return <WashVanity />;
    case 'mashrabiya':
      return <Mashrabiya />;
  }
}

function lampLightPosition(item: FurnitureItem): [number, number, number] | null {
  if (!item.lit) return null;
  if (item.type === 'floorLamp') return [0, 1.5, 0];
  if (item.type === 'bedsideTable') return [0, 1.0, 0];
  return null;
}

export function FurnitureModel({ item }: { item: FurnitureItem }) {
  const lightAt = lampLightPosition(item);
  return (
    <group position={item.position} rotation={[0, item.rotationY, 0]}>
      {renderFurniture(item)}
      {lightAt && <pointLight position={lightAt} color="#ffd9a0" intensity={3} distance={7} decay={2} />}
    </group>
  );
}
