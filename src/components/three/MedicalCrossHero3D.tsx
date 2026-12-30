import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createCrossShape(armLength: number, armWidth: number, cornerRadius: number): THREE.Shape {
  const s = new THREE.Shape();
  const halfW = armWidth / 2;
  const r = Math.min(cornerRadius, halfW * 0.45);

  s.moveTo(-halfW + r, armLength);
  s.lineTo(halfW - r, armLength);
  s.quadraticCurveTo(halfW, armLength, halfW, armLength - r);
  s.lineTo(halfW, halfW);
  s.lineTo(armLength - r, halfW);
  s.quadraticCurveTo(armLength, halfW, armLength, halfW - r);
  s.lineTo(armLength, -halfW + r);
  s.quadraticCurveTo(armLength, -halfW, armLength - r, -halfW);
  s.lineTo(halfW, -halfW);
  s.lineTo(halfW, -armLength + r);
  s.quadraticCurveTo(halfW, -armLength, halfW - r, -armLength);
  s.lineTo(-halfW + r, -armLength);
  s.quadraticCurveTo(-halfW, -armLength, -halfW, -armLength + r);
  s.lineTo(-halfW, -halfW);
  s.lineTo(-armLength + r, -halfW);
  s.quadraticCurveTo(-armLength, -halfW, -armLength, -halfW + r);
  s.lineTo(-armLength, halfW - r);
  s.quadraticCurveTo(-armLength, halfW, -armLength + r, halfW);
  s.lineTo(-halfW, halfW);
  s.lineTo(-halfW, armLength - r);
  s.quadraticCurveTo(-halfW, armLength, -halfW + r, armLength);
  return s;
}

const StudioEnvironment: React.FC = () => {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new RoomEnvironment();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    return () => {
      scene.environment = null;
      envRT.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
};

const _dummy = new THREE.Object3D();

const FloatingSymbols: React.FC<{ isDark: boolean; reducedMotion: boolean }> = ({
  isDark,
  reducedMotion,
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const crossGeo = useMemo(() => {
    const shape = createCrossShape(0.24, 0.1, 0.025);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  }, []);

  const instances = useMemo(
    () => [
      { pos: [-2.6, 1.15, -1.0], speed: 0.65, scale: 0.72, phase: 0.2 },
      { pos: [2.7, 0.85, -1.3], speed: 0.55, scale: 0.68, phase: 1.5 },
      { pos: [-2.2, -1.2, -0.7], speed: 0.75, scale: 0.55, phase: 2.8 },
      { pos: [2.35, -1.1, -0.9], speed: 0.6, scale: 0.62, phase: 4.1 },
      { pos: [-1.45, 1.65, -2.0], speed: 0.45, scale: 0.48, phase: 0.9 },
      { pos: [1.55, 1.55, -1.8], speed: 0.5, scale: 0.52, phase: 3.3 },
      { pos: [0.2, -1.65, -1.9], speed: 0.58, scale: 0.45, phase: 5.0 },
      { pos: [-3.1, -0.1, -1.8], speed: 0.48, scale: 0.5, phase: 2.1 },
      { pos: [3.15, -0.15, -1.7], speed: 0.52, scale: 0.46, phase: 4.7 },
    ],
    []
  );

  const particlePositions = useMemo(() => {
    const count = 90;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2.0 + Math.random() * 2.8;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 3.8;
      arr[i * 3] = Math.cos(theta) * r;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = Math.sin(theta) * r * 0.6 - 0.5;
    }
    return arr;
  }, []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const tint = new THREE.Color();
    instances.forEach((_, idx) => {
      tint.set(idx % 2 === 0 ? (isDark ? "#2dd4bf" : "#0d9488") : isDark ? "#38bdf8" : "#1d5b9b");
      mesh.setColorAt(idx, tint);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [instances, isDark]);

  useEffect(() => {
    return () => {
      crossGeo.dispose();
    };
  }, [crossGeo]);

  useFrame((state) => {
    const t = reducedMotion ? 0 : state.clock.getElapsedTime();
    const mesh = meshRef.current;
    if (mesh) {
      instances.forEach((item, i) => {
        _dummy.position.set(
          item.pos[0] + Math.sin(t * item.speed * 0.7 + item.phase) * 0.14,
          item.pos[1] + Math.cos(t * item.speed + item.phase) * 0.18,
          item.pos[2]
        );
        _dummy.rotation.set(
          t * item.speed * 0.55 + item.phase,
          t * item.speed * 0.8 + item.phase,
          Math.sin(t * 0.3 + item.phase) * 0.3
        );
        _dummy.scale.setScalar(item.scale);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (particlesRef.current && !reducedMotion) {
      particlesRef.current.rotation.y = t * 0.045;
      particlesRef.current.rotation.x = Math.sin(t * 0.12) * 0.06;
    }
  });

  return (
    <>
      <instancedMesh
        ref={meshRef}
        args={[crossGeo, undefined, instances.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial
          metalness={0.55}
          roughness={0.28}
          transparent
          opacity={isDark ? 0.75 : 0.65}
        />
      </instancedMesh>
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={isDark ? 0.048 : 0.042}
          color={isDark ? "#5eead4" : "#0891b2"}
          transparent
          opacity={isDark ? 0.72 : 0.55}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </>
  );
};

const CompositeMedicalCross: React.FC<{
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  isDark: boolean;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
}> = ({ pointerRef, isDark, isSoftwareGl, reducedMotion }) => {
  const groupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);

  const geometries = useMemo(() => {
    // 1. Primary brushed titanium outer chassis
    const outerShape = createCrossShape(1.16, 0.58, 0.12);
    const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.055,
      bevelSegments: 4,
    });
    outerGeo.center();

    // 2. Inner recessed medical blue / teal optical core
    const coreShape = createCrossShape(0.96, 0.38, 0.08);
    const coreGeo = new THREE.ExtrudeGeometry(coreShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.025,
      bevelSegments: 3,
    });
    coreGeo.center();

    // 3. Center luminous emblem bar
    const heartCoreShape = createCrossShape(0.54, 0.18, 0.045);
    const heartCoreGeo = new THREE.ExtrudeGeometry(heartCoreShape, {
      depth: 0.51,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    heartCoreGeo.center();

    // 4. Precision glass plates on front/back faces
    const shieldShape = createCrossShape(1.06, 0.48, 0.1);
    const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    shieldGeo.center();

    return { outerGeo, coreGeo, heartCoreGeo, shieldGeo };
  }, []);

  useEffect(() => {
    return () => {
      geometries.outerGeo.dispose();
      geometries.coreGeo.dispose();
      geometries.heartCoreGeo.dispose();
      geometries.shieldGeo.dispose();
    };
  }, [geometries]);

  const pulseNodes = useMemo(
    () => [
      [0, 1.38, 0],
      [0, -1.38, 0],
      [1.38, 0, 0],
      [-1.38, 0, 0],
    ],
    []
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = reducedMotion ? 0 : state.clock.getElapsedTime();
    const g = groupRef.current;
    if (g) {
      const targetRotY = t * 0.42 + pointerRef.current.x * 0.55;
      const targetRotX = Math.sin(t * 0.5) * 0.1 + pointerRef.current.y * 0.35;
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, targetRotY, 4.5, delta);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, targetRotX, 4.5, delta);
      g.position.y = Math.sin(t * 1.1) * 0.08;
    }
    if (outerRingRef.current && !reducedMotion) {
      outerRingRef.current.rotation.z = t * 0.32;
      outerRingRef.current.rotation.x = Math.PI / 2.25 + Math.sin(t * 0.4) * 0.08;
    }
    if (innerRingRef.current && !reducedMotion) {
      innerRingRef.current.rotation.z = -t * 0.48;
      innerRingRef.current.rotation.y = Math.PI / 3.4;
    }
  });

  return (
    <group>
      <group ref={groupRef}>
        {/* Primary brushed titanium frame */}
        <mesh geometry={geometries.outerGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={isDark ? "#cbd5e1" : "#e2e8f0"}
            metalness={0.88}
            roughness={0.22}
            clearcoat={0.35}
            clearcoatRoughness={0.2}
          />
        </mesh>

        {/* Secondary medical blue-teal core */}
        <mesh geometry={geometries.coreGeo} castShadow>
          <meshPhysicalMaterial
            color={isDark ? "#0284c7" : "#1d5b9b"}
            metalness={0.35}
            roughness={0.18}
            clearcoat={0.9}
            clearcoatRoughness={0.08}
            emissive={isDark ? "#0369a1" : "#0a2540"}
            emissiveIntensity={isDark ? 0.35 : 0.15}
          />
        </mesh>

        {/* Accent luminous cyan/teal center inlay */}
        <mesh geometry={geometries.heartCoreGeo}>
          <meshStandardMaterial
            color="#2dd4bf"
            metalness={0.15}
            roughness={0.22}
            emissive="#14b8a6"
            emissiveIntensity={isDark ? 1.25 : 0.72}
          />
        </mesh>

        {/* Optical front & back crystal faceplates */}
        <mesh geometry={geometries.shieldGeo} position={[0, 0, 0.24]} renderOrder={2}>
          <meshPhysicalMaterial
            color="#a5f3fc"
            metalness={0}
            roughness={0.06}
            transmission={isSoftwareGl ? 0 : 0.85}
            transparent
            opacity={isSoftwareGl ? 0.24 : 0.92}
            ior={1.52}
            thickness={0.35}
            clearcoat={1}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={geometries.shieldGeo} position={[0, 0, -0.24]} renderOrder={2}>
          <meshPhysicalMaterial
            color="#a5f3fc"
            metalness={0}
            roughness={0.06}
            transmission={isSoftwareGl ? 0 : 0.85}
            transparent
            opacity={isSoftwareGl ? 0.24 : 0.92}
            ior={1.52}
            thickness={0.35}
            clearcoat={1}
            depthWrite={false}
          />
        </mesh>

        {/* Accent cardinal precision cap nodes */}
        {pulseNodes.map((pos, i) => (
          <mesh key={i} position={pos as [number, number, number]}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial
              color="#0d9488"
              metalness={0.85}
              roughness={0.18}
              emissive="#14b8a6"
              emissiveIntensity={0.45}
            />
          </mesh>
        ))}

        {/* Gyroscopic diagnostic orbital rings */}
        <mesh ref={outerRingRef} rotation={[Math.PI / 2.25, 0.2, 0]}>
          <torusGeometry args={[1.68, 0.022, 16, 84]} />
          <meshStandardMaterial
            color={isDark ? "#38bdf8" : "#1d5b9b"}
            metalness={0.78}
            roughness={0.22}
            emissive={isDark ? "#0ea5e9" : "#1d5b9b"}
            emissiveIntensity={0.35}
          />
        </mesh>

        <mesh ref={innerRingRef} rotation={[Math.PI / 3.4, Math.PI / 3.4, 0]}>
          <torusGeometry args={[1.92, 0.014, 12, 96]} />
          <meshStandardMaterial
            color="#2dd4bf"
            metalness={0.65}
            roughness={0.25}
            transparent
            opacity={0.78}
            emissive="#14b8a6"
            emissiveIntensity={0.55}
          />
        </mesh>
      </group>

      {/* Soft grounded radial contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.78, 0]}>
        <circleGeometry args={[1.65, 48]} />
        <meshBasicMaterial
          color={isDark ? "#020617" : "#0f172a"}
          transparent
          opacity={isDark ? 0.38 : 0.12}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

class WebGLErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface MedicalCrossHero3DProps {
  isDark: boolean;
  reducedMotion?: boolean;
  className?: string;
}

export const MedicalCrossHero3D: React.FC<MedicalCrossHero3DProps> = ({
  isDark,
  reducedMotion = false,
  className = "",
}) => {
  const pointerRef = useRef({ x: 0, y: 0 });
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerRef.current.x = nx;
    pointerRef.current.y = ny;
  };

  const handlePointerLeave = () => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  const fallback = (
    <div className="flex h-full w-full items-center justify-center">
      <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0A1D37] to-[#0D9488] text-white shadow-lg">
        <svg viewBox="0 0 64 64" className="h-14 w-14 fill-current">
          <rect x="24" y="8" width="16" height="48" rx="4" />
          <rect x="8" y="24" width="48" height="16" rx="4" />
        </svg>
      </div>
    </div>
  );

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative h-full w-full select-none ${className}`}
    >
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          dpr={isSoftwareGl ? 1 : [1, 2]}
          shadows={!isSoftwareGl}
          camera={{ position: [0, 0.15, 5.4], fov: 40 }}
          gl={{
            antialias: !isSoftwareGl,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
        >
          <StudioEnvironment />
          <hemisphereLight
            args={[isDark ? "#7dd3fc" : "#e0f2fe", isDark ? "#0f172a" : "#cbd5e1", isDark ? 0.75 : 1.05]}
          />
          <directionalLight
            position={[4.5, 5.5, 4.5]}
            intensity={isDark ? 1.8 : 2.1}
            color="#fff7ed"
            castShadow={!isSoftwareGl}
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0004}
          />
          <directionalLight
            position={[-4, 1.5, -3]}
            intensity={isDark ? 1.15 : 0.85}
            color="#2dd4bf"
          />
          <pointLight
            position={[0, 0, 2.2]}
            intensity={isDark ? 1.6 : 0.9}
            color="#38bdf8"
            distance={6}
            decay={2}
          />
          <CompositeMedicalCross
            pointerRef={pointerRef}
            isDark={isDark}
            isSoftwareGl={isSoftwareGl}
            reducedMotion={reducedMotion}
          />
          <FloatingSymbols isDark={isDark} reducedMotion={reducedMotion} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
};
