import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import { useMemo, useRef, useState, useEffect } from "react";
import * as THREE from "three";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { api } from "../../lib/api";

// Vault knowledge graph — brain / nervous-system aesthetic.
// Clusters of neurons connected by curved axon-like nerves with slow
// travelling impulses. Soft round particles only (no GL square points).

type VaultGraph = {
  nodes: { id: string; path: string; dir: string }[];
  edges: { a: string; b: string }[];
};

// Restrained palette — bone / rust / iron with a couple of cool accents so
// clusters read as distinct without turning into a fruit bowl.
const DIR_COLORS = [
  "#e8dcc4", // bone
  "#c26a3a", // rust
  "#b58a5a", // brass
  "#8fa2b8", // cold iron
  "#9b7a5a", // clay
  "#7a95a8", // steel
  "#d1b48a", // sand
  "#8a7060", // umber
  "#a58a6a", // dune
];

function colorFor(dir: string, map: Map<string, string>) {
  const existing = map.get(dir);
  if (existing) return existing;
  const c = DIR_COLORS[map.size % DIR_COLORS.length];
  map.set(dir, c);
  return c;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function layoutGraph(nodes: VaultGraph["nodes"]) {
  const positions = new Map<string, THREE.Vector3>();
  const dirCenters = new Map<string, THREE.Vector3>();
  const groups = new Map<string, VaultGraph["nodes"]>();
  nodes.forEach(n => {
    const g = groups.get(n.dir) ?? [];
    g.push(n); groups.set(n.dir, g);
  });
  const dirList = Array.from(groups.keys()).sort();
  const D = Math.max(1, dirList.length);
  const RING = 5.4;
  dirList.forEach((dir, i) => {
    const t = (i / D) * Math.PI * 2;
    const rand = mulberry32(hashStr(dir));
    const elev = ((i % 4) - 1.5) * 1.35 + (rand() - 0.5) * 0.6;
    const radial = RING * (0.85 + rand() * 0.3);
    dirCenters.set(dir, new THREE.Vector3(
      Math.cos(t) * radial,
      elev,
      Math.sin(t) * radial,
    ));
  });
  groups.forEach((groupNodes, dir) => {
    const c = dirCenters.get(dir)!;
    const rand = mulberry32(hashStr(dir) ^ 0x9e3779b9);
    const scatter = 0.9 + Math.sqrt(groupNodes.length) * 0.34;
    groupNodes.forEach(n => {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = scatter * Math.cbrt(rand());
      positions.set(n.id, new THREE.Vector3(
        c.x + r * Math.sin(phi) * Math.cos(theta),
        c.y + r * Math.sin(phi) * Math.sin(theta),
        c.z + r * Math.cos(phi),
      ));
    });
  });
  return { positions, dirCenters };
}

// --- shared soft round sprite texture (cached module-scope) --------------
let _softTex: THREE.CanvasTexture | null = null;
function softDotTexture() {
  if (_softTex) return _softTex;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0.0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.55)");
  g.addColorStop(0.55, "rgba(255,255,255,0.15)");
  g.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _softTex = new THREE.CanvasTexture(c);
  _softTex.needsUpdate = true;
  return _softTex;
}

function buildFallback(): VaultGraph { return { nodes: [], edges: [] }; }

export function KnowledgeSphere({ ambient = false }: { ambient?: boolean } = {}) {
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: ["vault-graph"],
    queryFn: async () => (await api<VaultGraph>("/api/vault/graph")) ?? buildFallback(),
  });

  const colorMap = useMemo(() => new Map<string, string>(), []);
  const graph = data ?? buildFallback();
  const { positions } = useMemo(() => layoutGraph(graph.nodes), [graph.nodes]);

  const isEmpty = !ambient && graph.nodes.length === 0;

  return (
    <>
      <Canvas
        camera={{ position: [0, 2.2, 15], fov: 48 }}
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true, powerPreference: ambient ? "low-power" : "high-performance" }}
        style={ambient ? { pointerEvents: "none" } : undefined}
      >
        <fog attach="fog" args={["#0b0908", 12, 34]} />
        <ambientLight intensity={0.42} />
        <DustField />
        <Gimbals />
        <WireShell />
        <RotatingGroup>
          <AxonField graph={graph} positions={positions} />
          <ElectronPulses graph={graph} positions={positions} />
          {graph.nodes.map((n) => (
            <Neuron
              key={n.id}
              position={positions.get(n.id)!}
              color={colorFor(n.dir, colorMap)}
              label={n.path}
              seed={hashStr(n.id)}
              onClick={() => navigate({ to: "/vault" })}
            />
          ))}
        </RotatingGroup>
        {!ambient && (
          <>
            <OrbitControls
              enablePan={false}
              enableDamping
              dampingFactor={0.06}
              rotateSpeed={0.5}
              zoomSpeed={1.2}
              minDistance={0.8}
              maxDistance={38}
            />
            <DepthReporter min={0.8} max={38} />
          </>
        )}
      </Canvas>
      {isEmpty && <EmptyOverlay />}
    </>
  );
}

function DepthReporter({ min, max }: { min: number; max: number }) {
  const last = useRef(-1);
  useFrame(({ camera }) => {
    const d = camera.position.length();
    const t = Math.min(1, Math.max(0, (d - min) / (max - min)));
    const depth = Math.round((1 - t) * 9999);
    if (depth !== last.current) {
      last.current = depth;
      window.dispatchEvent(new CustomEvent("zul:dive-depth", { detail: depth }));
    }
  });
  return null;
}



function RotatingGroup({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) {
      ref.current.rotation.y += dt * 0.03;
      ref.current.rotation.x = Math.sin(performance.now() * 0.00011) * 0.06;
    }
  });
  return <group ref={ref}>{children}</group>;
}

function Neuron({ position, color, label, seed, onClick }: {
  position: THREE.Vector3;
  color: string;
  label: string;
  seed: number;
  onClick: () => void;
}) {
  const [hover, setHover] = useState(false);
  const core = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Sprite>(null);
  const tex = useMemo(() => softDotTexture(), []);
  const phase = useMemo(() => (seed % 1000) / 1000 * Math.PI * 2, [seed]);
  // If the node unmounts while hovered (route change, graph refresh), the
  // pointerOut handler never fires — leaving the body cursor stuck as
  // "pointer". Reset it on unmount.
  useEffect(() => () => { document.body.style.cursor = ""; }, []);
  useFrame((_, dt) => {
    const t = performance.now() * 0.001;
    const breath = 0.85 + Math.sin(t * 1.1 + phase) * 0.12;
    if (core.current) {
      const target = hover ? 2.0 : breath;
      const s = core.current.scale.x + (target - core.current.scale.x) * Math.min(1, dt * 10);
      core.current.scale.set(s, s, s);
    }
    if (halo.current) {
      const target = hover ? 2.6 : 1.35 * breath;
      const s = halo.current.scale.x + (target - halo.current.scale.x) * Math.min(1, dt * 8);
      halo.current.scale.set(s, s, 1);
      const mat = halo.current.material as THREE.SpriteMaterial;
      mat.opacity = hover ? 0.95 : 0.5 + Math.sin(t * 1.1 + phase) * 0.1;
    }
  });
  return (
    <group position={position}>
      <sprite ref={halo} scale={[1.35, 1.35, 1]}>
        <spriteMaterial map={tex} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <mesh
        ref={core}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ""; }}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
      >
        <sphereGeometry args={[0.085, 20, 20]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {hover && (
        <Html position={[0, 0.34, 0]} center distanceFactor={9} zIndexRange={[100, 0]} style={{ pointerEvents: "none" }}>
          <div
            style={{
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              fontSize: "13px",
              letterSpacing: "0.04em",
              color: "#eadfcf",
              background: "rgba(14,11,9,0.94)",
              border: "1px solid rgba(194,104,58,0.85)",
              padding: "6px 10px",
              whiteSpace: "nowrap",
              boxShadow: "0 6px 24px rgba(0,0,0,0.55)",
            }}
          >
            {label.replace(/^\/+/, "")}
          </div>
        </Html>
      )}
    </group>
  );
}

// --- Axons: curved bezier nerves rendered as one BufferGeometry ---------
function AxonField({ graph, positions }: { graph: VaultGraph; positions: Map<string, THREE.Vector3> }) {
  const geom = useMemo(() => {
    const SEG = 14;
    const pts: number[] = [];
    const cols: number[] = [];
    const rand = mulberry32(0xa17f);
    graph.edges.forEach(e => {
      const a = positions.get(e.a); const b = positions.get(e.b);
      if (!a || !b) return;
      const mid = a.clone().add(b).multiplyScalar(0.5);
      // push midpoint outward from world origin for a gentle curve
      const outward = mid.clone().normalize().multiplyScalar(0.6 + rand() * 0.8);
      const ctrl = mid.clone().add(outward).add(new THREE.Vector3(
        (rand() - 0.5) * 0.4, (rand() - 0.5) * 0.4, (rand() - 0.5) * 0.4,
      ));
      let prev = a;
      for (let i = 1; i <= SEG; i++) {
        const t = i / SEG;
        const one = 1 - t;
        const p = new THREE.Vector3(
          one * one * a.x + 2 * one * t * ctrl.x + t * t * b.x,
          one * one * a.y + 2 * one * t * ctrl.y + t * t * b.y,
          one * one * a.z + 2 * one * t * ctrl.z + t * t * b.z,
        );
        // segment fade from midpoint (bright) toward endpoints (dim)
        const fade = 1 - Math.abs(t - 0.5) * 2; // 0..1..0
        const alpha = 0.08 + fade * 0.22;
        pts.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
        // rust-bone tint
        cols.push(0.76, 0.55, 0.36, alpha, 0.76, 0.55, 0.36, alpha);
        prev = p;
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 4));
    return g;
  }, [graph.edges, positions]);
  return (
    <lineSegments>
      <primitive object={geom} attach="geometry" />
      <lineBasicMaterial
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </lineSegments>
  );
}

// --- Electron pulses: soft round sprites travelling along edges ---------
function ElectronPulses({ graph, positions }: { graph: VaultGraph; positions: Map<string, THREE.Vector3> }) {
  const validEdges = useMemo(
    () => graph.edges.filter(e => positions.has(e.a) && positions.has(e.b)),
    [graph.edges, positions],
  );
  const COUNT = Math.min(56, Math.max(0, validEdges.length));
  const pool = useMemo(() => {
    const arr: { a: THREE.Vector3; b: THREE.Vector3; ctrl: THREE.Vector3; speed: number; t: number }[] = [];
    if (validEdges.length === 0) return arr;
    for (let i = 0; i < COUNT; i++) {
      const e = validEdges[i % validEdges.length];
      const a = positions.get(e.a)!;
      const b = positions.get(e.b)!;
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const ctrl = mid.clone().add(mid.clone().normalize().multiplyScalar(0.8));
      arr.push({ a, b, ctrl, speed: 0.14 + Math.random() * 0.28, t: Math.random() });
    }
    return arr;
  }, [validEdges, positions, COUNT]);

  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(Math.max(1, pool.length) * 3), 3));
    return g;
  }, [pool.length]);

  const points = useRef<THREE.Points>(null);
  const tex = useMemo(() => softDotTexture(), []);
  // Scratch vectors — reused every frame to avoid GC churn (56 pulses × 60fps
  // used to allocate ~5 Vector3s per pulse per re-anchor, which showed up as
  // GC hitches on the vault route).
  const scratchMid = useMemo(() => new THREE.Vector3(), []);
  const scratchOut = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    if (!points.current || pool.length === 0) return;
    const attr = geom.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      p.t += p.speed * dt;
      if (p.t > 1) {
        const e = validEdges[Math.floor(Math.random() * validEdges.length)];
        p.a = positions.get(e.a)!;
        p.b = positions.get(e.b)!;
        scratchMid.copy(p.a).add(p.b).multiplyScalar(0.5);
        scratchOut.copy(scratchMid).normalize().multiplyScalar(0.8);
        p.ctrl.copy(scratchMid).add(scratchOut);
        p.t = 0;
      }
      const t = p.t;
      const one = 1 - t;
      const x = one * one * p.a.x + 2 * one * t * p.ctrl.x + t * t * p.b.x;
      const y = one * one * p.a.y + 2 * one * t * p.ctrl.y + t * t * p.b.y;
      const z = one * one * p.a.z + 2 * one * t * p.ctrl.z + t * t * p.b.z;
      attr.setXYZ(i, x, y, z);
    }
    attr.needsUpdate = true;
  });

  if (pool.length === 0) return null;
  return (
    <points ref={points}>
      <primitive object={geom} attach="geometry" />
      <pointsMaterial
        size={0.34}
        map={tex}
        alphaMap={tex}
        color="#f2e6cf"
        transparent
        opacity={0.9}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

// --- Dust: soft round motes, never square ------------------------------
function DustField() {
  const ref = useRef<THREE.Points>(null);
  const tex = useMemo(() => softDotTexture(), []);
  const geom = useMemo(() => {
    const n = 380;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 9 + Math.random() * 15;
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
    if (ref.current) ref.current.rotation.y += dt * 0.005;
  });
  return (
    <points ref={ref}>
      <primitive object={geom} attach="geometry" />
      <pointsMaterial
        size={0.11}
        map={tex}
        alphaMap={tex}
        color="#a58768"
        transparent
        opacity={0.35}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

// --- Ghost-in-the-Shell dive furniture ---------------------------------

// Three orthogonal wireframe rings, each rotating independently — the
// classic GITS "gimbal" surrounding a consciousness under observation.
function Gimbals() {
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  const c = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (a.current) a.current.rotation.z += dt * 0.09;
    if (b.current) b.current.rotation.x += dt * 0.06;
    if (c.current) c.current.rotation.y += dt * 0.12;
  });
  const ring = (r: number) => (
    <torusGeometry args={[r, 0.008, 6, 220]} />
  );
  const mat = (
    <meshBasicMaterial color="#c26a3a" transparent opacity={0.22} depthWrite={false} />
  );
  return (
    <group>
      <mesh ref={a}>{ring(7.6)}{mat}</mesh>
      <mesh ref={b} rotation={[Math.PI / 2, 0, 0]}>{ring(7.9)}{mat}</mesh>
      <mesh ref={c} rotation={[0, 0, Math.PI / 2]}>{ring(8.2)}{mat}</mesh>
      {/* small inner reticle rings */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[6.6, 0.004, 4, 180]} />
        <meshBasicMaterial color="#8fa2b8" transparent opacity={0.12} depthWrite={false} />
      </mesh>
    </group>
  );
}

// Faint icosahedral wireframe shell that breathes with the graph.
function WireShell() {
  const ref = useRef<THREE.LineSegments>(null);
  const geom = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(6.9, 2);
    return new THREE.EdgesGeometry(ico);
  }, []);
  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.rotation.y += dt * 0.02;
    ref.current.rotation.x -= dt * 0.008;
    const t = performance.now() * 0.0008;
    const s = 1 + Math.sin(t) * 0.012;
    ref.current.scale.setScalar(s);
  });
  return (
    <lineSegments ref={ref}>
      <primitive object={geom} attach="geometry" />
      <lineBasicMaterial color="#8fa2b8" transparent opacity={0.09} depthWrite={false} />
    </lineSegments>
  );
}


function EmptyOverlay() {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="text-center">
        <div className="label-tactical">VAULT EMPTY</div>
        <div className="serif-display italic text-bone text-xl mt-2">Nothing remembered. Yet.</div>
      </div>
    </div>
  );
}
