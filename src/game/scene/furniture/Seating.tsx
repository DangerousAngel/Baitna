import { Box, Cylinder } from '@/game/scene/Primitives';
import { mat } from '@/game/scene/materials';

/**
 * Traditional Yemeni Floor Majlis (Farsha mattress, upright Masnad cushions,
 * patterned kilim pillows, and cylindrical bolster armrests) inspired by classic Yemeni homes.
 */
export function Sofa() {
  return (
    <group>
      {/* Low floor Majlis mattress (Farsha) resting directly on the floor/rug */}
      <Box size={[2.6, 0.18, 1.02]} position={[0, 0.09, 0]} material={mat.majlisTapestry} receive />
      {/* Woven trim piping around bottom */}
      <Box size={[2.62, 0.05, 1.04]} position={[0, 0.025, 0]} material={mat.crimson} receive />

      {/* Plump upright back cushions (Masnad) */}
      {[-0.84, 0, 0.84].map((x, idx) => (
        <Box
          key={`back-${x}`}
          size={[0.82, 0.44, 0.22]}
          position={[x, 0.38, -0.36]}
          rotation={[-0.1, 0, 0]}
          material={idx === 1 ? mat.majlisTapestry : mat.crimson}
        />
      ))}

      {/* Angled embroidered square cushions */}
      {[-0.85, -0.28, 0.28, 0.85].map((x, idx) => (
        <Box
          key={`pillow-${x}`}
          size={[0.42, 0.36, 0.14]}
          position={[x, 0.34, -0.18]}
          rotation={[-0.22, (idx % 2 === 0 ? 1 : -1) * 0.08, (idx % 2 === 0 ? -1 : 1) * 0.06]}
          material={idx % 2 === 0 ? mat.indigo : mat.majlisTapestry}
        />
      ))}

      {/* Cylindrical Yemeni bolster armrests (Takka / Masnad) */}
      {[-1.16, 1.16].map((x) => (
        <group key={x}>
          <Cylinder
            radius={0.14}
            height={0.78}
            position={[x, 0.28, 0.04]}
            rotation={[Math.PI / 2, 0, 0]}
            material={mat.crimson}
          />
          <Cylinder
            radius={0.145}
            height={0.08}
            position={[x, 0.28, 0.38]}
            rotation={[Math.PI / 2, 0, 0]}
            material={mat.brass}
          />
          <Cylinder
            radius={0.145}
            height={0.08}
            position={[x, 0.28, -0.3]}
            rotation={[Math.PI / 2, 0, 0]}
            material={mat.brass}
          />
        </group>
      ))}
    </group>
  );
}

export function DiningChair() {
  return (
    <group>
      <Box size={[0.48, 0.06, 0.48]} position={[0, 0.42, 0]} material={mat.oak} receive />
      <Box size={[0.42, 0.06, 0.42]} position={[0, 0.47, 0]} material={mat.majlisTapestry} />
      {[-0.2, 0.2].flatMap((x) =>
        [-0.2, 0.2].map((z) => (
          <Box key={`${x}-${z}`} size={[0.045, 0.4, 0.045]} position={[x, 0.2, z]} material={mat.walnut} />
        )),
      )}
      {[-0.21, 0.21].map((x) => (
        <Box key={x} size={[0.045, 0.48, 0.045]} position={[x, 0.68, -0.21]} material={mat.walnut} />
      ))}
      <Box size={[0.48, 0.14, 0.045]} position={[0, 0.86, -0.21]} material={mat.walnut} />
    </group>
  );
}

export function OfficeChair() {
  return (
    <group>
      <Box size={[0.54, 0.09, 0.52]} position={[0, 0.48, 0]} material={mat.indigo} />
      <Box size={[0.48, 0.48, 0.07]} position={[0, 0.82, -0.24]} rotation={[-0.06, 0, 0]} material={mat.indigo} />
      <Cylinder radius={0.045} height={0.4} position={[0, 0.25, 0]} material={mat.walnut} />
      <Cylinder radius={0.26} height={0.04} position={[0, 0.04, 0]} material={mat.walnut} />
    </group>
  );
}
