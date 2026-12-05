import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SimState } from '@/game/character/characterState';
import { Box, Cylinder } from '@/game/scene/Primitives';
import { mat } from '@/game/scene/materials';
import { INTERIOR_WALLS, ROOM, STAIRCASE } from '@/game/config/roomLayout';
import type { InteriorWall } from '@/game/types';

const HALF_W = ROOM.width / 2;
const HALF_D = ROOM.depth / 2;
const T = ROOM.wallThickness;
const FH = ROOM.floorHeight;
const WAINSCOT = 0.85;
const PARTITION_H = 3.35;
const DOOR_H = 2.35;

function createCobbleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Dark earthy mortar base
  ctx.fillStyle = '#4c453e';
  ctx.fillRect(0, 0, 256, 256);

  const tones = ['#736c63', '#666057', '#7f7468', '#5c554e', '#887b6d'];
  const rows = 6;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 5 : 6;
    const colW = 256 / cols;
    const offset = r % 2 === 0 ? 0 : colW * 0.4;
    for (let c = -1; c <= cols; c++) {
      const idx = Math.abs((r * 7 + c * 13) % tones.length);
      ctx.fillStyle = tones[idx];
      ctx.beginPath();
      ctx.roundRect(c * colW + offset + 3, r * rowH + 3, colW - 6, rowH - 6, 8);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5.5, 4.2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createMudTileTexture(repeatX: number, repeatZ: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#d3b896';
  ctx.fillRect(0, 0, 256, 256);

  const tile = 64;
  for (let y = 0; y < 256; y += tile) {
    for (let x = 0; x < 256; x += tile) {
      const checker = (x / tile + y / tile) % 2 === 0;
      ctx.fillStyle = checker ? '#d6bc9a' : '#c9ac87';
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
    }
  }

  ctx.strokeStyle = 'rgba(110, 80, 52, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += tile) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatZ);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Recessed whitewashed Taka wall niche holding decorative books and brass vessel.
 */
function WallNiche({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* White Guss frame around recessed dark-shadowed niche */}
      <Box size={[0.78, 1.05, 0.06]} position={[0, 0, 0.02]} material={mat.trim} />
      <Box size={[0.62, 0.88, 0.04]} position={[0, -0.02, 0.04]} material={mat.mudBrick} />
      {/* Wooden inner shelf */}
      <Box size={[0.62, 0.04, 0.14]} position={[0, -0.06, 0.07]} material={mat.walnut} />
      {/* Books & brass pitcher */}
      <Box size={[0.08, 0.24, 0.1]} position={[-0.18, 0.08, 0.07]} material={mat.crimson} />
      <Box size={[0.08, 0.22, 0.1]} position={[-0.08, 0.07, 0.07]} material={mat.indigo} />
      <Cylinder radius={0.06} height={0.22} position={[0.16, -0.32, 0.07]} material={mat.brass} />
    </group>
  );
}

function StoryWalls({ baseY, isGroundFloor }: { baseY: number; isGroundFloor: boolean }) {
  const entranceDoorW = 2.2;
  const frontWingW = (ROOM.width - entranceDoorW) / 2;

  return (
    <group position={[0, baseY, 0]}>
      {/* Back (-Z), Left (-X), and Right (+X) whitewashed Guss plaster walls */}
      <Box size={[ROOM.width + 2 * T, FH, T]} position={[0, FH / 2, -HALF_D - T / 2]} material={mat.plaster} receive />
      <Box size={[T, FH, ROOM.depth]} position={[-HALF_W - T / 2, FH / 2, 0]} material={mat.plaster} receive />
      <Box size={[T, FH, ROOM.depth]} position={[HALF_W + T / 2, FH / 2, 0]} material={mat.plaster} receive />

      {/* Front (+Z) Wall — enclosing all 4 sides with no null space (cast={false} so warm light enters rooms) */}
      {isGroundFloor ? (
        <group>
          {/* Left & Right front wall wings around Grand Entrance Door */}
          <Box
            size={[frontWingW + T, FH, T]}
            position={[-HALF_W - T / 2 + (frontWingW + T) / 2, FH / 2, HALF_D + T / 2]}
            material={mat.plaster}
            receive
            cast={false}
          />
          <Box
            size={[frontWingW + T, FH, T]}
            position={[HALF_W + T / 2 - (frontWingW + T) / 2, FH / 2, HALF_D + T / 2]}
            material={mat.plaster}
            receive
            cast={false}
          />
          {/* Entrance door lintel & Grand Yemeni Double Wooden Door */}
          <Box size={[entranceDoorW, FH - 2.6, T]} position={[0, 2.6 + (FH - 2.6) / 2, HALF_D + T / 2]} material={mat.plaster} cast={false} />
          <Box size={[entranceDoorW + 0.3, 0.16, T + 0.08]} position={[0, 2.62, HALF_D + T / 2]} material={mat.trim} cast={false} />
          <Box size={[0.12, 2.6, T + 0.06]} position={[-entranceDoorW / 2 - 0.06, 1.3, HALF_D + T / 2]} material={mat.walnut} cast={false} />
          <Box size={[0.12, 2.6, T + 0.06]} position={[entranceDoorW / 2 + 0.06, 1.3, HALF_D + T / 2]} material={mat.walnut} cast={false} />
          <Box size={[entranceDoorW / 2 - 0.02, 2.54, 0.08]} position={[-entranceDoorW / 4, 1.27, HALF_D + 0.04]} material={mat.oakDark} cast={false} />
          <Box size={[entranceDoorW / 2 - 0.02, 2.54, 0.08]} position={[entranceDoorW / 4, 1.27, HALF_D + 0.04]} material={mat.oakDark} cast={false} />
          <Cylinder radius={0.055} height={0.12} position={[-0.14, 1.15, HALF_D - 0.01]} rotation={[Math.PI / 2, 0, 0]} material={mat.brass} cast={false} />
          <Cylinder radius={0.055} height={0.12} position={[0.14, 1.15, HALF_D - 0.01]} rotation={[Math.PI / 2, 0, 0]} material={mat.brass} cast={false} />

          {/* Front wall mud-brick wainscot flanking entrance */}
          <Box size={[frontWingW, WAINSCOT, 0.04]} position={[-HALF_W + frontWingW / 2, WAINSCOT / 2, HALF_D - 0.02]} material={mat.mudBrick} cast={false} />
          <Box size={[frontWingW, WAINSCOT, 0.04]} position={[HALF_W - frontWingW / 2, WAINSCOT / 2, HALF_D - 0.02]} material={mat.mudBrick} cast={false} />
        </group>
      ) : (
        <group>
          <Box size={[ROOM.width + 2 * T, FH, T]} position={[0, FH / 2, HALF_D + T / 2]} material={mat.plaster} receive cast={false} />
          <Box size={[ROOM.width, WAINSCOT, 0.04]} position={[0, WAINSCOT / 2, HALF_D - 0.02]} material={mat.mudBrick} cast={false} />
        </group>
      )}

      {/* Warm mud-adobe lower masonry base (Back, Left, Right) */}
      <Box size={[ROOM.width, WAINSCOT, 0.04]} position={[0, WAINSCOT / 2, -HALF_D + 0.02]} material={mat.mudBrick} />
      <Box size={[0.04, WAINSCOT, ROOM.depth]} position={[-HALF_W + 0.02, WAINSCOT / 2, 0]} material={mat.mudBrick} />
      <Box size={[0.04, WAINSCOT, ROOM.depth]} position={[HALF_W - 0.02, WAINSCOT / 2, 0]} material={mat.mudBrick} />

      {/* Carved white Guss frieze bands near ceiling on all 4 sides */}
      <Box size={[ROOM.width, 0.18, 0.06]} position={[0, FH - 0.16, -HALF_D + 0.03]} material={mat.trim} />
      <Box size={[ROOM.width, 0.18, 0.06]} position={[0, FH - 0.16, HALF_D - 0.03]} material={mat.trim} />
      <Box size={[0.06, 0.18, ROOM.depth]} position={[-HALF_W + 0.03, FH - 0.16, 0]} material={mat.trim} />
      <Box size={[0.06, 0.18, ROOM.depth]} position={[HALF_W - 0.03, FH - 0.16, 0]} material={mat.trim} />

      {/* Mud-adobe wall top masonry cap on all 4 sides */}
      <Box size={[ROOM.width + 2 * T, 0.12, T + 0.04]} position={[0, FH + 0.04, -HALF_D - T / 2]} material={mat.mudBrick} />
      <Box size={[ROOM.width + 2 * T, 0.12, T + 0.04]} position={[0, FH + 0.04, HALF_D + T / 2]} material={mat.mudBrick} />
      <Box size={[T + 0.04, 0.12, ROOM.depth]} position={[-HALF_W - T / 2, FH + 0.04, 0]} material={mat.mudBrick} />
      <Box size={[T + 0.04, 0.12, ROOM.depth]} position={[HALF_W + T / 2, FH + 0.04, 0]} material={mat.mudBrick} />

      {/* Decorative Yemeni Taka wall niches */}
      <WallNiche position={[-4.8, 1.85, -HALF_D + 0.01]} />
      <WallNiche position={[4.8, 1.85, -HALF_D + 0.01]} />
      <WallNiche position={[HALF_W - 0.01, 1.85, -7.2]} rotationY={-Math.PI / 2} />
      <WallNiche position={[-4.5, 1.85, HALF_D - 0.01]} rotationY={Math.PI} />
      <WallNiche position={[4.5, 1.85, HALF_D - 0.01]} rotationY={Math.PI} />

      {/* Exposed dark cedar ceiling beams (Saqf) */}
      {[-10, -7, -4, 4, 7, 10].map((x) => (
        <Box
          key={x}
          size={[0.18, 0.18, ROOM.depth]}
          position={[x, FH - 0.24, 0]}
          material={mat.walnut}
          cast={false}
        />
      ))}
    </group>
  );
}

/**
 * Traditional rustic Yemeni wooden plank door that smoothly swings open when a player approaches.
 */
function SwingingDoor({
  doorX,
  doorY,
  doorZ,
  angle,
  doorWidth,
  sim,
}: {
  doorX: number;
  doorY: number;
  doorZ: number;
  angle: number;
  doorWidth: number;
  sim: SimState;
}) {
  const pivotRef = useRef<THREE.Group>(null);
  const currentRot = useRef(0);
  const leafWidth = doorWidth - 0.12;

  useFrame((_, rawDt) => {
    const pivot = pivotRef.current;
    if (!pivot) return;
    const sameFloor = Math.abs(sim.y - doorY) < 1.8;
    const dist = Math.hypot(sim.x - doorX, sim.z - doorZ);
    const targetRot = sameFloor && dist < 2.1 ? 1.38 : 0;
    const blend = 1 - Math.exp(-8 * Math.min(rawDt, 0.05));
    currentRot.current += (targetRot - currentRot.current) * blend;
    pivot.rotation.y = currentRot.current;
  });

  return (
    <group position={[doorX, doorY, doorZ]} rotation={[0, angle, 0]}>
      {/* Hinge pivot on left jamb */}
      <group ref={pivotRef} position={[0, 0, -doorWidth / 2 + 0.06]}>
        {/* Wooden plank door leaf */}
        <Box size={[0.07, DOOR_H - 0.06, leafWidth]} position={[0, DOOR_H / 2, leafWidth / 2]} material={mat.oakDark} />
        {/* Horizontal cedar cross-braces */}
        <Box size={[0.09, 0.1, leafWidth - 0.06]} position={[0, 0.55, leafWidth / 2]} material={mat.walnut} />
        <Box size={[0.09, 0.1, leafWidth - 0.06]} position={[0, 1.75, leafWidth / 2]} material={mat.walnut} />
        {/* Brass ring handles on both faces */}
        <Cylinder radius={0.045} height={0.12} position={[0, 1.05, leafWidth - 0.16]} rotation={[0, 0, Math.PI / 2]} material={mat.brass} />
      </group>
    </group>
  );
}

function InteriorPartition({ wall, baseY, sim }: { wall: InteriorWall; baseY: number; sim: SimState }) {
  const dx = wall.to[0] - wall.from[0];
  const dz = wall.to[1] - wall.from[1];
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return null;

  const ux = dx / len;
  const uz = dz / len;
  const angle = Math.atan2(dx, dz);
  const thick = 0.22;

  if (wall.doorAt === undefined) {
    const midX = (wall.from[0] + wall.to[0]) / 2;
    const midZ = (wall.from[1] + wall.to[1]) / 2;
    return (
      <group position={[midX, baseY, midZ]} rotation={[0, angle, 0]}>
        <Box size={[thick, PARTITION_H, len]} position={[0, PARTITION_H / 2, 0]} material={mat.plaster} receive />
        <Box size={[thick + 0.04, 0.1, len]} position={[0, PARTITION_H + 0.05, 0]} material={mat.mudBrick} />
      </group>
    );
  }

  const doorCenterDist = wall.doorAt * len;
  const doorWidth = wall.doorWidth ?? 1.7;
  const halfDoor = doorWidth / 2;
  const seg1Len = Math.max(0, doorCenterDist - halfDoor);
  const seg2Start = Math.min(len, doorCenterDist + halfDoor);
  const seg2Len = Math.max(0, len - seg2Start);

  const doorX = wall.from[0] + ux * doorCenterDist;
  const doorZ = wall.from[1] + uz * doorCenterDist;
  const lintelH = PARTITION_H - DOOR_H;

  return (
    <group>
      {/* Wall segment 1 */}
      {seg1Len > 0.05 && (
        <group
          position={[wall.from[0] + ux * (seg1Len / 2), baseY, wall.from[1] + uz * (seg1Len / 2)]}
          rotation={[0, angle, 0]}
        >
          <Box size={[thick, PARTITION_H, seg1Len]} position={[0, PARTITION_H / 2, 0]} material={mat.plaster} receive />
          <Box size={[thick + 0.03, 0.55, seg1Len]} position={[0, 0.275, 0]} material={mat.mudBrick} />
          <Box size={[thick + 0.04, 0.1, seg1Len]} position={[0, PARTITION_H + 0.05, 0]} material={mat.mudBrick} />
        </group>
      )}

      {/* Wall segment 2 */}
      {seg2Len > 0.05 && (
        <group
          position={[wall.from[0] + ux * (seg2Start + seg2Len / 2), baseY, wall.from[1] + uz * (seg2Start + seg2Len / 2)]}
          rotation={[0, angle, 0]}
        >
          <Box size={[thick, PARTITION_H, seg2Len]} position={[0, PARTITION_H / 2, 0]} material={mat.plaster} receive />
          <Box size={[thick + 0.03, 0.55, seg2Len]} position={[0, 0.275, 0]} material={mat.mudBrick} />
          <Box size={[thick + 0.04, 0.1, seg2Len]} position={[0, PARTITION_H + 0.05, 0]} material={mat.mudBrick} />
        </group>
      )}

      {/* Lintel & Carved Guss Gypsum Arch Frame over doorway */}
      <group position={[doorX, baseY, doorZ]} rotation={[0, angle, 0]}>
        <Box size={[thick, lintelH, doorWidth]} position={[0, DOOR_H + lintelH / 2, 0]} material={mat.plaster} receive />
        <Box size={[thick + 0.04, 0.1, doorWidth]} position={[0, PARTITION_H + 0.05, 0]} material={mat.mudBrick} />
        {/* Carved white Guss arch trim & wooden jambs */}
        <Box size={[thick + 0.06, 0.14, doorWidth + 0.24]} position={[0, DOOR_H + 0.04, 0]} material={mat.trim} />
        <Box size={[thick + 0.05, DOOR_H, 0.09]} position={[0, DOOR_H / 2, -halfDoor + 0.045]} material={wall.hasDoor ? mat.walnut : mat.trim} />
        <Box size={[thick + 0.05, DOOR_H, 0.09]} position={[0, DOOR_H / 2, halfDoor - 0.045]} material={wall.hasDoor ? mat.walnut : mat.trim} />
      </group>

      {/* Swinging Wooden Plank Door */}
      {wall.hasDoor && (
        <SwingingDoor
          doorX={doorX}
          doorY={baseY}
          doorZ={doorZ}
          angle={angle}
          doorWidth={doorWidth}
          sim={sim}
        />
      )}
    </group>
  );
}

function YemeniStaircase() {
  const { minX, maxX, bottomZ, topZ, rise, steps } = STAIRCASE;
  const width = maxX - minX;
  const run = bottomZ - topZ;
  const stepDepth = run / steps;
  const stepRise = rise / steps;
  const railX = maxX + 0.1;
  const midZ = (bottomZ + topZ) / 2;
  const slopeAngle = Math.atan2(rise, run);
  const slopeLength = Math.hypot(run, rise);

  return (
    <group>
      {/* Rustic mud-adobe & carved stone steps */}
      {Array.from({ length: steps }, (_, i) => {
        const yCenter = stepRise * (i + 0.5);
        const zCenter = bottomZ - stepDepth * (i + 0.5);
        return (
          <group key={i}>
            <Box
              size={[width, stepRise, stepDepth + 0.02]}
              position={[0, yCenter, zCenter]}
              material={i % 2 === 0 ? mat.mudBrick : mat.wainscot}
              receive
            />
            {i > 1 && i % 3 === 0 && (
              <Box
                size={[width - 0.1, stepRise * i, stepDepth]}
                position={[0, (stepRise * i) / 2, zCenter]}
                material={mat.mudBrick}
                receive
              />
            )}
          </group>
        );
      })}

      {/* Side mud-brick walls & cedar handrails */}
      {[-railX, railX].map((x) => (
        <group key={x}>
          <Box size={[0.16, 1.6, run]} position={[x, 0.8, midZ]} material={mat.mudBrick} receive />
          <Box
            size={[0.1, 0.08, slopeLength + 0.2]}
            position={[x, rise / 2 + 0.88, midZ]}
            rotation={[slopeAngle, 0, 0]}
            material={mat.walnut}
          />
          <Box size={[0.18, 1.1, 0.18]} position={[x, 0.55, bottomZ + 0.05]} material={mat.walnut} />
          <Cylinder radius={0.07} height={0.14} position={[x, 1.18, bottomZ + 0.05]} material={mat.amberGlass} cast={false} />
          <Cylinder radius={0.09} height={0.04} position={[x, 1.26, bottomZ + 0.05]} material={mat.brass} />
        </group>
      ))}

      <Box size={[width, 2.2, 0.18]} position={[0, 1.1, topZ - 0.1]} material={mat.mudBrick} receive />
    </group>
  );
}

function SecondFloorSlab({ floorMat }: { floorMat: THREE.Material }) {
  const { minX, maxX, bottomZ, topZ } = STAIRCASE;
  const slabY = FH - ROOM.slabThickness / 2;
  const h = ROOM.slabThickness;
  const openW = maxX - minX + 0.12;
  const leftW = HALF_W - openW / 2;
  const rightW = HALF_W - openW / 2;
  const backD = bottomZ > topZ ? topZ - -HALF_D : 0;
  const frontD = HALF_D - bottomZ;

  return (
    <group>
      {/* Earthen mud-brick slab framing (cast={false} so Floor 1 stays sunlit) */}
      <Box size={[leftW, h, ROOM.depth]} position={[-HALF_W + leftW / 2, slabY, 0]} material={mat.mudBrick} receive cast={false} />
      <Box size={[rightW, h, ROOM.depth]} position={[HALF_W - rightW / 2, slabY, 0]} material={mat.mudBrick} receive cast={false} />
      <Box size={[openW, h, backD]} position={[0, slabY, -HALF_D + backD / 2]} material={mat.mudBrick} receive cast={false} />
      <Box size={[openW, h, frontD]} position={[0, slabY, bottomZ + frontD / 2]} material={mat.mudBrick} receive cast={false} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-HALF_W + leftW / 2, FH + 0.004, 0]} receiveShadow material={floorMat}>
        <planeGeometry args={[leftW, ROOM.depth]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[HALF_W - rightW / 2, FH + 0.004, 0]} receiveShadow material={floorMat}>
        <planeGeometry args={[rightW, ROOM.depth]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FH + 0.004, -HALF_D + backD / 2]} receiveShadow material={floorMat}>
        <planeGeometry args={[openW, backD]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FH + 0.004, bottomZ + frontD / 2]} receiveShadow material={floorMat}>
        <planeGeometry args={[openW, frontD]} />
      </mesh>

      {/* Carved cedar balustrade railings around stairwell opening on Floor 2 */}
      {[-openW / 2, openW / 2].map((x) => (
        <group key={x} position={[x, FH, (topZ + bottomZ) / 2]}>
          <Box size={[0.08, 0.85, bottomZ - topZ]} position={[0, 0.425, 0]} material={mat.walnut} />
          <Box size={[0.12, 0.08, bottomZ - topZ + 0.12]} position={[0, 0.88, 0]} material={mat.oakDark} />
        </group>
      ))}
      <group position={[0, FH, bottomZ + 0.04]}>
        <Box size={[openW + 0.1, 0.85, 0.08]} position={[0, 0.425, 0]} material={mat.walnut} />
        <Box size={[openW + 0.16, 0.08, 0.12]} position={[0, 0.88, 0]} material={mat.oakDark} />
      </group>
    </group>
  );
}

export function RoomShell({
  shadowMapSize,
  currentFloor,
  sim,
}: {
  shadowMapSize: number;
  currentFloor: 1 | 2;
  sim: SimState;
}) {
  const floor1Material = useMemo(() => {
    const tex = createCobbleTexture();
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88 });
  }, []);

  const floor2Material = useMemo(() => {
    const tex = createMudTileTexture(3, 4.5);
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
  }, []);

  useEffect(() => {
    return () => {
      floor1Material.map?.dispose();
      floor1Material.dispose();
      floor2Material.map?.dispose();
      floor2Material.dispose();
    };
  }, [floor1Material, floor2Material]);

  return (
    <group>
      {/* Exterior warm Yemeni sand/stone courtyard ground so no void appears outside */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} material={mat.wainscot}>
        <planeGeometry args={[80, 80]} />
      </mesh>

      {/* Ground Floor Cobblestone Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={floor1Material}>
        <planeGeometry args={[ROOM.width, ROOM.depth]} />
      </mesh>

      {/* Floor 1 Outer Walls (all 4 sides) + Interior Partition Walls & Doors */}
      <StoryWalls baseY={0} isGroundFloor />
      {INTERIOR_WALLS.filter((w) => w.floor === 1).map((wall) => (
        <InteriorPartition key={wall.id} wall={wall} baseY={0} sim={sim} />
      ))}

      {/* Grand Yemeni Staircase */}
      <YemeniStaircase />

      {/* Floor 2 Slab (always forms Floor 1's ceiling with stairwell opening) */}
      <SecondFloorSlab floorMat={floor2Material} />

      {/* Floor 2 Walls, Roof Ceiling & Interior Rooms */}
      {currentFloor === 2 && (
        <group>
          <StoryWalls baseY={FH} isGroundFloor={false} />
          {INTERIOR_WALLS.filter((w) => w.floor === 2).map((wall) => (
            <InteriorPartition key={wall.id} wall={wall} baseY={FH} sim={sim} />
          ))}
          {/* Roof ceiling enclosing Floor 2 above */}
          <Box size={[ROOM.width + 2 * T, 0.2, ROOM.depth + 2 * T]} position={[0, FH * 2 + 0.08, 0]} material={mat.mudBrick} cast={false} />
        </group>
      )}

      {/* Warm Sunlight & Ambient Fill */}
      <ambientLight intensity={0.48} color="#fff5e6" />
      <hemisphereLight args={['#fffaf0', '#9c7e62', 0.55]} />
      <directionalLight
        position={[7, 15 + (currentFloor === 2 ? FH : 0), 11]}
        intensity={1.25}
        color="#fff0d8"
        castShadow
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
        shadow-camera-near={1}
        shadow-camera-far={44}
        shadow-bias={-0.0005}
      />
    </group>
  );
}
