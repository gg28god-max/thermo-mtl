"use client";

import React, { useRef, useEffect, useState, useMemo, Suspense } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html, ContactShadows, useGLTF } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import gsap from "gsap";
import { Leva, useControls } from "leva";
import { useThermo } from "@/context/ThermoContext";
import { CAMERA_PRESETS, ZONES, ZoneConfig, ZoneId } from "@/data/thermoData";
import { createFacadeTexture, createGreenRoofTexture } from "./architecturalMaterials";

const MODEL_PATH = "/models/griffintown.glb";
const MODEL_SCALE = 0.06; // Blosm meters -> ~21 world units wide

// Map real Blosm ÉTS / Griffintown building names to our 4 interactive cooling zones
const BUILDING_TO_ZONE: Record<string, ZoneId> = {
  "ÉTS - Pavillon A": "zone_green_roof",
  "ÉTS - Pavillon B": "zone_street_canopy",
  "Ancienne brasserie Dow": "zone_pocket_park",
  "ÉTS - Pavillon D": "zone_ruelle_verte",
  zone_green_roof: "zone_green_roof",
  zone_street_canopy: "zone_street_canopy",
  zone_pocket_park: "zone_pocket_park",
  zone_ruelle_verte: "zone_ruelle_verte",
};

function getZoneAccent(isCooled: boolean, colorBlind: boolean): string {
  if (colorBlind) {
    return isCooled ? "#3b82f6" : "#f97316";
  }
  return isCooled ? "#34e0a1" : "#ff6b4a";
}

function ZoneRoofHalo({
  center,
  size,
  maxY,
  color,
  isThermal,
  pulse,
}: {
  center: THREE.Vector3;
  size: THREE.Vector3;
  maxY: number;
  color: string;
  isThermal: boolean;
  pulse: boolean;
}) {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const baseIntensity = isThermal ? 2.4 : 1.35;

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    if (!pulse) {
      matRef.current.emissiveIntensity = baseIntensity;
      return;
    }
    matRef.current.emissiveIntensity =
      baseIntensity + Math.sin(clock.elapsedTime * 2.4) * (isThermal ? 0.55 : 0.25);
  });

  const w = Math.max(0.8, size.x * 0.96);
  const d = Math.max(0.8, size.z * 0.96);
  const t = 0.085;
  const h = 0.06;
  const y = maxY + 0.04;

  return (
    <group position={[center.x, y, center.z]}>
      <mesh position={[0, 0, d / 2]}>
        <boxGeometry args={[w + t, h, t]} />
        <meshStandardMaterial
          ref={matRef}
          color={color}
          emissive={color}
          emissiveIntensity={baseIntensity}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0, -d / 2]}>
        <boxGeometry args={[w + t, h, t]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={baseIntensity} toneMapped={false} />
      </mesh>
      <mesh position={[w / 2, 0, 0]}>
        <boxGeometry args={[t, h, d]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={baseIntensity} toneMapped={false} />
      </mesh>
      <mesh position={[-w / 2, 0, 0]}>
        <boxGeometry args={[t, h, d]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={baseIntensity} toneMapped={false} />
      </mesh>
    </group>
  );
}

function RooftopTrees({
  bounds,
  visible,
  isThermal,
}: {
  bounds: { center: THREE.Vector3; size: THREE.Vector3; maxY: number };
  visible: boolean;
  isThermal: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { reduceMotion } = useThermo();

  const trees = useMemo(() => {
    const pts: [number, number, number, number][] = [];
    const rx = Math.max(0.45, bounds.size.x * 0.3);
    const rz = Math.max(0.45, bounds.size.z * 0.3);
    const offsets = [
      [-0.75, -0.65, 0.78],
      [0.65, -0.55, 0.68],
      [-0.55, 0.65, 0.85],
      [0.75, 0.6, 0.72],
      [0.0, 0.05, 0.92],
      [-0.1, -0.8, 0.64],
      [0.35, 0.15, 0.6],
    ];
    for (const [ox, oz, s] of offsets) {
      pts.push([bounds.center.x + ox * rx, bounds.maxY, bounds.center.z + oz * rz, s]);
    }
    return pts;
  }, [bounds]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const target = visible ? 1 : 0.001;
    if (reduceMotion) {
      groupRef.current.scale.setScalar(target);
      return;
    }
    const next = THREE.MathUtils.lerp(groupRef.current.scale.x, target, Math.min(1, delta * 7));
    groupRef.current.scale.setScalar(next);
  });

  return (
    <group ref={groupRef} scale={visible ? 1 : 0.001}>
      {trees.map(([x, y, z, s], i) => (
        <group key={i} position={[x, y, z]} scale={s}>
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.06, 0.32, 6]} />
            <meshStandardMaterial color={isThermal ? "#2d3748" : "#6b5444"} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.48, 0]} castShadow>
            <dodecahedronGeometry args={[0.3, 1]} />
            <meshStandardMaterial
              color={isThermal ? "#27825d" : "#51994c"}
              emissive={isThermal ? "#196647" : "#000000"}
              emissiveIntensity={isThermal ? 0.6 : 0}
              roughness={0.82}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function StreetCanopyTrees({ isThermal }: { isThermal: boolean }) {
  const spots: [number, number, number][] = useMemo(
    () => [
      [-6.8, -0.8, 0.85],
      [-6.6, 1.4, 0.95],
      [-6.4, 3.6, 0.8],
      [-1.8, 3.4, 1.0],
      [0.6, 3.8, 0.9],
      [2.8, 2.2, 0.85],
      [3.4, -0.8, 0.9],
      [-0.6, -4.6, 0.95],
      [1.8, -5.2, 0.8],
      [-4.2, -5.8, 0.85],
      [6.2, -2.4, 0.9],
      [5.8, 1.6, 0.85],
      [-8.4, -4.2, 0.75],
      [-3.5, 6.2, 0.9],
      [1.2, 6.8, 0.85],
    ],
    []
  );

  return (
    <group name="street_trees">
      {spots.map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.065, 0.44, 6]} />
            <meshStandardMaterial color={isThermal ? "#26303d" : "#6b5444"} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <dodecahedronGeometry args={[0.34, 1]} />
            <meshStandardMaterial
              color={isThermal ? "#1f5943" : "#5a9152"}
              emissive={isThermal ? "#123b2c" : "#000000"}
              emissiveIntensity={isThermal ? 0.35 : 0}
              roughness={0.86}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ZoneCalloutPin({
  zone,
  position,
  isCooled,
  isSelected,
  colorBlind,
  onToggle,
}: {
  zone: ZoneConfig;
  position: [number, number, number];
  isCooled: boolean;
  isSelected: boolean;
  colorBlind: boolean;
  onToggle: () => void;
}) {
  const { lang } = useThermo();
  const accent = getZoneAccent(isCooled, colorBlind);
  const deltaLabel = isCooled ? `-${Math.round(zone.coolingImpact * 2.7)}°C` : `+${zone.hotTempDelta}°C`;
  const title = isCooled ? zone.label[lang] : zone.hotLabel[lang];

  return (
    <Html position={position} center distanceFactor={18} zIndexRange={[10, 0]}>
      <div className="flex flex-col items-center pointer-events-auto">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className={`hud-glass flex items-center gap-2 rounded-full pl-2 pr-3.5 py-1.5 cursor-pointer transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 ${
            isSelected ? "ring-2 ring-white/60 scale-105" : ""
          }`}
          style={{ whiteSpace: "nowrap" }}
          aria-pressed={isCooled}
          aria-label={`${title} (${deltaLabel})`}
        >
          <span
            className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white"
            style={{ backgroundColor: accent, fontFamily: "var(--font-mono)" }}
          >
            {deltaLabel}
          </span>
          <span className="text-[12px] font-semibold" style={{ color: "var(--text-primary)" }}>
            {title}
          </span>
        </button>
        <div
          className="h-10 w-[1.5px] border-l border-dashed opacity-85"
          style={{ borderColor: accent }}
        />
        <span
          className="h-2.5 w-2.5 rounded-full border-2 border-white shadow-md"
          style={{ backgroundColor: accent, boxShadow: `0 0 10px ${accent}` }}
        />
      </div>
    </Html>
  );
}

interface ZoneBoundsInfo {
  zoneId: ZoneId;
  center: THREE.Vector3;
  size: THREE.Vector3;
  maxY: number;
  edgesGeometry: THREE.EdgesGeometry;
  worldMatrix: THREE.Matrix4;
}

function GriffintownRealModel({ sunIntensity }: { sunIntensity: number }) {
  const { mode, activeZones, toggleZone, selectedZoneIndex, reduceMotion, colorBlindScale } = useThermo();
  const [hoveredZone, setHoveredZone] = useState<ZoneId | null>(null);
  const isThermal = mode === "thermal";

  const gltf = useGLTF(MODEL_PATH);

  const textures = useMemo(() => {
    return {
      daylightWall: createFacadeTexture("daylight"),
      thermalWall: createFacadeTexture("thermal"),
      daylightGreen: createGreenRoofTexture(false),
      thermalGreen: createGreenRoofTexture(true),
    };
  }, []);

  const { modelScene, zoneBoundsMap } = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.scale.setScalar(MODEL_SCALE);
    cloned.updateMatrixWorld(true);

    const wholeBox = new THREE.Box3().setFromObject(cloned);
    const wholeCenter = new THREE.Vector3();
    wholeBox.getCenter(wholeCenter);
    cloned.position.set(-wholeCenter.x, -wholeBox.min.y, -wholeCenter.z);
    cloned.updateMatrixWorld(true);

    const boundsMap: Partial<Record<ZoneId, ZoneBoundsInfo>> = {};

    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;

      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => m.clone());
      } else if (obj.material) {
        obj.material = obj.material.clone();
      }

      const ownName = obj.name || "";
      const parentName = obj.parent?.name || "";
      const matchedZone = BUILDING_TO_ZONE[ownName] || BUILDING_TO_ZONE[parentName];

      if (matchedZone) {
        obj.userData.zoneId = matchedZone;
        if (!boundsMap[matchedZone]) {
          const b = new THREE.Box3().setFromObject(obj);
          const c = new THREE.Vector3();
          const s = new THREE.Vector3();
          b.getCenter(c);
          b.getSize(s);
          boundsMap[matchedZone] = {
            zoneId: matchedZone,
            center: c,
            size: s,
            maxY: b.max.y,
            edgesGeometry: new THREE.EdgesGeometry(obj.geometry, 26),
            worldMatrix: obj.matrixWorld.clone(),
          };
        }
      }
    });

    return { modelScene: cloned, zoneBoundsMap: boundsMap };
  }, [gltf.scene]);

  useEffect(() => {
    const wallTex = isThermal ? textures.thermalWall : textures.daylightWall;
    const greenTex = isThermal ? textures.thermalGreen : textures.daylightGreen;

    modelScene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const zoneId = obj.userData.zoneId as ZoneId | undefined;
      const isRoad =
        (obj.name || "").toLowerCase().includes("road") ||
        (obj.name || "").toLowerCase().includes("path") ||
        (obj.name || "").toLowerCase().includes("rue") ||
        (obj.parent?.name || "").toLowerCase().includes("road") ||
        (obj.parent?.name || "").toLowerCase().includes("path");

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

      for (const m of mats) {
        if (!(m instanceof THREE.MeshStandardMaterial)) continue;
        const matName = (m.name || "").toLowerCase();

        if (isRoad) {
          m.map = null;
          m.color.set(isThermal ? "#18202b" : "#b3afa5");
          m.emissive.set("#000000");
          m.emissiveIntensity = 0;
          m.roughness = 0.92;
          m.metalness = 0.02;
          m.needsUpdate = true;
          continue;
        }

        const isRoof = matName.includes("roof");

        if (zoneId && isRoof) {
          const isCooled = activeZones[zoneId];
          const accent = getZoneAccent(isCooled, colorBlindScale);
          m.map = isCooled ? greenTex : null;
          m.color.set(
            isCooled
              ? isThermal
                ? "#1f6146"
                : "#6ca864"
              : isThermal
                ? "#6e2e22"
                : "#d9a28c"
          );
          m.emissive.set(accent);
          m.emissiveIntensity = isThermal ? 0.55 : 0.14;
          m.roughness = isCooled ? 0.88 : 0.74;
          m.metalness = 0.05;
        } else if (isRoof) {
          m.map = null;
          m.color.set(isThermal ? "#1e2632" : "#dedad0");
          m.emissive.set("#000000");
          m.emissiveIntensity = 0;
          m.roughness = 0.88;
        } else {
          m.map = wallTex;
          m.color.set(
            zoneId
              ? isThermal
                ? "#2c3647"
                : "#ede9e0"
              : isThermal
                ? "#212936"
                : "#e3dfd5"
          );
          m.emissive.set(zoneId && isThermal ? "#131b26" : "#000000");
          m.emissiveIntensity = zoneId && isThermal ? 0.22 : 0;
          m.roughness = 0.82;
          m.metalness = 0.04;
        }
        m.needsUpdate = true;
      }
    });
  }, [modelScene, isThermal, activeZones, colorBlindScale, textures]);

  useEffect(() => {
    document.body.style.cursor = hoveredZone ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredZone]);

  const groundColor = isThermal ? "#0f141c" : "#cfcbc1";

  return (
    <group>
      {/* Dual-Mode Studio + Rim Lighting */}
      <ambientLight intensity={isThermal ? 0.48 : 0.74} />
      <hemisphereLight
        args={[isThermal ? "#5b799c" : "#fffaf0", isThermal ? "#0d1219" : "#b8b2a6", isThermal ? 0.62 : 0.85]}
      />
      <directionalLight
        position={[16, 24, 14]}
        intensity={isThermal ? 0.88 : sunIntensity}
        color={isThermal ? "#93c5fd" : "#fff4e2"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
      />
      {/* Subtle architectural rim light */}
      <directionalLight
        position={[-14, 10, -12]}
        intensity={isThermal ? 0.42 : 0.25}
        color={isThermal ? "#38bdf8" : "#fde68a"}
      />

      {/* Base Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[95, 95]} />
        <meshStandardMaterial color={groundColor} roughness={0.95} />
      </mesh>

      {/* Street-Level Griffintown Canopy Trees */}
      <StreetCanopyTrees isThermal={isThermal} />

      {/* Real Griffintown / ÉTS Blender + Blosm Model */}
      <primitive
        object={modelScene}
        onClick={(e: { stopPropagation: () => void; object: THREE.Object3D }) => {
          const z = e.object?.userData?.zoneId as ZoneId | undefined;
          if (z) {
            e.stopPropagation();
            toggleZone(z);
          }
        }}
        onPointerOver={(e: { stopPropagation: () => void; object: THREE.Object3D }) => {
          const z = e.object?.userData?.zoneId as ZoneId | undefined;
          if (z) {
            e.stopPropagation();
            setHoveredZone(z);
          }
        }}
        onPointerOut={() => setHoveredZone(null)}
      />

      {/* Glowing Roof Halos + Architectural Edges + Rooftop Trees + 3D Callout Pins */}
      {ZONES.map((zone, idx) => {
        const info = zoneBoundsMap[zone.id];
        if (!info) return null;
        const isCooled = activeZones[zone.id];
        const accent = getZoneAccent(isCooled, colorBlindScale);

        return (
          <group key={zone.id}>
            <ZoneRoofHalo
              center={info.center}
              size={info.size}
              maxY={info.maxY}
              color={accent}
              isThermal={isThermal}
              pulse={!reduceMotion}
            />

            <lineSegments
              geometry={info.edgesGeometry}
              matrixAutoUpdate={false}
              matrix={info.worldMatrix}
            >
              <lineBasicMaterial color={accent} transparent opacity={isThermal ? 0.75 : 0.55} />
            </lineSegments>

            <RooftopTrees bounds={info} visible={isCooled} isThermal={isThermal} />

            <ZoneCalloutPin
              zone={zone}
              position={[info.center.x, info.maxY + 1.35, info.center.z]}
              isCooled={isCooled}
              isSelected={selectedZoneIndex === idx}
              colorBlind={colorBlindScale}
              onToggle={() => toggleZone(zone.id)}
            />
          </group>
        );
      })}

      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={isThermal ? 0.38 : 0.26}
        scale={48}
        blur={2.2}
        far={12}
      />

      {/* Selective Post-Processing Bloom on Emissive Roof Halos */}
      <EffectComposer multisampling={4}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1.0}
          intensity={isThermal ? 0.95 : 0.32}
        />
      </EffectComposer>
    </group>
  );
}

useGLTF.preload(MODEL_PATH);

function CameraRig({ controlsRef }: { controlsRef: React.RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree();
  const { activeCamera, zoomNonce, zoomDirection, reduceMotion, markInteracted } = useThermo();

  useEffect(() => {
    const preset = CAMERA_PRESETS.find((p) => p.id === activeCamera) ?? CAMERA_PRESETS[0];
    const controls = controlsRef.current;
    if (reduceMotion) {
      camera.position.set(...preset.position);
      if (controls) {
        controls.target.set(...preset.target);
        controls.update();
      }
      return;
    }
    gsap.to(camera.position, {
      x: preset.position[0],
      y: preset.position[1],
      z: preset.position[2],
      duration: 1.0,
      ease: "power3.inOut",
    });
    if (controls) {
      gsap.to(controls.target, {
        x: preset.target[0],
        y: preset.target[1],
        z: preset.target[2],
        duration: 1.0,
        ease: "power3.inOut",
        onUpdate: () => controls.update(),
      });
    }
  }, [activeCamera, camera, controlsRef, reduceMotion]);

  useEffect(() => {
    if (zoomNonce === 0 || zoomDirection === 0) return;
    const controls = controlsRef.current;
    const target = controls ? controls.target : new THREE.Vector3(0, 0, 0);
    const dir = camera.position.clone().sub(target);
    const factor = zoomDirection > 0 ? 0.82 : 1.22;
    const nextDist = THREE.MathUtils.clamp(dir.length() * factor, 8, 36);
    const nextPos = target.clone().add(dir.normalize().multiplyScalar(nextDist));

    if (reduceMotion) {
      camera.position.copy(nextPos);
      controls?.update();
      return;
    }
    gsap.to(camera.position, {
      x: nextPos.x,
      y: nextPos.y,
      z: nextPos.z,
      duration: 0.45,
      ease: "power2.out",
      onUpdate: () => controls?.update(),
    });
  }, [zoomNonce, zoomDirection, camera, controlsRef, reduceMotion]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!reduceMotion}
      dampingFactor={0.07}
      minDistance={8}
      maxDistance={36}
      maxPolarAngle={Math.PI / 2.25}
      minPolarAngle={0.35}
      onStart={markInteracted}
    />
  );
}

export function GriffintownScene() {
  const { mode } = useThermo();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setShowDebug(new URLSearchParams(window.location.search).get("debug") === "1");
    }
  }, []);

  const { sunIntensity } = useControls(
    "Lighting",
    {
      sunIntensity: { value: 1.45, min: 0.4, max: 2.5, step: 0.05 },
    },
    { collapsed: true }
  );

  const bgHex = mode === "thermal" ? "#0e131b" : "#d6d3cb";

  return (
    <div className="fixed inset-0 w-screen h-dvh">
      <Leva hidden={!showDebug} collapsed />
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [13.5, 10.5, 14.2], fov: 36, near: 0.1, far: 140 }}
      >
        <color attach="background" args={[bgHex]} />
        <fog attach="fog" args={[bgHex, 28, 62]} />
        <Suspense fallback={null}>
          <GriffintownRealModel sunIntensity={sunIntensity} />
        </Suspense>
        <CameraRig controlsRef={controlsRef} />
      </Canvas>
    </div>
  );
}
