import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

// A persistent, ambient 3D lattice that lives behind the entire UI.
// Slow rotation, breathing nodes, thought-pulses crawling along edges.
// Tuned to feel like staring into the AI's consciousness — never demanding,
// always moving. Smooth enough to leave on a second monitor for hours.

const NODE_COUNT = 140;
const SPHERE_R = 5.6;
const CONNECT_RADIUS = 1.9;

function fibSphere(n: number, r: number): [number, number, number][] {
  const pts: [number, number, number][] = [];
  const phi = Math.PI * (Math.sqrt(5) - 1);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / Math.max(1, n - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = phi * i;
    pts.push([Math.cos(theta) * radius * r, y * r, Math.sin(theta) * radius * r]);
  }
  return pts;
}

export function NeuralLattice() {
  return (
    <Canvas
      camera={{ position: [0, 0, 14], fov: 50 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <ambientLight intensity={0.4} />
      <Lattice />
      <FarDust />
    </Canvas>
  );
}

function Lattice() {
  const group = useRef<THREE.Group>(null);

  const { positions, edges, nodeGeom } = useMemo(() => {
    const pos = fibSphere(NODE_COUNT, SPHERE_R);
    // Slight radial jitter so it doesn't look like a perfect ball
    const jittered = pos.map(([x, y, z]) => {
      const j = 0.85 + Math.random() * 0.3;
      return [x * j, y * j, z * j] as [number, number, number];
    });
    const es: { a: number; b: number; len: number }[] = [];
    for (let i = 0; i < jittered.length; i++) {
      for (let k = i + 1; k < jittered.length; k++) {
        const dx = jittered[i][0] - jittered[k][0];
        const dy = jittered[i][1] - jittered[k][1];
        const dz = jittered[i][2] - jittered[k][2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < CONNECT_RADIUS) es.push({ a: i, b: k, len: d });
      }
    }
    const ng = new THREE.SphereGeometry(0.05, 10, 10);
    return { positions: jittered, edges: es, nodeGeom: ng };
  }, []);

  // Edge line segments as a single BufferGeometry
  const edgeGeom = useMemo(() => {
    const arr = new Float32Array(edges.length * 6);
    for (let i = 0; i < edges.length; i++) {
      const a = positions[edges[i].a];
      const b = positions[edges[i].b];
      arr.set([a[0], a[1], a[2], b[0], b[1], b[2]], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return g;
  }, [positions, edges]);

  // Instanced nodes
  const inst = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const phases = useMemo(
    () => positions.map(() => Math.random() * Math.PI * 2),
    [positions]
  );

  // Thought-pulses: small glowing dots traveling along random edges
  const pulseCount = 24;
  const pulses = useRef(
    Array.from({ length: pulseCount }, () => ({
      edge: Math.floor(Math.random() * Math.max(1, edges.length)),
      t: Math.random(),
      speed: 0.15 + Math.random() * 0.35,
    }))
  );
  const pulseInst = useRef<THREE.InstancedMesh>(null);

  useFrame((_, dt) => {
    if (group.current) {
      group.current.rotation.y += dt * 0.025;
      group.current.rotation.x += dt * 0.008;
    }

    // Breathing nodes
    if (inst.current) {
      const t = performance.now() * 0.001;
      for (let i = 0; i < positions.length; i++) {
        const [x, y, z] = positions[i];
        const s = 0.7 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.8 + phases[i]));
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        inst.current.setMatrixAt(i, dummy.matrix);
      }
      inst.current.instanceMatrix.needsUpdate = true;
    }

    // Pulses
    if (pulseInst.current && edges.length) {
      for (let i = 0; i < pulses.current.length; i++) {
        const p = pulses.current[i];
        p.t += dt * p.speed;
        if (p.t >= 1) {
          p.t = 0;
          p.edge = Math.floor(Math.random() * edges.length);
          p.speed = 0.15 + Math.random() * 0.35;
        }
        const e = edges[p.edge];
        const a = positions[e.a];
        const b = positions[e.b];
        const x = a[0] + (b[0] - a[0]) * p.t;
        const y = a[1] + (b[1] - a[1]) * p.t;
        const z = a[2] + (b[2] - a[2]) * p.t;
        dummy.position.set(x, y, z);
        const s = 0.6 + 0.4 * Math.sin(p.t * Math.PI);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        pulseInst.current.setMatrixAt(i, dummy.matrix);
      }
      pulseInst.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={group}>
      <lineSegments>
        <primitive object={edgeGeom} attach="geometry" />
        <lineBasicMaterial color="#6a3a22" transparent opacity={0.18} />
      </lineSegments>

      <instancedMesh ref={inst} args={[nodeGeom, undefined, positions.length]}>
        <meshBasicMaterial color="#c2683a" transparent opacity={0.85} />
      </instancedMesh>

      <instancedMesh ref={pulseInst} args={[nodeGeom, undefined, pulseCount]}>
        <meshBasicMaterial color="#eadfcf" transparent opacity={0.95} />
      </instancedMesh>

      {/* No inner core sphere here — the hero owns the visible cognition
          core. A solid ball in the background canvas was reading as a
          detached "brown blob" behind every route. */}

    </group>
  );
}

function FarDust() {
  const ref = useRef<THREE.Points>(null);
  const geom = useMemo(() => {
    const n = 600;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 12 + Math.random() * 18;
      const t = Math.random() * Math.PI * 2;
      const p = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(p) * Math.cos(t);
      arr[i * 3 + 1] = r * Math.sin(p) * Math.sin(t);
      arr[i * 3 + 2] = r * Math.cos(p);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return g;
  }, []);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y -= dt * 0.005;
  });
  return (
    <points ref={ref}>
      <primitive object={geom} attach="geometry" />
      <pointsMaterial size={0.035} color="#8a6a4a" transparent opacity={0.4} />
    </points>
  );
}
