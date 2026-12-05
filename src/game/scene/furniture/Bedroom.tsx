import { Box, Cylinder } from '@/game/scene/Primitives';
import { mat } from '@/game/scene/materials';

export function Bed() {
  return (
    <group>
      {/* Carved walnut bed frame */}
      <Box size={[2.0, 0.3, 2.7]} position={[0, 0.25, 0]} material={mat.walnut} receive />
      {/* Mattress & crisp sheets */}
      <Box size={[1.88, 0.22, 2.5]} position={[0, 0.51, 0.02]} material={mat.sheet} />
      {/* Yemeni woven terracotta blanket (Izaar style) */}
      <Box size={[1.92, 0.1, 1.56]} position={[0, 0.65, 0.32]} material={mat.blanket} />
      <Box size={[1.93, 0.11, 0.16]} position={[0, 0.655, -0.3]} material={mat.brass} />
      {/* Headboard with brass accent */}
      <Box size={[2.1, 0.9, 0.12]} position={[0, 0.58, -1.36]} material={mat.walnut} />
      <Box size={[1.8, 0.1, 0.03]} position={[0, 0.92, -1.29]} material={mat.brass} />
      {/* Pillows */}
      {[-0.46, 0.46].map((x) => (
        <Box key={x} size={[0.7, 0.15, 0.44]} position={[x, 0.7, -1.02]} material={mat.linen} />
      ))}
    </group>
  );
}

export function BedsideTable({ lit = false }: { lit?: boolean }) {
  return (
    <group>
      <Box size={[0.58, 0.5, 0.58]} position={[0, 0.25, 0]} material={mat.walnut} receive />
      <Box size={[0.5, 0.18, 0.02]} position={[0, 0.35, 0.3]} material={mat.oak} />
      <Box size={[0.5, 0.18, 0.02]} position={[0, 0.13, 0.3]} material={mat.oak} />
      {lit && (
        <group>
          {/* Traditional brass Fanous lantern */}
          <Cylinder radius={0.11} height={0.03} position={[0, 0.52, 0]} material={mat.brass} />
          <Cylinder radius={0.09} height={0.22} position={[0, 0.64, 0]} material={mat.amberGlass} cast={false} />
          <Cylinder radius={0.12} height={0.04} position={[0, 0.77, 0]} material={mat.brass} />
        </group>
      )}
    </group>
  );
}
