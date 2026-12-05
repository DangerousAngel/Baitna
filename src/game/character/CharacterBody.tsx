import { createRef, useEffect, useMemo, type RefObject } from 'react';
import * as THREE from 'three';
import { ResidentBadge } from '@/game/character/ResidentBadge';
import type { RigPose } from '@/game/character/characterPose';
import { geo } from '@/game/scene/materials';
import type { Resident } from '@/game/residents';

export const BADGE_HEIGHT_ABOVE_PELVIS = 1.12;

export interface RigRefs {
  root: RefObject<THREE.Group>;
  pelvis: RefObject<THREE.Group>;
  hipL: RefObject<THREE.Group>;
  hipR: RefObject<THREE.Group>;
  kneeL: RefObject<THREE.Group>;
  kneeR: RefObject<THREE.Group>;
  armL: RefObject<THREE.Group>;
  armR: RefObject<THREE.Group>;
  badge: RefObject<THREE.Group>;
}

export function createRigRefs(): RigRefs {
  return {
    root: createRef<THREE.Group>(),
    pelvis: createRef<THREE.Group>(),
    hipL: createRef<THREE.Group>(),
    hipR: createRef<THREE.Group>(),
    kneeL: createRef<THREE.Group>(),
    kneeR: createRef<THREE.Group>(),
    armL: createRef<THREE.Group>(),
    armR: createRef<THREE.Group>(),
    badge: createRef<THREE.Group>(),
  };
}

// Shared mini-3D lightweight geometries & materials
const MINI_GEO = {
  robe: new THREE.CylinderGeometry(0.18, 0.27, 0.72, 16),
  torso: new THREE.CylinderGeometry(0.17, 0.19, 0.28, 16),
  sleeve: new THREE.CylinderGeometry(0.055, 0.068, 0.28, 12),
  turbanRing: new THREE.TorusGeometry(0.22, 0.068, 10, 20),
  belt: new THREE.CylinderGeometry(0.195, 0.205, 0.1, 16),
  shoe: new THREE.SphereGeometry(0.072, 12, 10),
  scarfHood: new THREE.SphereGeometry(0.265, 16, 14),
  scarfNeck: new THREE.TorusGeometry(0.17, 0.052, 8, 18),
};

const SHARED_MAT = {
  shadow: new THREE.MeshBasicMaterial({ color: '#2b2018', transparent: true, opacity: 0.24, depthWrite: false }),
  sclera: new THREE.MeshStandardMaterial({ color: '#fcfaf7', roughness: 0.25 }),
  iris: new THREE.MeshStandardMaterial({ color: '#7a4522', roughness: 0.2 }),
  pupil: new THREE.MeshStandardMaterial({ color: '#181210', roughness: 0.15 }),
  catchlight: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  hairDark: new THREE.MeshStandardMaterial({ color: '#231b18', roughness: 0.78 }),
  cheek: new THREE.MeshStandardMaterial({ color: '#eb8d78', roughness: 0.9, transparent: true, opacity: 0.55 }),
  lip: new THREE.MeshStandardMaterial({ color: '#a1554d', roughness: 0.6 }),
  gold: new THREE.MeshStandardMaterial({ color: '#d4a64a', roughness: 0.35, metalness: 0.65 }),
  silver: new THREE.MeshStandardMaterial({ color: '#dce2e8', roughness: 0.25, metalness: 0.75 }),
  shoeBrown: new THREE.MeshStandardMaterial({ color: '#4a2e1f', roughness: 0.55 }),
  shoeDark: new THREE.MeshStandardMaterial({ color: '#241e1c', roughness: 0.55 }),
  janbiyaSheath: new THREE.MeshStandardMaterial({ color: '#d7b483', roughness: 0.5 }),
  janbiyaHilt: new THREE.MeshStandardMaterial({ color: '#4d3121', roughness: 0.45 }),
};

function createEmbroideredTexture(
  baseColor: string,
  accentColor: string,
  goldColor: string,
  variant: 'male-shawl' | 'female-dress',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  if (variant === 'male-shawl') {
    // Traditional cream/beige woven Yemeni shawl with geometric brown/gold border
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 20, 256, 16);
    ctx.fillRect(0, 210, 256, 20);
    ctx.fillStyle = goldColor;
    for (let x = 8; x < 256; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 42);
      ctx.lineTo(x + 8, 52);
      ctx.lineTo(x, 62);
      ctx.lineTo(x - 8, 52);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Traditional dark Yemeni dress with front embroidered vertical panel & hem
    // Note: CylinderGeometry U=0.25 faces +Z front in Three.js! Let's center vertical panel at U=0.25 -> x=64 and wrap nicely.
    // Even cleaner: place front embroidery at x=128 and rotate cylinder by -Math.PI/2 so x=128 faces +Z!
    const center = 128;
    // Vertical embroidered chest/front strip
    ctx.fillStyle = accentColor;
    ctx.fillRect(center - 16, 10, 32, 210);
    ctx.fillStyle = goldColor;
    ctx.fillRect(center - 19, 10, 3, 210);
    ctx.fillRect(center + 16, 10, 3, 210);

    // Geometric diamond embroidery motifs down center
    for (let y = 24; y < 200; y += 22) {
      ctx.fillStyle = goldColor;
      ctx.beginPath();
      ctx.moveTo(center, y - 7);
      ctx.lineTo(center + 9, y);
      ctx.lineTo(center, y + 7);
      ctx.lineTo(center - 9, y);
      ctx.closePath();
      ctx.fill();
    }

    // Ornate bottom hem border
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 224, 256, 22);
    ctx.fillStyle = goldColor;
    ctx.fillRect(0, 220, 256, 4);
    for (let x = 10; x < 256; x += 20) {
      ctx.beginPath();
      ctx.arc(x, 235, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function ChibiFace({ skinMat, isFemale }: { skinMat: THREE.Material; isFemale: boolean }) {
  return (
    <group position={[0, 0.61, 0]}>
      {/* Cute rounded chibi head */}
      <mesh geometry={geo.sphere} material={skinMat} scale={[0.235, 0.225, 0.225]} castShadow />

      {/* Ears */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          geometry={geo.sphere}
          material={skinMat}
          position={[side * 0.22, -0.02, 0.01]}
          scale={[0.045, 0.06, 0.045]}
        />
      ))}

      {/* Big glossy chibi eyes */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.082, 0.015, 0.192]} rotation={[0, side * 0.22, 0]}>
          {/* White sclera */}
          <mesh geometry={geo.sphere} material={SHARED_MAT.sclera} scale={[0.052, 0.058, 0.026]} />
          {/* Warm brown iris */}
          <mesh geometry={geo.sphere} material={SHARED_MAT.iris} position={[0, 0, 0.018]} scale={[0.038, 0.044, 0.015]} />
          {/* Dark pupil */}
          <mesh geometry={geo.sphere} material={SHARED_MAT.pupil} position={[0, 0, 0.028]} scale={[0.022, 0.026, 0.01]} />
          {/* Catchlight */}
          <mesh geometry={geo.sphere} material={SHARED_MAT.catchlight} position={[-0.014, 0.015, 0.036]} scale={[0.01, 0.01, 0.006]} />
          {/* Expressive eyebrow */}
          <mesh
            geometry={geo.box}
            material={SHARED_MAT.hairDark}
            position={[0, 0.072, 0.008]}
            rotation={[0, 0, side * -0.14]}
            scale={[0.082, 0.018, 0.016]}
          />
          {/* Cute eyelashes for female */}
          {isFemale && (
            <mesh
              geometry={geo.box}
              material={SHARED_MAT.hairDark}
              position={[side * 0.04, 0.036, 0.01]}
              rotation={[0, 0, side * 0.35]}
              scale={[0.03, 0.01, 0.012]}
            />
          )}
        </group>
      ))}

      {/* Cute small chibi nose */}
      <mesh geometry={geo.sphere} material={skinMat} position={[0, -0.03, 0.228]} scale={[0.026, 0.022, 0.026]} />

      {/* Rosy cheeks */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          geometry={geo.sphere}
          material={SHARED_MAT.cheek}
          position={[side * 0.132, -0.048, 0.17]}
          scale={[0.045, 0.028, 0.02]}
        />
      ))}

      {/* Friendly smile */}
      <mesh geometry={geo.box} material={SHARED_MAT.lip} position={[0, -0.086, 0.206]} scale={[0.068, 0.016, 0.018]} />

      {/* Male beard & mustache matching reference */}
      {!isFemale ? (
        <group>
          {/* Sideburn / hair base */}
          <mesh geometry={geo.sphere} material={SHARED_MAT.hairDark} position={[0, 0.03, -0.035]} scale={[0.236, 0.218, 0.215]} />
          {/* Beard wrap around chin */}
          <mesh geometry={geo.sphere} material={SHARED_MAT.hairDark} position={[0, -0.085, 0.025]} scale={[0.218, 0.145, 0.195]} />
          {/* Mustache */}
          <mesh geometry={geo.box} material={SHARED_MAT.hairDark} position={[0, -0.062, 0.212]} scale={[0.095, 0.02, 0.02]} />
        </group>
      ) : (
        /* Female dark hair parting tucked beneath the headscarf above forehead */
        <mesh geometry={geo.sphere} material={SHARED_MAT.hairDark} position={[0, 0.115, 0.02]} scale={[0.225, 0.145, 0.195]} />
      )}
    </group>
  );
}

export function CharacterBody({ rig, resident }: { rig: RigRefs; resident: Resident }) {
  const isFemale = resident.gender === 'female';

  const materials = useMemo(() => {
    const skin = new THREE.MeshStandardMaterial({ color: resident.look.skin, roughness: 0.72 });
    const whiteThobe = new THREE.MeshStandardMaterial({ color: '#f5f2eb', roughness: 0.78 });
    const turbanMat = new THREE.MeshStandardMaterial({ color: '#e9dcc2', roughness: 0.82 });

    const shawlTex = createEmbroideredTexture('#efe5d2', resident.look.shirt, '#c99945', 'male-shawl');
    const shawlMat = new THREE.MeshStandardMaterial({ map: shawlTex, roughness: 0.85 });

    const dressTex = createEmbroideredTexture('#28201e', resident.look.shirt, '#e0ac48', 'female-dress');
    const dressMat = new THREE.MeshStandardMaterial({ map: dressTex, roughness: 0.82 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: '#28201e', roughness: 0.85 });
    const scarfTrimMat = new THREE.MeshStandardMaterial({ color: resident.look.shirt, roughness: 0.75 });

    return {
      skin,
      whiteThobe,
      turbanMat,
      shawlMat,
      dressMat,
      scarfMat,
      scarfTrimMat,
      textures: [shawlTex, dressTex],
    };
  }, [resident.look.skin, resident.look.shirt]);

  useEffect(
    () => () => {
      materials.skin.dispose();
      materials.whiteThobe.dispose();
      materials.turbanMat.dispose();
      materials.shawlMat.dispose();
      materials.dressMat.dispose();
      materials.scarfMat.dispose();
      materials.scarfTrimMat.dispose();
      materials.textures.forEach((t) => t.dispose());
    },
    [materials],
  );

  const sleeveMat = isFemale ? materials.scarfMat : materials.whiteThobe;
  const shoeMat = isFemale ? SHARED_MAT.shoeDark : SHARED_MAT.shoeBrown;

  return (
    <group ref={rig.root}>
      {/* Ground contact shadow */}
      <mesh
        geometry={geo.circle}
        material={SHARED_MAT.shadow}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.015, 0]}
        scale={[0.36, 0.32, 1]}
      />

      <group ref={rig.badge}>
        <ResidentBadge resident={resident} />
      </group>

      <group ref={rig.pelvis}>
        {/* Expressive Mini-3D Chibi Face */}
        <ChibiFace skinMat={materials.skin} isFemale={isFemale} />

        {!isFemale ? (
          /* ================= MALE: Yemeni Imamah Turban, White Thobe, Shawl & Janbiya ================= */
          <group>
            {/* Yemeni Turban (Imamah) */}
            <group position={[0, 0.78, -0.01]}>
              <mesh geometry={geo.sphere} material={materials.turbanMat} scale={[0.245, 0.145, 0.24]} castShadow />
              <mesh
                geometry={MINI_GEO.turbanRing}
                material={materials.turbanMat}
                rotation={[Math.PI / 2 - 0.12, 0, 0.08]}
                position={[0, -0.02, 0]}
                castShadow
              />
              {/* Patterned brown/accent sash band across turban */}
              <mesh
                geometry={MINI_GEO.turbanRing}
                material={materials.shawlMat}
                rotation={[Math.PI / 2 + 0.16, 0.25, -0.15]}
                position={[0, 0.02, 0.005]}
                scale={[0.98, 0.98, 0.72]}
              />
            </group>

            {/* White Thobe robe & upper chest */}
            <mesh geometry={MINI_GEO.robe} material={materials.whiteThobe} position={[0, -0.26, 0]} castShadow receiveShadow />
            <mesh geometry={MINI_GEO.torso} material={materials.whiteThobe} position={[0, 0.19, 0]} castShadow />

            {/* Draped Yemeni Shawl (Shal) in V-shape over shoulders */}
            <mesh
              geometry={geo.box}
              material={materials.shawlMat}
              position={[-0.08, 0.22, 0.11]}
              rotation={[0.12, 0, 0.42]}
              scale={[0.14, 0.34, 0.16]}
              castShadow
            />
            <mesh
              geometry={geo.box}
              material={materials.shawlMat}
              position={[0.08, 0.22, 0.11]}
              rotation={[0.12, 0, -0.42]}
              scale={[0.14, 0.34, 0.16]}
              castShadow
            />

            {/* Gold embroidered waist belt (Hizam) */}
            <mesh geometry={MINI_GEO.belt} material={SHARED_MAT.gold} position={[0, 0.02, 0]} castShadow />

            {/* Iconic Curved Yemeni Janbiya Dagger at center waist */}
            <group position={[0, 0.02, 0.215]}>
              {/* Dark hilt */}
              <mesh geometry={geo.box} material={SHARED_MAT.janbiyaHilt} position={[0, 0.06, 0]} scale={[0.042, 0.1, 0.032]} />
              <mesh geometry={geo.box} material={SHARED_MAT.gold} position={[0, 0.105, 0]} scale={[0.065, 0.022, 0.036]} />
              {/* Curved sheath */}
              <mesh
                geometry={geo.box}
                material={SHARED_MAT.janbiyaSheath}
                position={[-0.025, -0.05, 0]}
                rotation={[0, 0, -0.42]}
                scale={[0.048, 0.12, 0.028]}
              />
              <mesh
                geometry={geo.box}
                material={SHARED_MAT.gold}
                position={[-0.068, -0.095, 0]}
                rotation={[0, 0, -0.95]}
                scale={[0.036, 0.08, 0.024]}
              />
            </group>
          </group>
        ) : (
          /* ================= FEMALE: Dark Shayla Scarf, Silver Headpiece & Embroidered Dress ================= */
          <group>
            {/* Dark Traditional Headscarf (Shayla) positioned behind face so skin color shows cleanly */}
            <group position={[0, 0.62, -0.055]}>
              <mesh geometry={MINI_GEO.scarfHood} material={materials.scarfMat} scale={[1.05, 1.07, 0.86]} castShadow />
              {/* Embroidered trim framing the face opening */}
              <mesh
                geometry={MINI_GEO.turbanRing}
                material={materials.scarfTrimMat}
                position={[0, 0.0, 0.13]}
                scale={[0.98, 1.02, 0.45]}
              />
              {/* Silver Filigree Forehead Ornament (Jibnah) resting on brow */}
              <mesh geometry={geo.sphere} material={SHARED_MAT.silver} position={[0, 0.145, 0.255]} scale={[0.036, 0.036, 0.016]} />
              {[-0.072, -0.036, 0.036, 0.072].map((dx) => (
                <mesh
                  key={dx}
                  geometry={geo.sphere}
                  material={SHARED_MAT.silver}
                  position={[dx, 0.142 - Math.abs(dx) * 0.25, 0.242]}
                  scale={[0.014, 0.02, 0.01]}
                />
              ))}
            </group>

            {/* Scarf neck wrap */}
            <mesh
              geometry={MINI_GEO.scarfNeck}
              material={materials.scarfMat}
              rotation={[Math.PI / 2, 0, 0]}
              position={[0, 0.36, 0]}
            />
            <mesh
              geometry={MINI_GEO.scarfNeck}
              material={materials.scarfTrimMat}
              rotation={[Math.PI / 2 + 0.1, 0, 0]}
              position={[0, 0.32, 0.01]}
              scale={[1.05, 1.05, 0.55]}
            />

            {/* Traditional Dark Embroidered Yemeni Dress (rotated so front panel faces +Z) */}
            <mesh
              geometry={MINI_GEO.robe}
              material={materials.dressMat}
              position={[0, -0.26, 0]}
              rotation={[0, -Math.PI / 2, 0]}
              castShadow
              receiveShadow
            />
            <mesh
              geometry={MINI_GEO.torso}
              material={materials.dressMat}
              position={[0, 0.19, 0]}
              rotation={[0, -Math.PI / 2, 0]}
              castShadow
            />

            {/* Silver Necklace Medallion */}
            <mesh geometry={SHARED_MAT.silver ? geo.sphere : geo.sphere} material={SHARED_MAT.silver} position={[0, 0.22, 0.18]} scale={[0.035, 0.035, 0.016]} />
          </group>
        )}

        {/* Articulated Mini-3D Arms */}
        <group ref={rig.armL} position={[-0.225, 0.28, 0]}>
          <mesh geometry={MINI_GEO.sleeve} material={sleeveMat} position={[0, -0.13, 0]} castShadow />
          <mesh geometry={geo.sphere} material={materials.skin} position={[0, -0.28, 0.01]} scale={[0.048, 0.048, 0.048]} />
        </group>
        <group ref={rig.armR} position={[0.225, 0.28, 0]}>
          <mesh geometry={MINI_GEO.sleeve} material={sleeveMat} position={[0, -0.13, 0]} castShadow />
          <mesh geometry={geo.sphere} material={materials.skin} position={[0, -0.28, 0.01]} scale={[0.048, 0.048, 0.048]} />
        </group>

        {/* Articulated Mini-3D Shoes peeking beneath the robe */}
        <group ref={rig.hipL} position={[-0.1, -0.62, 0.03]}>
          <mesh geometry={MINI_GEO.shoe} material={shoeMat} position={[0, -0.04, 0.03]} scale={[1, 0.65, 1.35]} castShadow />
        </group>
        <group ref={rig.hipR} position={[0.1, -0.62, 0.03]}>
          <mesh geometry={MINI_GEO.shoe} material={shoeMat} position={[0, -0.04, 0.03]} scale={[1, 0.65, 1.35]} castShadow />
        </group>
      </group>
    </group>
  );
}

export function applyRigPose(rig: RigRefs, x: number, y: number, z: number, yaw: number, pose: RigPose): void {
  const root = rig.root.current;
  const pelvis = rig.pelvis.current;
  if (root) {
    root.position.set(x, y, z);
    root.rotation.y = yaw;
  }
  if (rig.badge.current) {
    rig.badge.current.position.y = pose.pelvisY + BADGE_HEIGHT_ABOVE_PELVIS;
  }
  if (pelvis) {
    pelvis.position.y = pose.pelvisY;
    pelvis.rotation.x = pose.rootPitch + pose.torsoPitch;
  }
  rig.hipL.current?.rotation.set(pose.hipL * 0.72, 0, -pose.legSplay);
  rig.hipR.current?.rotation.set(pose.hipR * 0.72, 0, pose.legSplay);
  rig.armL.current?.rotation.set(pose.armL * 0.85, 0, pose.armTuck);
  rig.armR.current?.rotation.set(pose.armR * 0.85, 0, -pose.armTuck);
}
