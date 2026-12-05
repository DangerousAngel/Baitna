import type { Material } from 'three';
import { geo } from '@/game/scene/materials';

type Vec3 = [number, number, number];

interface PartProps {
  position?: Vec3;
  rotation?: Vec3;
  material: Material;
  cast?: boolean;
  receive?: boolean;
}

interface BoxProps extends PartProps {
  size: Vec3;
}

export function Box({ size, position = [0, 0, 0], rotation = [0, 0, 0], material, cast = true, receive = false }: BoxProps) {
  return (
    <mesh
      geometry={geo.box}
      material={material}
      position={position}
      rotation={rotation}
      scale={size}
      castShadow={cast}
      receiveShadow={receive}
    />
  );
}

interface RoundedProps extends BoxProps {
  radius?: number;
}

/**
 * Lightweight minimalist block primitive sharing geo.box to avoid per-part geometry allocations.
 */
export function Rounded({ size, position = [0, 0, 0], rotation = [0, 0, 0], material, cast = true, receive = false }: RoundedProps) {
  return (
    <mesh
      geometry={geo.box}
      material={material}
      position={position}
      rotation={rotation}
      scale={size}
      castShadow={cast}
      receiveShadow={receive}
    />
  );
}

interface CylinderProps extends PartProps {
  radius: number;
  height: number;
}

export function Cylinder({ radius, height, position = [0, 0, 0], rotation = [0, 0, 0], material, cast = true, receive = false }: CylinderProps) {
  return (
    <mesh
      geometry={geo.cylinder}
      material={material}
      position={position}
      rotation={rotation}
      scale={[radius, height, radius]}
      castShadow={cast}
      receiveShadow={receive}
    />
  );
}

interface BallProps extends PartProps {
  radius: number;
  scale?: Vec3;
}

export function Ball({ radius, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1], material, cast = true }: BallProps) {
  return (
    <mesh
      geometry={geo.sphere}
      material={material}
      position={position}
      rotation={rotation}
      scale={[radius * scale[0], radius * scale[1], radius * scale[2]]}
      castShadow={cast}
    />
  );
}
