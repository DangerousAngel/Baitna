import { Ball, Box, Cylinder } from '@/game/scene/Primitives';
import { mat } from '@/game/scene/materials';

/**
 * Yemeni Kilim geometric rug.
 */
export function Rug({ size }: { size: [number, number] }) {
  const [w, d] = size;
  return (
    <group>
      <Box size={[w, 0.018, d]} position={[0, 0.009, 0]} material={mat.crimson} receive cast={false} />
      <Box size={[w - 0.35, 0.022, d - 0.35]} position={[0, 0.011, 0]} material={mat.cream} receive cast={false} />
      <Box size={[w - 0.65, 0.025, d - 0.65]} position={[0, 0.013, 0]} material={mat.indigo} receive cast={false} />
    </group>
  );
}

export function Plant({ id, scale = 1 }: { id: string; scale?: number }) {
  const snake = id === 'plant_office';
  return (
    <group scale={scale}>
      <Cylinder radius={0.21} height={0.42} position={[0, 0.21, 0]} material={mat.clay} />
      <Cylinder radius={0.19} height={0.02} position={[0, 0.41, 0]} material={mat.charcoal} />
      {snake ? (
        [-0.1, 0, 0.1].map((x, i) => (
          <Box
            key={x}
            size={[0.05, 0.85 + (i % 2) * 0.18, 0.12]}
            position={[x, 0.82 + (i % 2) * 0.08, 0]}
            rotation={[0, 0, (i - 1) * 0.08]}
            material={mat.leafDark}
          />
        ))
      ) : (
        <>
          <Cylinder radius={0.03} height={0.68} position={[0, 0.74, 0]} material={mat.walnut} />
          <Ball radius={0.4} position={[0, 1.24, 0]} scale={[1, 0.9, 1]} material={mat.leaf} />
          <Ball radius={0.28} position={[0.2, 1.02, 0.06]} scale={[1, 0.9, 1]} material={mat.leafDark} />
        </>
      )}
    </group>
  );
}

export function Artwork({ size, variant }: { size: [number, number]; variant: 'sunset' | 'botanical' }) {
  const [w, h] = size;
  return (
    <group>
      <Box size={[w + 0.08, h + 0.08, 0.04]} position={[0, 0, 0.02]} material={mat.walnut} />
      <Box size={[w, h, 0.02]} position={[0, 0, 0.045]} material={mat.cream} />
      {variant === 'sunset' ? (
        <>
          {/* Minimalist Sana'ani skyline silhouette */}
          <Box size={[w * 0.9, h * 0.32, 0.01]} position={[0, -h * 0.25, 0.06]} material={mat.fabricTerracotta} />
          <Box size={[w * 0.22, h * 0.55, 0.01]} position={[-w * 0.2, -h * 0.12, 0.062]} material={mat.walnut} />
          <Box size={[w * 0.2, h * 0.45, 0.01]} position={[w * 0.22, -h * 0.18, 0.062]} material={mat.walnut} />
          <Ball radius={h * 0.16} position={[w * 0.04, h * 0.14, 0.06]} scale={[1, 1, 0.1]} material={mat.brass} />
        </>
      ) : (
        <>
          <Ball radius={h * 0.22} position={[-w * 0.15, 0, 0.06]} scale={[1, 1.35, 0.1]} material={mat.leaf} />
          <Ball radius={h * 0.18} position={[w * 0.18, h * 0.08, 0.06]} scale={[1, 1.25, 0.1]} material={mat.sage} />
        </>
      )}
    </group>
  );
}

/**
 * Iconic Yemeni Qamariya Window:
 * Lower wooden-framed window + upper white gypsum arched stained-glass fanlight.
 */
export function Window({ size }: { size: [number, number] }) {
  const [w, h] = size;
  const t = 0.07;
  const qamariyaY = h / 2 + 0.38;

  return (
    <group>
      {/* Lower rectangular wooden-framed window */}
      <Box size={[w + 0.12, t, 0.12]} position={[0, h / 2 + t / 2, 0.06]} material={mat.walnut} />
      <Box size={[w + 0.12, t, 0.12]} position={[0, -h / 2 - t / 2, 0.06]} material={mat.walnut} />
      <Box size={[t, h, 0.12]} position={[-w / 2 - t / 2, 0, 0.06]} material={mat.walnut} />
      <Box size={[t, h, 0.12]} position={[w / 2 + t / 2, 0, 0.06]} material={mat.walnut} />
      <Box size={[w, h, 0.01]} position={[0, 0, 0.03]} material={mat.glass} cast={false} />
      <Box size={[0.04, h, 0.04]} position={[0, 0, 0.06]} material={mat.walnut} />
      <Box size={[w, 0.04, 0.04]} position={[0, 0, 0.06]} material={mat.walnut} />
      <Box size={[w + 0.28, 0.05, 0.2]} position={[0, -h / 2 - 0.05, 0.1]} material={mat.oakDark} />

      {/* Upper Yemeni Qamariya Stained-Glass Arch */}
      <Box size={[w + 0.22, 0.68, 0.08]} position={[0, qamariyaY, 0.05]} material={mat.white} />
      <Box size={[w * 0.24, 0.44, 0.02]} position={[-w * 0.3, qamariyaY, 0.095]} material={mat.rubyGlass} cast={false} />
      <Box size={[w * 0.24, 0.5, 0.02]} position={[0, qamariyaY + 0.03, 0.095]} material={mat.amberGlass} cast={false} />
      <Box size={[w * 0.24, 0.44, 0.02]} position={[w * 0.3, qamariyaY, 0.095]} material={mat.emeraldGlass} cast={false} />
      <Box size={[w * 0.55, 0.12, 0.02]} position={[0, qamariyaY - 0.2, 0.095]} material={mat.cobaltGlass} cast={false} />

      {/* Crimson drapes flanking the window */}
      {[-1, 1].map((side) => (
        <Box
          key={side}
          size={[0.26, h + 0.4, 0.06]}
          position={[side * (w / 2 + 0.2), -0.05, 0.16]}
          material={mat.crimson}
        />
      ))}
    </group>
  );
}

/**
 * Traditional brass Fanous floor lantern.
 */
export function FloorLamp() {
  return (
    <group>
      <Cylinder radius={0.18} height={0.03} position={[0, 0.015, 0]} material={mat.brass} />
      <Cylinder radius={0.022} height={1.32} position={[0, 0.68, 0]} material={mat.brass} />
      {/* Lantern cage & glowing amber glass */}
      <Cylinder radius={0.16} height={0.04} position={[0, 1.36, 0]} material={mat.brass} />
      <Cylinder radius={0.13} height={0.28} position={[0, 1.52, 0]} material={mat.amberGlass} cast={false} />
      <Cylinder radius={0.17} height={0.05} position={[0, 1.68, 0]} material={mat.brass} />
      <Cylinder radius={0.05} height={0.08} position={[0, 1.74, 0]} material={mat.brass} />
    </group>
  );
}
