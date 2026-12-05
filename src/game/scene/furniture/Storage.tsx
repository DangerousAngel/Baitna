import { Box, Cylinder } from '@/game/scene/Primitives';
import { mat } from '@/game/scene/materials';

export function TvCabinet() {
  return (
    <group>
      <Box size={[1.8, 0.44, 0.5]} position={[0, 0.26, 0]} material={mat.walnut} receive />
      {[-0.44, 0.44].map((x) => (
        <Box key={x} size={[0.8, 0.34, 0.02]} position={[x, 0.26, 0.26]} material={mat.oakDark} />
      ))}
      <Box size={[0.12, 0.18, 0.06]} position={[0, 0.58, 0]} material={mat.charcoal} />
      <Box size={[1.38, 0.78, 0.05]} position={[0, 1.0, 0]} material={mat.charcoal} />
      <Box size={[1.3, 0.7, 0.01]} position={[0, 1.0, 0.03]} material={mat.screen} cast={false} />
    </group>
  );
}

export function Sideboard() {
  return (
    <group>
      <Box size={[1.6, 0.66, 0.46]} position={[0, 0.44, 0]} material={mat.oak} receive />
      {[-0.4, 0.4].map((x) => (
        <Box key={x} size={[0.74, 0.54, 0.02]} position={[x, 0.44, 0.235]} material={mat.oakDark} />
      ))}
      <Cylinder radius={0.09} height={0.28} position={[-0.48, 0.9, 0]} material={mat.clay} />
      <Cylinder radius={0.07} height={0.2} position={[0.45, 0.86, 0]} material={mat.brass} />
    </group>
  );
}

const SHELF_HEIGHTS = [0.02, 0.52, 1.02, 1.52, 1.98];

/**
 * Lightweight minimalist bookshelf with grouped book blocks and clay pottery.
 */
export function Bookshelf() {
  return (
    <group>
      {[-0.38, 0.38].map((x) => (
        <Box key={x} size={[0.04, 2.0, 0.44]} position={[x, 1.0, 0]} material={mat.walnut} receive />
      ))}
      <Box size={[0.76, 2.0, 0.02]} position={[0, 1.0, -0.21]} material={mat.walnut} receive />
      {SHELF_HEIGHTS.map((y) => (
        <Box key={y} size={[0.8, 0.03, 0.44]} position={[0, y, 0]} material={mat.walnut} receive />
      ))}
      {/* Lightweight grouped book blocks */}
      <Box size={[0.26, 0.32, 0.26]} position={[-0.18, 0.2, -0.04]} material={mat.crimson} />
      <Box size={[0.22, 0.28, 0.26]} position={[0.1, 0.18, -0.04]} material={mat.indigo} />
      <Box size={[0.28, 0.3, 0.26]} position={[0.12, 0.69, -0.04]} material={mat.sage} />
      <Cylinder radius={0.08} height={0.22} position={[-0.18, 0.65, 0]} material={mat.brass} />
      <Box size={[0.3, 0.32, 0.26]} position={[-0.16, 1.2, -0.04]} material={mat.fabricTerracotta} />
      <Box size={[0.2, 0.26, 0.26]} position={[0.14, 1.17, -0.04]} material={mat.cream} />
      <Cylinder radius={0.09} height={0.24} position={[0, 1.66, 0]} material={mat.clay} />
    </group>
  );
}

export function WallShelf() {
  return (
    <group>
      <Box size={[1.2, 0.04, 0.22]} position={[0, 0, 0.12]} material={mat.walnut} />
      <Box size={[0.03, 0.14, 0.14]} position={[-0.4, -0.09, 0.13]} material={mat.brass} />
      <Box size={[0.03, 0.14, 0.14]} position={[0.4, -0.09, 0.13]} material={mat.brass} />
      <Cylinder radius={0.07} height={0.2} position={[-0.32, 0.12, 0.12]} material={mat.clay} />
      <Cylinder radius={0.06} height={0.16} position={[0.28, 0.1, 0.12]} material={mat.copper} />
    </group>
  );
}

/**
 * Traditional Yemeni Stone Hearth & Kitchen Counter (Matbakh) with clay pots & woven baskets.
 */
export function KitchenCounter() {
  return (
    <group>
      {/* Rustic stone & mud-brick hearth counter */}
      <Box size={[2.3, 0.78, 0.72]} position={[0, 0.39, 0]} material={mat.mudBrick} receive />
      <Box size={[2.34, 0.08, 0.76]} position={[0, 0.82, 0]} material={mat.stone} receive />
      {/* Recessed hearth / firewood alcove */}
      <Box size={[0.64, 0.48, 0.08]} position={[0.56, 0.34, 0.34]} material={mat.ebony} />
      <Cylinder radius={0.04} height={0.44} position={[0.56, 0.22, 0.32]} rotation={[0, 0, Math.PI / 2]} material={mat.walnut} />
      {/* Copper sink & brass faucet */}
      <Box size={[0.54, 0.03, 0.42]} position={[-0.68, 0.87, 0.02]} material={mat.copper} />
      <Box size={[0.03, 0.2, 0.03]} position={[-0.68, 0.96, -0.22]} material={mat.brass} />
      <Box size={[0.03, 0.03, 0.12]} position={[-0.68, 1.05, -0.16]} material={mat.brass} />
      {/* Clay cooking pots & amphorae */}
      <Cylinder radius={0.14} height={0.18} position={[0.56, 0.95, 0.02]} material={mat.clay} />
      <Cylinder radius={0.1} height={0.22} position={[0.14, 0.97, -0.1]} material={mat.clay} />
      <Cylinder radius={0.07} height={0.14} position={[-0.14, 0.93, -0.14]} material={mat.copper} />
      {/* Woven straw basket sitting next to counter */}
      <Cylinder radius={0.19} height={0.28} position={[-0.85, 0.14, 0.56]} material={mat.straw} />
      <Cylinder radius={0.17} height={0.04} position={[-0.85, 0.27, 0.56]} material={mat.oakDark} />
    </group>
  );
}

/**
 * Compact Washroom Vanity (Hammam) with stone basin, brass faucet, mirror & folded towels.
 */
export function WashVanity() {
  return (
    <group>
      <Box size={[1.1, 0.78, 0.56]} position={[0, 0.39, 0]} material={mat.walnut} receive />
      <Box size={[1.14, 0.05, 0.6]} position={[0, 0.805, 0]} material={mat.cream} receive />
      {/* Stone basin & brass faucet */}
      <Cylinder radius={0.22} height={0.1} position={[0, 0.88, 0.04]} material={mat.white} />
      <Box size={[0.03, 0.18, 0.03]} position={[0, 0.94, -0.18]} material={mat.brass} />
      <Box size={[0.03, 0.03, 0.1]} position={[0, 1.02, -0.13]} material={mat.brass} />
      {/* Arched wall mirror */}
      <Box size={[0.68, 0.9, 0.04]} position={[0, 1.56, -0.24]} material={mat.brass} />
      <Box size={[0.6, 0.82, 0.02]} position={[0, 1.56, -0.215]} material={mat.glass} cast={false} />
      {/* Folded towels */}
      <Box size={[0.24, 0.08, 0.2]} position={[0.38, 0.87, 0.05]} material={mat.crimson} />
      <Box size={[0.22, 0.07, 0.18]} position={[0.38, 0.94, 0.05]} material={mat.cream} />
    </group>
  );
}

/**
 * Minimalist carved cedar Mashrabiya lattice privacy screen.
 */
export function Mashrabiya() {
  return (
    <group>
      <Box size={[1.6, 0.06, 0.12]} position={[0, 0.03, 0]} material={mat.walnut} />
      <Box size={[1.6, 0.06, 0.12]} position={[0, 1.85, 0]} material={mat.walnut} />
      {[-0.75, -0.25, 0.25, 0.75].map((x) => (
        <Box key={x} size={[0.06, 1.85, 0.08]} position={[x, 0.94, 0]} material={mat.walnut} />
      ))}
      {[0.45, 0.95, 1.45].map((y) => (
        <Box key={y} size={[1.5, 0.04, 0.05]} position={[0, y, 0]} material={mat.oakDark} />
      ))}
    </group>
  );
}
