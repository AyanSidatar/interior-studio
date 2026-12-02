import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useReducedMotion } from "framer-motion";

/* Generated "site scan" that settles into a finished building as the visitor scrolls.
   Positions are procedural, so no external point-cloud data is needed. */

const STAGES = [
  { at: 0, label: "01 · Site scan" },
  { at: 0.4, label: "02 · Structure" },
  { at: 0.75, label: "03 · Finished interior" },
];

function buildPoints(count) {
  const scan = new Float32Array(count * 3);
  const target = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const kind = new Float32Array(count);

  const floors = 4;
  const floorH = 0.9;
  const W = 3.6; // building width
  const D = 2.4; // building depth

  for (let i = 0; i < count; i++) {
    const r = Math.random();
    const i3 = i * 3;

    // Scan: loose cloud over the lot, a little height noise
    const sx = (Math.random() - 0.5) * 12;
    const sz = (Math.random() - 0.5) * 12;
    scan[i3] = sx;
    scan[i3 + 1] = Math.random() * 0.4 + Math.sin(sx * 0.6) * 0.15;
    scan[i3 + 2] = sz;

    let tx;
    let ty;
    let tz;
    let k;

    if (r < 0.12) {
      // Ground plane
      tx = (Math.random() - 0.5) * 6;
      tz = (Math.random() - 0.5) * 5;
      ty = 0;
      k = 0;
    } else if (r < 0.42) {
      // Floor slabs
      const f = Math.floor(Math.random() * (floors + 1));
      tx = (Math.random() - 0.5) * W;
      tz = (Math.random() - 0.5) * D;
      ty = f * floorH;
      k = 1;
    } else if (r < 0.7) {
      // Facade walls: pick a perimeter edge and a floor
      const f = Math.floor(Math.random() * floors);
      const y = f * floorH + Math.random() * floorH;
      const edge = Math.floor(Math.random() * 4);
      const t = Math.random() - 0.5;
      if (edge === 0) { tx = t * W; tz = D / 2; }
      else if (edge === 1) { tx = t * W; tz = -D / 2; }
      else if (edge === 2) { tx = W / 2; tz = t * D; }
      else { tx = -W / 2; tz = t * D; }
      ty = y;
      k = 1;
    } else {
      // Interior: furniture and partitions inside the shell
      const f = Math.floor(Math.random() * floors);
      tx = (Math.random() - 0.5) * (W - 0.4);
      tz = (Math.random() - 0.5) * (D - 0.4);
      ty = f * floorH + 0.08 + Math.random() * 0.42;
      k = 2;
    }

    target[i3] = tx;
    target[i3 + 1] = ty;
    target[i3 + 2] = tz;
    seed[i] = Math.random();
    kind[i] = k;
  }
  return { scan, target, seed, kind };
}

const VERT = /* glsl */ `
  attribute vec3 aScan;
  attribute vec3 aTarget;
  attribute float aSeed;
  attribute float aKind;
  uniform float uProgress;
  uniform float uTime;
  uniform float uScale;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Each point settles on its own delay so the cloud assembles rather than snapping
    float d = aSeed * 0.45;
    float p = clamp((uProgress - d) / 0.55, 0.0, 1.0);
    p = p * p * (3.0 - 2.0 * p);

    vec3 pos = mix(aScan, aTarget, p);
    float wobble = (1.0 - p) * 0.35;
    pos += vec3(
      sin(aSeed * 91.0 + uTime * 0.7),
      cos(aSeed * 53.0 + uTime * 0.5),
      sin(aSeed * 37.0 + uTime * 0.6)
    ) * wobble;

    vec3 scanCol = vec3(0.44, 0.40, 0.36);
    vec3 finalCol = aKind < 0.5 ? vec3(0.55, 0.48, 0.42)
                  : aKind < 1.5 ? vec3(0.82, 0.60, 0.40)
                  : vec3(0.93, 0.80, 0.64);
    vColor = mix(scanCol, finalCol, p);
    vAlpha = 0.25 + 0.75 * p;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uScale / -mv.z;
  }
`;

const FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a = smoothstep(0.5, 0.15, length(c)) * vAlpha;
    if (a < 0.02) discard;
    gl_FragColor = vec4(vColor, a);
  }
`;

export default function PointCloudHero({ children, label = true }) {
  const stageRef = useRef(null);
  const sectionRef = useRef(null);
  const canvasHostRef = useRef(null);
  const [fallback, setFallback] = useState(false);
  const [stage, setStage] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const host = canvasHostRef.current;
    const section = sectionRef.current;
    if (!host || !section) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFallback(true);
      return undefined;
    }

    const isSmall = window.innerWidth < 768;
    const count = isSmall ? 16000 : 60000;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(isSmall ? 6.5 : 7.5, 5.2, isSmall ? 8.5 : 9);
    camera.lookAt(0, 1.4, 0);

    const { scan, target, seed, kind } = buildPoints(count);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(scan, 3));
    geometry.setAttribute("aScan", new THREE.BufferAttribute(scan, 3));
    geometry.setAttribute("aTarget", new THREE.BufferAttribute(target, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    geometry.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));

    const uniforms = {
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uScale: { value: 40 },
    };
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
    });
    const points = new THREE.Points(geometry, material);
    const group = new THREE.Group();
    group.add(points);
    scene.add(group);

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = `${w}px`;
      renderer.domElement.style.height = `${h}px`;
      camera.aspect = w / Math.max(h, 1);
      // Keep the building framed on narrow screens
      camera.fov = w < 768 ? 55 : 45;
      camera.updateProjectionMatrix();
      const pixelH = h * dpr;
      uniforms.uScale.value = (pixelH / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))) * 0.045;
      // Park the building clear of the headline: right on desktop, above it on phones
      group.position.set(w < 768 ? 0 : 3.3, w < 768 ? 1.3 : 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(section);

    // Scroll progress across the tall section, smoothed
    let target01 = 0;
    let current = 0;
    const readScroll = () => {
      const rect = section.getBoundingClientRect();
      const total = section.offsetHeight - window.innerHeight;
      target01 = total > 0 ? Math.min(Math.max(-rect.top / total, 0), 1) : 0;
    };
    readScroll();
    window.addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", readScroll);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      if (reduced) {
        current = 1;
      } else {
        current += (target01 - current) * 0.09;
      }
      uniforms.uProgress.value = current;
      uniforms.uTime.value = reduced ? 0 : elapsed;
      group.rotation.y = reduced ? 0.25 : Math.sin(elapsed * 0.12) * 0.12 + 0.25;

      renderer.render(scene, camera);

      const next = current > 0.75 ? 2 : current > 0.4 ? 1 : 0;
      setStage((s) => (s === next ? s : next));
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", readScroll);
      ro.disconnect();
      io.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [reduced]);

  return (
    <section
      ref={sectionRef}
      aria-label="Studio introduction"
      className="relative isolate"
      style={{ height: "var(--hero-scroll, 190vh)" }}
    >
      <div
        ref={stageRef}
        className="sticky top-[68px] flex h-[calc(100svh-68px)] min-h-[520px] items-end overflow-hidden"
      >
        {/* Backdrop: soft warm light, so the scene reads on both themes */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(60% 55% at 65% 40%, rgb(var(--c-glow) / 0.16), transparent 70%), linear-gradient(to bottom, transparent, var(--c-canvas) 92%)",
          }}
        />
        {fallback ? (
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_60%_40%,rgb(var(--c-glow)/0.35),transparent_70%)]" />
        ) : (
          <div ref={canvasHostRef} aria-hidden="true" className="absolute inset-0 -z-[5]" />
        )}

        {label && (
          <p
            aria-live="polite"
            className="absolute left-5 top-6 text-sm text-muted md:left-8 md:top-8"
          >
            <span className="text-accent">{STAGES[stage].label}</span>
          </p>
        )}

        <div className="relative mx-auto w-full max-w-[1280px] px-5 pb-12 md:px-8 md:pb-20">{children}</div>
      </div>
    </section>
  );
}
