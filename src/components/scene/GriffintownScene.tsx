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
import { createFacadeTexture, createGreenRoofTexture, ensureBoxUVs } from "./architecturalMaterials";

const MODEL_PATH = "/models/griffintown.glb";
const MODEL_SCALE = 0.06; // Blosm meters -> ~21 world units wide

/**
 * Matches real Blosm ÉTS / Griffintown node names even after Three.js GLTFLoader
 * sanitizes spaces/hyphens into underscores or appends _1 / _2 for multi-material primitives.
 */
function matchZoneId(rawName: string): ZoneId | null {
  const n = rawName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  if (n.includes("zone green roof") || n.includes("pavillon a")) return "zone_green_roof";
  if (n.includes("zone street canopy") || n.includes("pavillon b")) return "zone_street_canopy";
  if (n.includes("zone pocket park") || n.includes("brasserie dow")) return "zone_pocket_park";
  if (n.includes("zone ruelle verte") || n.includes("pavillon d")) return "zone_ruelle_verte";
  return null;
}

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
  const baseIntensity = isThermal ? 2.6 : 1.45;

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    if (!pulse) {
      matRef.current.emissiveIntensity = baseIntensity;
      return;
    }
    matRef.current.emissiveIntensity =
      baseIntensity + Math.sin(clock.elapsedTime * 2.4) * (isThermal ? 0.6 : 0.25);
  });

  const w = Math.max(0.8, size.x * 0.96);
  const d = Math.max(0.8, size.z * 0.96);
  const t = 0.095;
  const h = 0.07;
  const y = maxY + 0.05;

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
    const rx = Math.max(0.45, bounds.size.x * 0.32);
    const rz = Math.max(0.45, bounds.size.z * 0.32);
    const offsets = [
      [-0.75, -0.65, 0.85],
      [0.65, -0.55, 0.72],
      [-0.55, 0.65, 0.9],
      [0.75, 0.6, 0.78],
      [0.0, 0.05, 0.98],
      [-0.1, -0.8, 0.68],
      [0.35, 0.15, 0.65],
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
            <meshStandardMaterial color={isThermal ? "#334155" : "#6b5444"} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.48, 0]} castShadow>
            <dodecahedronGeometry args={[0.3, 1]} />
            <meshStandardMaterial
              color={isThermal ? "#2aa373" : "#51994c"}
              emissive={isThermal ? "#1a7a54" : "#000000"}
              emissiveIntensity={isThermal ? 0.65 : 0}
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
            <meshStandardMaterial color={isThermal ? "#2d3948" : "#6b5444"} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <dodecahedronGeometry args={[0.34, 1]} />
            <meshStandardMaterial
              color={isThermal ? "#226b50" : "#5a9152"}
              emissive={isThermal ? "#144734" : "#000000"}
              emissiveIntensity={isThermal ? 0.4 : 0}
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
  edgesList: { geometry: THREE.EdgesGeometry; matrix: THREE.Matrix4 }[];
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

  const { modelScene, zoneBoundsMap, ambientEdges } = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    cloned.scale.setScalar(MODEL_SCALE);
    cloned.updateMatrixWorld(true);

    const wholeBox = new THREE.Box3().setFromObject(cloned);
    const wholeCenter = new THREE.Vector3();
    wholeBox.getCenter(wholeCenter);
    cloned.position.set(-wholeCenter.x, -wholeBox.min.y, -wholeCenter.z);
    cloned.updateMatrixWorld(true);

    const zoneBoxes: Partial<Record<ZoneId, THREE.Box3>> = {};
    const zoneEdges: Partial<Record<ZoneId, { geometry: THREE.EdgesGeometry; matrix: THREE.Matrix4 }[]>> = {};
    const contextEdges: { geometry: THREE.EdgesGeometry; matrix: THREE.Matrix4 }[] = [];

    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;

      // Clone geometry and compute real-world box UVs (Blosm exports POSITION + NORMAL without UV)
      obj.geometry = obj.geometry.clone();
      ensureBoxUVs(obj.geometry, 20);

      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => m.clone());
      } else if (obj.material) {
        obj.material = obj.material.clone();
      }

      // Match zone by checking mesh name, parent name, and grandparent name
      const matchedZone =
        matchZoneId(obj.name || "") ||
        matchZoneId(obj.parent?.name || "") ||
        matchZoneId(obj.parent?.parent?.name || "");

      const isRoad =
        (obj.name || "").toLowerCase().includes("road") ||
        (obj.name || "").toLowerCase().includes("path") ||
        (obj.name || "").toLowerCase().includes("rue") ||
        (obj.parent?.name || "").toLowerCase().includes("road") ||
        (obj.parent?.name || "").toLowerCase().includes("path");

      if (matchedZone && !isRoad) {
        obj.userData.zoneId = matchedZone;
        const b = new THREE.Box3().setFromObject(obj);
        if (!zoneBoxes[matchedZone]) {
          zoneBoxes[matchedZone] = b.clone();
          zoneEdges[matchedZone] = [];
        } else {
          zoneBoxes[matchedZone]!.union(b);
        }
        zoneEdges[matchedZone]!.push({
          geometry: new THREE.EdgesGeometry(obj.geometry, 28),
          matrix: obj.matrixWorld.clone(),
        });
      } else if (!isRoad) {
        contextEdges.push({
          geometry: new THREE.EdgesGeometry(obj.geometry, 32),
          matrix: obj.matrixWorld.clone(),
        });
      }
    });

    const boundsMap: Partial<Record<ZoneId, ZoneBoundsInfo>> = {};
    for (const [zId, box] of Object.entries(zoneBoxes) as [ZoneId, THREE.Box3][]) {
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(size);
      boundsMap[zId] = {
        zoneId: zId,
        center,
        size,
        maxY: box.max.y,
        edgesList: zoneEdges[zId] || [],
      };
    }

    return { modelScene: cloned, zoneBoundsMap: boundsMap, ambientEdges: contextEdges };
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
          m.color.set(isThermal ? "#1e2736" : "#b3afa5");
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
                ? "#227554"
                : "#6ca864"
              : isThermal
                ? "#8c3727"
                : "#d99f89"
          );
          m.emissive.set(accent);
          m.emissiveIntensity = isThermal ? 0.72 : 0.18;
          m.roughness = isCooled ? 0.86 : 0.72;
          m.metalness = 0.05;
        } else if (isRoof) {
          m.map = null;
          m.color.set(isThermal ? "#242e3d" : "#dedad0");
          m.emissive.set("#000000");
          m.emissiveIntensity = 0;
          m.roughness = 0.88;
        } else {
          // Architectural facade wall with crisp procedural window grid
          m.map = wallTex;
          m.color.set("#ffffff");
          m.emissive.set(isThermal ? "#182230" : "#000000");
          m.emissiveIntensity = isThermal ? 0.25 : 0;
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

  const groundColor = isThermal ? "#111822" : "#cfcbc1";

  return (
    <group>
      {/* Dual-Mode Studio + Rim Lighting */}
      <ambientLight intensity={isThermal ? 0.72 : 0.78} />
      <hemisphereLight
        args={[isThermal ? "#7094bd" : "#fffaf0", isThermal ? "#141c27" : "#b8b2a6", isThermal ? 0.85 : 0.88]}
      />
      <directionalLight
        position={[16, 24, 14]}
        intensity={isThermal ? 1.15 : sunIntensity}
        color={isThermal ? "#a5cdfc" : "#fff4e2"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
      />
      <directionalLight
        position={[-14, 12, -12]}
        intensity={isThermal ? 0.58 : 0.28}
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

      {/* Crisp Subtle Architectural Wireframe Outlines on Surrounding Context Buildings */}
      {ambientEdges.map((edge, i) => (
        <lineSegments key={i} geometry={edge.geometry} matrixAutoUpdate={false} matrix={edge.matrix}>
          <lineBasicMaterial
            color={isThermal ? "#465872" : "#a8a397"}
            transparent
            opacity={isThermal ? 0.42 : 0.35}
          />
        </lineSegments>
      ))}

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

            {info.edgesList.map((edge, i) => (
              <lineSegments key={i} geometry={edge.geometry} matrixAutoUpdate={false} matrix={edge.matrix}>
                <lineBasicMaterial color={accent} transparent opacity={isThermal ? 0.9 : 0.72} />
              </lineSegments>
            ))}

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
        <Bloom mipmapBlur luminanceThreshold={1.0} intensity={isThermal ? 0.95 : 0.32} />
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

  const bgHex = mode === "thermal" ? "#0f151e" : "#d6d3cb";

  return (
    <div className="fixed inset-0 w-screen h-dvh">
      <Leva hidden={!showDebug} collapsed />
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [13.5, 10.5, 14.2], fov: 36, near: 0.1, far: 140 }}
      >
        <color attach="background" args={[bgHex]} />
        <fog attach="fog" args={[bgHex, 28, 64]} />
        <Suspense fallback={null}>
          <GriffintownRealModel sunIntensity={sunIntensity} />
        </Suspense>
        <CameraRig controlsRef={controlsRef} />
      </Canvas>
    </div>
  );
}
