import { Canvas, useFrame } from "@react-three/fiber";
import { memo, useMemo, useRef } from "react";
import * as THREE from "three";
import type { CognitionMode } from "../../lib/cognition";

// 3D "cognition core" — nested gimbal rings, dense wire shell, plasma heart.
// Wired to live telemetry:
//   • satellites — one dot per MCP server (physical link to the outside).
//   • pulseHz    — baseline heart tempo, scaled from token throughput.
//   • alive      — dims/desaturates the whole core when the runtime is down.
//   • mode       — drives the animation feel (idle / thinking / speaking / …).

// Per-mode motion profile. Baseline pulse (from tokens/day) is multiplied by
// `pulseMul`; ring rotations scale by `spin`; halo intensity by `haloMul`.
// Keep the values close to 1 for idle so nothing feels frantic when nothing's
// happening.
const MODE_PROFILE: Record<
  CognitionMode,
  { pulseMul: number; spin: number; haloMul: number }
> = {
  idle:        { pulseMul: 0.55, spin: 0.55, haloMul: 0.7 },
  listening:   { pulseMul: 0.85, spin: 0.7,  haloMul: 1.4 },
  thinking:    { pulseMul: 2.1,  spin: 1.9,  haloMul: 1.1 },
  researching: { pulseMul: 2.1,  spin: 1.9,  haloMul: 1.1 },
  reading:     { pulseMul: 2.1,  spin: 1.9,  haloMul: 1.1 },
  // edits are sustained writes — steady elevated tempo, warm halo.
  editing:     { pulseMul: 2.3,  spin: 2.0,  haloMul: 1.5 },
  // fs writes are short, punchy events — big halo spike, brief spin burst.
  creating:    { pulseMul: 2.6,  spin: 2.4,  haloMul: 1.9 },
  // fs deletes hit the halo the same way but desaturate the pulse — reads
  // as a removal (a "flinch") rather than an emission.
  deleting:    { pulseMul: 2.4,  spin: 2.2,  haloMul: 1.6 },
  answering:   { pulseMul: 1.35, spin: 1.15, haloMul: 1.25 },
  speaking:    { pulseMul: 1.6,  spin: 1.0,  haloMul: 1.7 },
};

function CognitionCoreImpl({
  satellites = 6,
  pulseHz = 1.2,
  alive = true,
  mode = "idle",
}: {
  satellites?: number;
  pulseHz?: number;
  alive?: boolean;
  mode?: CognitionMode;
}) {
  return (
    <Canvas
      camera={{ position: [0, 0, 5.6], fov: 42 }}
      className="h-full w-full"
      style={{ width: "100%", height: "100%" }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      frameloop="always"
    >
      {/* everything uses meshBasicMaterial → no lights required */}
      <Core satellites={satellites} pulseHz={pulseHz} alive={alive} mode={mode} />
    </Canvas>
  );
}

// Memoized so upstream re-renders (StatusBar ticks, footer clock, etc.) don't
// re-mount or re-diff the R3F tree when props haven't actually changed.
export const CognitionCore = memo(CognitionCoreImpl);


function Core({
  satellites,
  pulseHz,
  alive,
  mode,
}: {
  satellites: number;
  pulseHz: number;
  alive: boolean;
  mode: CognitionMode;
}) {
  const shell = useRef<THREE.Mesh>(null);
  const edges = useRef<THREE.LineSegments>(null);
  const inner = useRef<THREE.Mesh>(null);
  const ringA = useRef<THREE.Group>(null);
  const ringB = useRef<THREE.Group>(null);
  const beadB = useRef<THREE.Mesh>(null);
  const ringC = useRef<THREE.Group>(null);
  const heart = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  const satGroup = useRef<THREE.Group>(null);
  const dust = useRef<THREE.Points>(null);
  




  const count = Math.max(3, Math.min(64, Math.round(satellites)));

  const sats = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        r: 1.7 + (i % 3) * 0.22,
        tilt: (i / count) * Math.PI,
        phase: (i * 137.5 * Math.PI) / 180,
        speed: 0.32 + ((i * 53) % 100) / 260,
        size: 0.055 + ((i * 71) % 100) / 3200,
      })),
    [count],
  );

  // sparse orbital dust (small motes floating around the core)
  const dustGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = 220;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 1.9 + Math.random() * 1.4;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.7;
      pos[i * 3 + 2] = r * Math.cos(ph);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  // circular sprite for the dust motes — three.js Points render as square
  // quads by default, which occasionally read as a "floating rectangle"
  // when a mote is close to the camera. A radial-alpha sprite fixes that.
  const dustTex = useMemo(() => {
    const size = 64;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d")!;
    const grd = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.5, "rgba(255,255,255,0.5)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }, []);

  const shellColor = alive ? "#d67a44" : "#5a4638";
  const wireColor = alive ? "#f0b280" : "#7a6858";
  const heartColor = alive ? "#f6ecda" : "#8a7f70";
  const glowColor = alive ? "#d67a44" : "#3a2a22";
  const opacityMul = alive ? 1 : 0.55;

  // reused vector — avoids per-frame allocations in the sat loop
  const tmpVec = useMemo(() => new THREE.Vector3(), []);

  // per-mode motion profile — smoothed toward target over ~0.6s so mode
  // transitions don't snap. Stored on refs so useFrame can read/write without
  // triggering React renders.
  const target = MODE_PROFILE[mode];
  const smoothed = useRef({ pulseMul: target.pulseMul, spin: target.spin, haloMul: target.haloMul });

  useFrame((state, dt) => {
    // clamp dt so a tab-restore doesn't jump rotations by 10s
    const d = Math.min(dt, 0.05);
    const t = state.clock.elapsedTime;

    // ease current profile toward the mode's target — creating/deleting are
    // meant to punch in and out fast, so they use a snappier time constant.
    const tau = mode === "creating" || mode === "deleting" ? 0.08 : 0.3;
    const k = 1 - Math.exp(-d / tau);
    smoothed.current.pulseMul += (target.pulseMul - smoothed.current.pulseMul) * k;
    smoothed.current.spin += (target.spin - smoothed.current.spin) * k;
    smoothed.current.haloMul += (target.haloMul - smoothed.current.haloMul) * k;
    const spin = smoothed.current.spin;
    const pMul = smoothed.current.pulseMul;
    const hMul = smoothed.current.haloMul;

    if (shell.current) {
      shell.current.rotation.y += d * 0.14 * spin;
      shell.current.rotation.x += d * 0.05 * spin;
    }
    if (edges.current) {
      // edges track the shell exactly — copy instead of double-integrating
      if (shell.current) edges.current.rotation.copy(shell.current.rotation);
    }
    if (inner.current) {
      inner.current.rotation.y -= d * 0.32 * spin;
      inner.current.rotation.z += d * 0.14 * spin;
    }
    if (ringA.current) {
      // ringA used to sit edge-on to the camera in a fixed horizontal plane —
      // spinning it around its own normal kept the silhouette a static
      // horizontal line. Tumble the parent group on incommensurate axes so
      // it always reads as an ellipse.
      ringA.current.rotation.x += d * 0.19 * spin;
      ringA.current.rotation.y += d * 0.13 * spin;
    }
    if (ringB.current) {
      ringB.current.rotation.x += d * 0.18 * spin;
      ringB.current.rotation.y += d * 0.05 * spin;
    }
    if (beadB.current) {
      // bead rides the outer gimbal — travels along the torus circle in
      // ring B's local frame, so it inherits ring B's tumble automatically.
      const a = t * 0.65 * spin;
      beadB.current.position.set(Math.cos(a) * 1.78, Math.sin(a) * 1.78, 0);
    }
    if (ringC.current) {
      ringC.current.rotation.x += d * 0.12 * spin;
      ringC.current.rotation.y += d * 0.09 * spin;
      ringC.current.rotation.z += d * 0.05 * spin;
    }

    const effHz = pulseHz * pMul;
    const beat = Math.sin(t * effHz * Math.PI);
    // speaking has a secondary "voice" wobble layered on top of the beat so
    // the heart reads as modulated by speech rather than a metronome.
    const voice = mode === "speaking" ? Math.sin(t * 6.2) * 0.05 : 0;
    if (heart.current) heart.current.scale.setScalar(1 + beat * 0.14 + voice);
    if (halo.current) {
      halo.current.scale.setScalar(1 + Math.sin(t * effHz * Math.PI + 0.6) * 0.08 * hMul);
      (halo.current.material as THREE.MeshBasicMaterial).opacity =
        (0.14 + (beat + 1) * 0.05) * hMul * opacityMul;
    }
    if (dust.current) dust.current.rotation.y += d * 0.02 * spin;
    


    if (satGroup.current) {
      const kids = satGroup.current.children;
      for (let i = 0; i < kids.length; i++) {
        const s = sats[i];
        const a = t * s.speed + s.phase;
        tmpVec.set(Math.cos(a) * s.r, Math.sin(a + s.tilt) * 0.5, Math.sin(a) * s.r);
        kids[i].position.copy(tmpVec);
      }
    }
  });


  // shared shell geometry so both the filled shell and the crisp edges match
  const shellGeo = useMemo(() => new THREE.IcosahedronGeometry(1.4, 2), []);
  const edgeGeo = useMemo(() => new THREE.EdgesGeometry(shellGeo, 12), [shellGeo]);

  return (
    <group>




      {/* outer icosahedral shell — filled, faint */}
      <mesh ref={shell} geometry={shellGeo}>
        <meshBasicMaterial
          color={shellColor}
          transparent
          opacity={0.08 * opacityMul}
          depthWrite={false}
        />
      </mesh>
      {/* crisp edges — the "wire" that reads as structure */}
      <lineSegments ref={edges} geometry={edgeGeo}>
        <lineBasicMaterial
          color={wireColor}
          transparent
          opacity={0.55 * opacityMul}
        />
      </lineSegments>

      {/* nested gimbal rings — GitS-style axes. Each ring lives inside a
          group so its base tilt is fixed and the group tumbles freely; that
          prevents any ring from settling edge-on to the camera as a static
          horizontal line. */}
      <group ref={ringA} rotation={[Math.PI / 2.6, Math.PI / 7, 0]}>
        <mesh>
          <torusGeometry args={[1.62, 0.008, 8, 96]} />
          <meshBasicMaterial color={shellColor} transparent opacity={0.55 * opacityMul} />
        </mesh>
      </group>
      <group ref={ringB} rotation={[0, Math.PI / 2, Math.PI / 8]}>
        <mesh>
          <torusGeometry args={[1.78, 0.007, 8, 96]} />
          <meshBasicMaterial color={wireColor} transparent opacity={0.42 * opacityMul} />
        </mesh>
        {/* tracker bead — slides along the outer gimbal */}
        <mesh ref={beadB}>
          <sphereGeometry args={[0.045, 16, 16]} />
          <meshBasicMaterial color={heartColor} transparent opacity={0.95 * opacityMul} />
        </mesh>
        
      </group>

      {/* gyro ring C — subtler "living" ring, slow tumble */}
      <group ref={ringC} rotation={[Math.PI / 3.2, Math.PI / 5, 0]}>
        <mesh>
          <torusGeometry args={[1.66, 0.011, 10, 128]} />
          <meshBasicMaterial color={wireColor} transparent opacity={0.7 * opacityMul} />
        </mesh>
        <mesh>
          <torusGeometry args={[1.66, 0.022, 8, 96]} />
          <meshBasicMaterial
            color={glowColor}
            transparent
            opacity={0.18 * opacityMul}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>





      {/* inner crystal */}
      <mesh ref={inner}>
        <octahedronGeometry args={[0.78, 0]} />
        <meshBasicMaterial
          color="#eadfcf"
          wireframe
          transparent
          opacity={0.5 * opacityMul}
        />
      </mesh>

      {/* pulsing heart + additive halo */}
      <mesh ref={heart}>
        <sphereGeometry args={[0.22, 32, 32]} />
        <meshBasicMaterial color={heartColor} transparent opacity={0.98 * opacityMul} />
      </mesh>
      <mesh ref={halo}>
        <sphereGeometry args={[0.55, 32, 32]} />
        <meshBasicMaterial
          color={glowColor}
          transparent
          opacity={0.18 * opacityMul}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* orbital dust motes */}
      <points ref={dust} geometry={dustGeo}>
        <pointsMaterial
          color={wireColor}
          size={0.05}
          map={dustTex}
          alphaMap={dustTex}
          transparent
          opacity={0.55 * opacityMul}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* orbiting satellites — one per MCP server */}
      <group ref={satGroup}>
        {sats.map((s, i) => (
          <mesh key={i}>
            <sphereGeometry args={[s.size, 12, 12]} />
            <meshBasicMaterial color={i % 4 === 0 ? "#9ed27a" : wireColor} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
