import { Box, Cylinder } from '@/game/scene/Primitives';
import { mat } from '@/game/scene/materials';

/**
 * Low Yemeni Majlis Tray Table (Siniya / Tabliya) with brass Mada'a, Dallah teapot & tea glasses.
 */
export function CoffeeTable() {
  return (
    <group>
      {/* Low carved wooden table base */}
      <Box size={[1.1, 0.04, 0.68]} position={[0, 0.16, 0]} material={mat.walnut} receive />
      {[-0.46, 0.46].flatMap((x) =>
        [-0.26, 0.26].map((z) => (
          <Box key={`${x}-${z}`} size={[0.06, 0.14, 0.06]} position={[x, 0.07, z]} material={mat.walnut} />
        )),
      )}
      {/* Ornate large brass serving tray (Siniya) */}
      <Cylinder radius={0.34} height={0.024} position={[0, 0.19, 0]} material={mat.brass} />

      {/* Tall brass/silver Yemeni Mada'a centerpiece */}
      <Cylinder radius={0.075} height={0.14} position={[-0.12, 0.27, -0.04]} material={mat.brass} />
      <Cylinder radius={0.025} height={0.28} position={[-0.12, 0.46, -0.04]} material={mat.brass} />
      <Cylinder radius={0.055} height={0.06} position={[-0.12, 0.61, -0.04]} material={mat.copper} />

      {/* Golden Dallah teapot */}
      <Cylinder radius={0.06} height={0.16} position={[0.14, 0.28, -0.06]} material={mat.brass} />
      <Cylinder radius={0.03} height={0.07} position={[0.14, 0.38, -0.06]} material={mat.brass} />

      {/* Small Yemeni tea glasses */}
      <Cylinder radius={0.026} height={0.06} position={[0.08, 0.23, 0.14]} material={mat.amberGlass} />
      <Cylinder radius={0.026} height={0.06} position={[-0.02, 0.23, 0.16]} material={mat.rubyGlass} />
    </group>
  );
}

export function DiningTable() {
  return (
    <group>
      <Box size={[2.0, 0.06, 1.05]} position={[0, 0.75, 0]} material={mat.oak} receive />
      {[-0.86, 0.86].flatMap((x) =>
        [-0.42, 0.42].map((z) => (
          <Box key={`${x}-${z}`} size={[0.07, 0.74, 0.07]} position={[x, 0.37, z]} material={mat.walnut} />
        )),
      )}
      {/* Central brass platter & clay water pitcher */}
      <Cylinder radius={0.26} height={0.02} position={[0, 0.79, 0]} material={mat.brass} />
      <Cylinder radius={0.075} height={0.22} position={[0.35, 0.89, 0.08]} material={mat.clay} />
      <Cylinder radius={0.04} height={0.08} position={[0.35, 1.02, 0.08]} material={mat.clay} />
    </group>
  );
}

export function Desk() {
  return (
    <group>
      <Box size={[1.48, 0.05, 0.72]} position={[0, 0.74, 0]} material={mat.walnut} receive />
      {[-0.68, 0.68].map((x) => (
        <Box key={x} size={[0.06, 0.72, 0.66]} position={[x, 0.36, 0]} material={mat.walnut} />
      ))}
      <Box size={[0.56, 0.34, 0.03]} position={[0, 0.98, -0.14]} material={mat.charcoal} />
      <Box size={[0.52, 0.3, 0.01]} position={[0, 0.98, -0.12]} material={mat.screen} cast={false} />
      <Box size={[0.14, 0.12, 0.05]} position={[0, 0.8, -0.14]} material={mat.charcoal} />
      <Cylinder radius={0.04} height={0.09} position={[0.48, 0.81, 0.1]} material={mat.copper} />
      <Box size={[0.2, 0.025, 0.26]} position={[-0.44, 0.78, 0.08]} material={mat.crimson} />
    </group>
  );
}
