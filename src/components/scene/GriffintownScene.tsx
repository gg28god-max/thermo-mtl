"use client";

import React, { useRef, useEffect, useState, useMemo } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html, ContactShadows, RoundedBox } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import gsap from "gsap";
import { Leva, useControls } from "leva";
import { useThermo } from "@/context/ThermoContext";
import { CAMERA_PRESETS, ZONES, ZoneConfig } from "@/data/thermoData";

function getZoneAccent(isCooled: boolean, colorBlind: boolean): string {
  if (colorBlind) {
    return isCooled ? "#3b82f6" : "#f97316";
  }
  return isCooled ? "#34c38f" : "#ec5e45";
}

function GlowOutline({
  width,
  depth,
  y,
  color,
  pulse,
}: {
  width: number;
  depth: number;
  y: number;
  color: string;
  pulse: boolean;
}) {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    if (!pulse) {
      matRef.current.emissiveIntensity = 1.6;
      return;
    }
    matRef.current.emissiveIntensity = 1.35 + Math.sin(clock.elapsedTime * 2.6) * 0.45;
  });

  const t = 0.08;
  const h = 0.06;
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0, depth / 2]}>
        <boxGeometry args={[width + t, h, t]} />
        <meshStandardMaterial ref={matRef} color={color} emissive={color} emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -depth / 2]}>
        <boxGeometry args={[width + t, h, t]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
      <mesh position={[width / 2, 0, 0]}>
        <boxGeometry args={[t, h, depth]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
      <mesh position={[-width / 2, 0, 0]}>
        <boxGeometry args={[t, h, depth]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
    </group>
  );
}

function TreeCluster({
  positions,
  visible,
  isThermal,
}: {
  positions: [number, number, number, number][];
  visible: boolean;
  isThermal: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { reduceMotion } = useThermo();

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
      {positions.map(([x, y, z, s], i) => (
        <group key={i} position={[x, y, z]} scale={s}>
          <mesh position={[0, 0.25, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.09, 0.5, 6]} />
            <meshStandardMaterial color={isThermal ? "#2d3748" : "#6b5444"} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.72, 0]} castShadow>
            <dodecahedronGeometry args={[0.42, 1]} />
            <meshStandardMaterial
              color={isThermal ? "#256d4e" : "#4f8f4b"}
              emissive={isThermal ? "#164e38" : "#000000"}
              emissiveIntensity={isThermal ? 0.45 : 0}
              roughness={0.85}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ZoneCalloutPin({
  zone,
  isCooled,
  isSelected,
  colorBlind,
  onToggle,
}: {
  zone: ZoneConfig;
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
    <Html position={zone.pinPosition} center distanceFactor={16} zIndexRange={[10, 0]}>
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
        {/* Dashed vertical stem + glowing anchor dot */}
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

function GriffintownBlock({ sunIntensity }: { sunIntensity: number }) {
  const { mode, activeZones, toggleZone, selectedZoneIndex, reduceMotion, colorBlindScale } = useThermo();
  const [hovered, setHovered] = useState<string | null>(null);
  const isThermal = mode === "thermal";

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered]);

  const groundColor = isThermal ? "#131922" : "#cdc9bf";
  const roadColor = isThermal ? "#1b2330" : "#b3afa5";
  const contextBldgColor = isThermal ? "#202936" : "#e6e3da";
  const heroBldgBody = isThermal ? "#283240" : "#dcd7cc";

  const surroundingBuildings = useMemo(
    () => [
      { pos: [-9.2, 1.3, -6.2] as [number, number, number], size: [4.2, 2.6, 3.4] as [number, number, number] },
      { pos: [-9.2, 1.1, 0.2] as [number, number, number], size: [3.6, 2.2, 4.4] as [number, number, number] },
      { pos: [-8.8, 0.9, 6.8] as [number, number, number], size: [4.4, 1.8, 3.6] as [number, number, number] },
      { pos: [0.4, 1.5, -8.2] as [number, number, number], size: [6.4, 3.0, 3.2] as [number, number, number] },
      { pos: [9.4, 1.6, -6.4] as [number, number, number], size: [4.4, 3.2, 3.8] as [number, number, number] },
      { pos: [9.6, 1.2, 1.4] as [number, number, number], size: [3.8, 2.4, 5.2] as [number, number, number] },
      { pos: [8.4, 1.0, 7.6] as [number, number, number], size: [5.0, 2.0, 3.4] as [number, number, number] },
      { pos: [1.6, 0.9, 8.2] as [number, number, number], size: [4.2, 1.8, 3.0] as [number, number, number] },
    ],
    []
  );

  const zGreen = activeZones.zone_green_roof;
  const zPark = activeZones.zone_pocket_park;
  const zRuelle = activeZones.zone_ruelle_verte;
  const zStreet = activeZones.zone_street_canopy;

  return (
    <group>
      {/* Lighting */}
      <ambientLight intensity={isThermal ? 0.55 : 0.72} />
      <hemisphereLight
        args={[isThermal ? "#4b6584" : "#fff9ef", isThermal ? "#0f141c" : "#b8b2a6", isThermal ? 0.65 : 0.85]}
      />
      <directionalLight
        position={[14, 22, 12]}
        intensity={isThermal ? 0.85 : sunIntensity}
        color={isThermal ? "#93c5fd" : "#fff5e4"}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />

      {/* Base City Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[64, 64]} />
        <meshStandardMaterial color={groundColor} roughness={0.95} />
      </mesh>

      {/* Griffintown Street Corridors (Notre-Dame Ouest, Peel, William) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -5.2]} receiveShadow>
        <planeGeometry args={[48, 2.2]} />
        <meshStandardMaterial color={roadColor} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 5.4]} receiveShadow>
        <planeGeometry args={[48, 2.0]} />
        <meshStandardMaterial color={roadColor} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-6.4, 0.006, 0]} receiveShadow>
        <planeGeometry args={[2.0, 48]} />
        <meshStandardMaterial color={roadColor} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6.8, 0.006, 0]} receiveShadow>
        <planeGeometry args={[2.0, 48]} />
        <meshStandardMaterial color={roadColor} roughness={0.9} />
      </mesh>

      {/* Surrounding Griffintown Context Buildings */}
      {surroundingBuildings.map((b, i) => (
        <RoundedBox key={i} args={b.size} radius={0.08} smoothness={2} position={b.pos} castShadow receiveShadow>
          <meshStandardMaterial color={contextBldgColor} roughness={0.85} />
        </RoundedBox>
      ))}

      {/* ================================================================ */}
      {/* ZONE 1: zone_green_roof (ÉTS / Griffintown East U-Shaped Building) */}
      {/* ================================================================ */}
      <group
        name="zone_green_roof"
        position={[3.8, 0, -2.0]}
        onClick={(e) => {
          e.stopPropagation();
          toggleZone("zone_green_roof");
        }}
        onPointerOver={() => setHovered("zone_green_roof")}
        onPointerOut={() => setHovered(null)}
      >
        <RoundedBox args={[4.4, 2.6, 3.6]} radius={0.08} smoothness={2} position={[0, 1.3, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={heroBldgBody} roughness={0.78} />
        </RoundedBox>
        {/* Roof Surface */}
        <mesh position={[0, 2.64, 0]} receiveShadow>
          <boxGeometry args={[4.15, 0.08, 3.35]} />
          <meshStandardMaterial
            color={
              zGreen
                ? isThermal
                  ? "#1e4b39"
                  : "#5b9a58"
                : isThermal
                  ? "#592820"
                  : "#c89f8d"
            }
            emissive={getZoneAccent(zGreen, colorBlindScale)}
            emissiveIntensity={isThermal ? 0.35 : 0.08}
            roughness={0.85}
          />
        </mesh>
        <GlowOutline
          width={4.25}
          depth={3.45}
          y={2.7}
          color={getZoneAccent(zGreen, colorBlindScale)}
          pulse={!reduceMotion}
        />
        <TreeCluster
          visible={zGreen}
          isThermal={isThermal}
          positions={[
            [-1.2, 2.68, -0.8, 0.55],
            [0.9, 2.68, -0.7, 0.5],
            [-0.4, 2.68, 0.8, 0.6],
            [1.3, 2.68, 0.7, 0.45],
          ]}
        />
      </group>

      {/* ================================================================ */}
      {/* ZONE 2: zone_pocket_park (Central De-Paved Pocket Park)          */}
      {/* ================================================================ */}
      <group
        name="zone_pocket_park"
        position={[0.4, 0, 1.4]}
        onClick={(e) => {
          e.stopPropagation();
          toggleZone("zone_pocket_park");
        }}
        onPointerOver={() => setHovered("zone_pocket_park")}
        onPointerOut={() => setHovered(null)}
      >
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[4.2, 0.12, 3.6]} />
          <meshStandardMaterial
            color={
              zPark
                ? isThermal
                  ? "#1a4232"
                  : "#73ac6b"
                : isThermal
                  ? "#4c241d"
                  : "#b6a59c"
            }
            emissive={getZoneAccent(zPark, colorBlindScale)}
            emissiveIntensity={isThermal ? 0.3 : 0.06}
            roughness={0.9}
          />
        </mesh>
        <GlowOutline
          width={4.25}
          depth={3.65}
          y={0.14}
          color={getZoneAccent(zPark, colorBlindScale)}
          pulse={!reduceMotion}
        />
        <TreeCluster
          visible={zPark}
          isThermal={isThermal}
          positions={[
            [-1.1, 0.12, -0.7, 1.05],
            [0.2, 0.12, -0.2, 1.25],
            [1.2, 0.12, 0.8, 0.95],
            [-0.8, 0.12, 0.9, 0.85],
          ]}
        />
      </group>

      {/* ================================================================ */}
      {/* ZONE 3: zone_ruelle_verte (Montreal Green Alley · Rue William)   */}
      {/* ================================================================ */}
      <group
        name="zone_ruelle_verte"
        position={[-3.2, 0, 3.2]}
        onClick={(e) => {
          e.stopPropagation();
          toggleZone("zone_ruelle_verte");
        }}
        onPointerOver={() => setHovered("zone_ruelle_verte")}
        onPointerOut={() => setHovered(null)}
      >
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[3.4, 0.1, 2.2]} />
          <meshStandardMaterial
            color={
              zRuelle
                ? isThermal
                  ? "#1a4232"
                  : "#6da669"
                : isThermal
                  ? "#4f251e"
                  : "#b09d94"
            }
            emissive={getZoneAccent(zRuelle, colorBlindScale)}
            emissiveIntensity={isThermal ? 0.3 : 0.06}
            roughness={0.9}
          />
        </mesh>
        <GlowOutline
          width={3.45}
          depth={2.25}
          y={0.13}
          color={getZoneAccent(zRuelle, colorBlindScale)}
          pulse={!reduceMotion}
        />
        <TreeCluster
          visible={zRuelle}
          isThermal={isThermal}
          positions={[
            [-1.0, 0.1, 0.1, 0.8],
            [0.0, 0.1, -0.2, 0.9],
            [1.0, 0.1, 0.2, 0.75],
          ]}
        />
      </group>

      {/* ================================================================ */}
      {/* ZONE 4: zone_street_canopy (Hot Heritage Roof -> Cool Roof)      */}
      {/* ================================================================ */}
      <group
        name="zone_street_canopy"
        position={[-3.4, 0, -1.6]}
        onClick={(e) => {
          e.stopPropagation();
          toggleZone("zone_street_canopy");
        }}
        onPointerOver={() => setHovered("zone_street_canopy")}
        onPointerOut={() => setHovered(null)}
      >
        <RoundedBox args={[4.4, 2.2, 4.0]} radius={0.08} smoothness={2} position={[0, 1.1, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={heroBldgBody} roughness={0.8} />
        </RoundedBox>
        <mesh position={[0, 2.24, 0]} receiveShadow>
          <boxGeometry args={[4.15, 0.08, 3.75]} />
          <meshStandardMaterial
            color={
              zStreet
                ? isThermal
                  ? "#234f44"
                  : "#eef3f1"
                : isThermal
                  ? "#5e291f"
                  : "#d2a28f"
            }
            emissive={getZoneAccent(zStreet, colorBlindScale)}
            emissiveIntensity={isThermal ? 0.38 : 0.1}
            roughness={0.75}
          />
        </mesh>
        <GlowOutline
          width={4.25}
          depth={3.85}
          y={2.3}
          color={getZoneAccent(zStreet, colorBlindScale)}
          pulse={!reduceMotion}
        />
        <TreeCluster
          visible={zStreet}
          isThermal={isThermal}
          positions={[
            [-2.5, 0.02, -1.2, 0.9],
            [-2.5, 0.02, 0.2, 1.0],
            [-2.5, 0.02, 1.5, 0.85],
          ]}
        />
      </group>

      {/* Floating 3D Callout Pins */}
      {ZONES.map((zone, idx) => (
        <ZoneCalloutPin
          key={zone.id}
          zone={zone}
          isCooled={activeZones[zone.id]}
          isSelected={selectedZoneIndex === idx}
          colorBlind={colorBlindScale}
          onToggle={() => toggleZone(zone.id)}
        />
      ))}

      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={isThermal ? 0.35 : 0.28}
        scale={36}
        blur={2.2}
        far={10}
      />
    </group>
  );
}

function CameraRig({ controlsRef }: { controlsRef: React.RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree();
  const { activeCamera, zoomNonce, zoomDirection, reduceMotion, markInteracted } = useThermo();

  // Fly to Cam 1 / 2 / 3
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

  // Handle +/- zoom buttons
  useEffect(() => {
    if (zoomNonce === 0 || zoomDirection === 0) return;
    const controls = controlsRef.current;
    const target = controls ? controls.target : new THREE.Vector3(0, 0, 0);
    const dir = camera.position.clone().sub(target);
    const factor = zoomDirection > 0 ? 0.82 : 1.22;
    const nextDist = THREE.MathUtils.clamp(dir.length() * factor, 7, 28);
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
      minDistance={7}
      maxDistance={28}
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

  const bgHex = mode === "thermal" ? "#11161e" : "#d6d3cb";

  return (
    <div className="fixed inset-0 w-screen h-dvh">
      <Leva hidden={!showDebug} collapsed />
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [13.5, 11.2, 14.5], fov: 36, near: 0.1, far: 120 }}
      >
        <color attach="background" args={[bgHex]} />
        <fog attach="fog" args={[bgHex, 24, 52]} />
        <GriffintownBlock sunIntensity={sunIntensity} />
        <CameraRig controlsRef={controlsRef} />
      </Canvas>
    </div>
  );
}
