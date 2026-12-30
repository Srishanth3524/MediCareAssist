import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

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

function createCrossGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const l = 0.28;
  const w = 0.095;
  s.moveTo(-w, l);
  s.lineTo(w, l);
  s.lineTo(w, w);
  s.lineTo(l, w);
  s.lineTo(l, -w);
  s.lineTo(w, -w);
  s.lineTo(w, -l);
  s.lineTo(-w, -l);
  s.lineTo(-w, -w);
  s.lineTo(-l, -w);
  s.lineTo(-l, w);
  s.lineTo(-w, w);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 1,
  });
  geo.center();
  return geo;
}

const _mDummy = new THREE.Object3D();

const AmbientHealthcareField: React.FC<{ isDark: boolean; reducedMotion: boolean }> = ({
  isDark,
  reducedMotion,
}) => {
  const crossesRef = useRef<THREE.InstancedMesh>(null);
  const icosaRef = useRef<THREE.InstancedMesh>(null);
  const dustRef = useRef<THREE.Points>(null);
  const mouseRef = useRef({ x: 0, y: 0 });

  const crossGeo = useMemo(() => createCrossGeo(), []);
  const nodeGeo = useMemo(() => new THREE.IcosahedronGeometry(0.18, 0), []);

  const crossSeeds = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        x: (Math.sin(i * 1.9) * 0.5 + ((i % 5) - 2) * 0.24) * 11,
        y: (Math.cos(i * 1.4) * 0.5 + ((i % 3) - 1) * 0.35) * 6.5,
        z: -3.5 - (i % 5) * 1.4,
        scale: 0.45 + (i % 4) * 0.16,
        speed: 0.22 + (i % 3) * 0.08,
        phase: i * 0.85,
      })),
    []
  );

  const nodeSeeds = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        x: Math.cos(i * 2.1) * 8.5,
        y: Math.sin(i * 1.7) * 4.8,
        z: -4.2 - (i % 4) * 1.2,
        scale: 0.6 + (i % 3) * 0.28,
        speed: 0.18 + (i % 4) * 0.05,
        phase: i * 1.1,
      })),
    []
  );

  const dustPositions = useMemo(() => {
    const count = 80;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 18;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 11;
      arr[i * 3 + 2] = -2 - Math.random() * 8;
    }
    return arr;
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      crossGeo.dispose();
      nodeGeo.dispose();
    };
  }, [crossGeo, nodeGeo]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = reducedMotion ? 0 : state.clock.getElapsedTime();

    state.camera.position.x = THREE.MathUtils.damp(
      state.camera.position.x,
      mouseRef.current.x * 0.55,
      2.2,
      delta
    );
    state.camera.position.y = THREE.MathUtils.damp(
      state.camera.position.y,
      -mouseRef.current.y * 0.35,
      2.2,
      delta
    );
    state.camera.lookAt(0, 0, -4);

    if (crossesRef.current) {
      crossSeeds.forEach((item, i) => {
        _mDummy.position.set(
          item.x + Math.sin(t * item.speed + item.phase) * 0.35,
          item.y + Math.cos(t * item.speed * 0.8 + item.phase) * 0.4,
          item.z
        );
        _mDummy.rotation.set(t * item.speed * 0.5 + item.phase, t * item.speed * 0.7, 0);
        _mDummy.scale.setScalar(item.scale);
        _mDummy.updateMatrix();
        crossesRef.current!.setMatrixAt(i, _mDummy.matrix);
      });
      crossesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (icosaRef.current) {
      nodeSeeds.forEach((item, i) => {
        _mDummy.position.set(
          item.x + Math.cos(t * item.speed + item.phase) * 0.4,
          item.y + Math.sin(t * item.speed + item.phase) * 0.3,
          item.z
        );
        _mDummy.rotation.set(t * item.speed * 0.4, t * item.speed * 0.5, t * 0.12);
        _mDummy.scale.setScalar(item.scale);
        _mDummy.updateMatrix();
        icosaRef.current!.setMatrixAt(i, _mDummy.matrix);
      });
      icosaRef.current.instanceMatrix.needsUpdate = true;
    }

    if (dustRef.current && !reducedMotion) {
      dustRef.current.rotation.y = t * 0.015;
    }
  });

  return (
    <>
      <ambientLight intensity={isDark ? 0.65 : 0.85} />
      <directionalLight position={[5, 8, 5]} intensity={isDark ? 0.9 : 1.0} color="#e0f2fe" />
      <directionalLight position={[-6, -4, 2]} intensity={0.5} color="#2dd4bf" />

      <instancedMesh ref={crossesRef} args={[crossGeo, undefined, crossSeeds.length]} frustumCulled={false}>
        <meshStandardMaterial
          color={isDark ? "#0ea5e9" : "#1d5b9b"}
          metalness={0.35}
          roughness={0.35}
          transparent
          opacity={isDark ? 0.2 : 0.11}
        />
      </instancedMesh>

      <instancedMesh ref={icosaRef} args={[nodeGeo, undefined, nodeSeeds.length]} frustumCulled={false}>
        <meshStandardMaterial
          color={isDark ? "#14b8a6" : "#0d9488"}
          metalness={0.2}
          roughness={0.4}
          wireframe
          transparent
          opacity={isDark ? 0.22 : 0.12}
        />
      </instancedMesh>

      <points ref={dustRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dustPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.065}
          color={isDark ? "#38bdf8" : "#0891b2"}
          transparent
          opacity={isDark ? 0.32 : 0.18}
          depthWrite={false}
        />
      </points>
    </>
  );
};

interface HealthcareBackground3DProps {
  isDark: boolean;
  reducedMotion?: boolean;
}

export const HealthcareBackground3D: React.FC<HealthcareBackground3DProps> = ({
  isDark,
  reducedMotion = false,
}) => {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <Canvas
        dpr={isSoftwareGl ? 1 : [1, 1.5]}
        camera={{ position: [0, 0, 4], fov: 50 }}
        gl={{ antialias: !isSoftwareGl, alpha: true, powerPreference: "low-power" }}
      >
        <AmbientHealthcareField isDark={isDark} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
};
