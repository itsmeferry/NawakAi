import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useApp } from '../state/AppContext';
import type { VoiceState } from '../types/nawakai';

interface VoiceOrbProps {
  state: VoiceState;
  size?: number;
  audioLevel?: number; // 0..1 live mic or simulated amplitude
  bands?: [number, number, number]; // low, mid, high 0..1
  onPressOrb?: () => void;
}

const detectSoftwareWebGL = (): { available: boolean; isSoftwareGl: boolean } => {
  if (typeof document === 'undefined') return { available: false, isSoftwareGl: true };
  try {
    const probe = document.createElement('canvas');
    const gl = (probe.getContext('webgl2') ||
      probe.getContext('webgl')) as WebGLRenderingContext | WebGL2RenderingContext | null;
    if (!gl) return { available: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { available: true, isSoftwareGl };
  } catch {
    return { available: false, isSoftwareGl: true };
  }
};

const VERTEX_SHADER = `
  uniform float uTime;
  uniform float uAudioLevel;
  uniform vec3 uBands;
  uniform float uSpeed;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisplace;

  float gyroid(vec3 p) {
    return dot(sin(p), cos(p.yzx));
  }

  void main() {
    vec3 p = position * 2.25 + vec3(uTime * 0.45 * uSpeed, uTime * 0.32 * uSpeed, -uTime * 0.28 * uSpeed);
    float g1 = gyroid(p);
    float g2 = gyroid(p * 1.9 - uTime * 0.55);
    float amp = 0.035 + uAudioLevel * 0.14 + (uBands.x * 0.05 + uBands.y * 0.04 + uBands.z * 0.03);
    float disp = (g1 * 0.65 + g2 * 0.35) * amp;
    vDisplace = disp;

    vec3 displaced = position + normal * disp;
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uAudioLevel;
  uniform vec3 uColorBase;
  uniform vec3 uColorHighlight;
  uniform vec3 uColorRibbon;
  uniform vec3 uColorError;
  uniform float uErrorMix;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vDisplace;

  void main() {
    vec3 viewDir = normalize(-vViewPos);
    vec3 norm = normalize(vNormal);
    float fresnel = pow(1.0 - max(0.0, dot(viewDir, norm)), 2.4);

    float wave = sin(vViewPos.x * 3.4 + uTime * 1.3) * cos(vViewPos.y * 3.1 - uTime * 1.1);
    float swirl = smoothstep(-0.55, 0.75, wave + vDisplace * 3.5);

    vec3 plasma = mix(uColorBase, uColorRibbon, swirl);
    plasma = mix(plasma, uColorHighlight, clamp(fresnel * 0.85 + uAudioLevel * 0.25, 0.0, 1.0));
    plasma = mix(plasma, uColorError, uErrorMix);

    // Subtle specular pearl highlight on upper-left quadrant
    vec3 lightDir = normalize(vec3(-0.45, 0.7, 0.65));
    float spec = pow(max(0.0, dot(reflect(-lightDir, norm), viewDir)), 14.0);
    plasma += vec3(0.95, 0.98, 1.0) * spec * (0.28 + uAudioLevel * 0.25);

    gl_FragColor = vec4(plasma, uOpacity);
  }
`;

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  state,
  size = 240,
  audioLevel = 0,
  bands = [0, 0, 0],
  onPressOrb,
}) => {
  const { activeTokens, reducedMotion } = useApp();
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [pressed, setPressed] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);

  const isError = state === 'ERROR';
  const isPaused = state === 'PAUSED' || state === 'CANCELLED';
  const isActiveVoice =
    state === 'LISTENING' || state === 'TRANSCRIBING' || state === 'SPEAKING';

  const [low, mid, high] = bands;
  const effAudio = reducedMotion ? 0 : audioLevel;
  const effLow = reducedMotion ? 0 : low;
  const effMid = reducedMotion ? 0 : mid;
  const effHigh = reducedMotion ? 0 : high;

  // Mutable ref consumed by the Three.js loop without causing React re-renders
  const liveRef = useRef({
    state,
    audioLevel: effAudio,
    bands: [effLow, effMid, effHigh] as [number, number, number],
    pointerX: 0,
    pointerY: 0,
    pressed: false,
    reducedMotion,
    baseHex: activeTokens.voiceOrbBase,
    highlightHex: activeTokens.voiceOrbHighlight,
    ribbonHex: activeTokens.voiceOrbRibbon,
    errorHex: activeTokens.error,
  });

  liveRef.current = {
    state,
    audioLevel: effAudio,
    bands: [effLow, effMid, effHigh],
    pointerX: pointerOffset.x,
    pointerY: pointerOffset.y,
    pressed,
    reducedMotion,
    baseHex: activeTokens.voiceOrbBase,
    highlightHex: activeTokens.voiceOrbHighlight,
    ribbonHex: activeTokens.voiceOrbRibbon,
    errorHex: activeTokens.error,
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const probe = detectSoftwareWebGL();
    if (!probe.available) {
      setWebglFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !probe.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      probe.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(size, size, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.pointerEvents = 'none';

    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 20);
    camera.position.set(0, 0, 3.6);

    const orbGroup = new THREE.Group();
    scene.add(orbGroup);

    const segs = probe.isSoftwareGl ? 32 : 64;
    const sphereGeo = new THREE.SphereGeometry(0.92, segs, segs);
    const shaderMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uAudioLevel: { value: 0 },
        uBands: { value: new THREE.Vector3(0, 0, 0) },
        uSpeed: { value: 1 },
        uColorBase: { value: new THREE.Color(liveRef.current.baseHex) },
        uColorHighlight: { value: new THREE.Color(liveRef.current.highlightHex) },
        uColorRibbon: { value: new THREE.Color(liveRef.current.ribbonHex) },
        uColorError: { value: new THREE.Color(liveRef.current.errorHex) },
        uErrorMix: { value: 0 },
        uOpacity: { value: 0.96 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
    });
    const coreMesh = new THREE.Mesh(sphereGeo, shaderMat);
    orbGroup.add(coreMesh);

    const ribbonGeo = new THREE.TorusKnotGeometry(
      0.66,
      0.11,
      probe.isSoftwareGl ? 48 : 88,
      14,
      2,
      3
    );
    const ribbonMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(liveRef.current.highlightHex),
      transparent: true,
      opacity: 0.24,
      wireframe: false,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    orbGroup.add(ribbonMesh);

    // Subtle orbital dust shell around orb
    const count = 42;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.24 + (i % 3) * 0.06;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: new THREE.Color(liveRef.current.highlightHex),
      size: 0.04,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    orbGroup.add(dustPoints);

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const syncState = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (syncState === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const snap = liveRef.current;
      const elapsed = clock.getElapsedTime();
      const thinkingBoost =
        snap.state === 'ROUTING' || snap.state === 'WORKING' ? 1.85 : 1.0;

      shaderMat.uniforms.uTime.value = snap.reducedMotion ? 0 : elapsed;
      shaderMat.uniforms.uAudioLevel.value = THREE.MathUtils.lerp(
        shaderMat.uniforms.uAudioLevel.value,
        snap.audioLevel,
        0.22
      );
      shaderMat.uniforms.uBands.value.set(snap.bands[0], snap.bands[1], snap.bands[2]);
      shaderMat.uniforms.uSpeed.value = thinkingBoost;
      shaderMat.uniforms.uColorBase.value.set(snap.baseHex);
      shaderMat.uniforms.uColorHighlight.value.set(snap.highlightHex);
      shaderMat.uniforms.uColorRibbon.value.set(snap.ribbonHex);
      shaderMat.uniforms.uColorError.value.set(snap.errorHex);
      shaderMat.uniforms.uErrorMix.value = snap.state === 'ERROR' ? 0.72 : 0.0;
      shaderMat.uniforms.uOpacity.value =
        snap.state === 'PAUSED' || snap.state === 'CANCELLED' ? 0.6 : 0.96;

      ribbonMat.color.set(snap.highlightHex);
      ribbonMat.opacity = 0.16 + snap.audioLevel * 0.24;
      dustMat.color.set(snap.highlightHex);
      dustMat.opacity = 0.25 + snap.audioLevel * 0.45;

      const targetScale = snap.pressed ? 0.92 : 1.0 + snap.audioLevel * 0.14;
      orbGroup.scale.setScalar(THREE.MathUtils.lerp(orbGroup.scale.x, targetScale, 0.2));

      if (!snap.reducedMotion) {
        orbGroup.rotation.y = elapsed * 0.28 * thinkingBoost + snap.pointerX * 0.035;
        orbGroup.rotation.x = Math.sin(elapsed * 0.4) * 0.14 + snap.pointerY * 0.035;
        ribbonMesh.rotation.z = elapsed * 0.42;
        dustPoints.rotation.y = -elapsed * 0.16;
      }

      renderer.render(scene, camera);

      if (probe.isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            if (disposed) return;
            const entry = entries[0];
            if (!entry) return;
            const w = Math.max(64, Math.round(entry.contentRect.width));
            const h = Math.max(64, Math.round(entry.contentRect.height));
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h, false);
          })
        : null;
    observer?.observe(host);

    return () => {
      disposed = true;
      observer?.disconnect();
      if (probe.isSoftwareGl) {
        window.clearTimeout(frameId);
      } else {
        cancelAnimationFrame(frameId);
      }
      sphereGeo.dispose();
      shaderMat.dispose();
      ribbonGeo.dispose();
      ribbonMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      host.innerHTML = '';
    };
  }, [size]);

  const baseScale = pressed ? 0.94 : 1 + effAudio * 0.14;
  const primaryScale = 1 + effLow * 0.13;
  const secondaryScale = 1 + effMid * 0.15;
  const tertiaryScale = 1 + effHigh * 0.14;
  const ribbonRotate = (effMid - effLow) * 16 + effAudio * 10;

  const stateClass =
    reducedMotion || isPaused
      ? ''
      : state === 'ROUTING' || state === 'WORKING'
        ? 'orb-thinking'
        : state === 'IDLE'
          ? 'orb-idle'
          : '';

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointerOffset({ x: nx * 9, y: ny * 9 });
  };

  return (
    <button
      type="button"
      onClick={onPressOrb}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        setPointerOffset({ x: 0, y: 0 });
        setPressed(false);
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      aria-label="Orb 3D NawakVoice interaktif — ketuk untuk mulai atau jeda suara"
      style={{ width: size, height: size }}
      className="relative flex items-center justify-center select-none rounded-full focus:outline-none cursor-pointer"
    >
      {/* Outer thin orbital ring harmonized with active palette */}
      <div
        className="absolute inset-0 rounded-full border m3-transition pointer-events-none"
        style={{
          borderColor: isError
            ? activeTokens.error
            : isActiveVoice
              ? activeTokens.voiceOrbHighlight
              : activeTokens.outlineVariant,
          opacity: isError || isActiveVoice ? 0.55 : 0.4,
          transform: `scale(${1 + effAudio * 0.08})`,
        }}
      />

      {/* Secondary reactive pulse ring when active */}
      {isActiveVoice && !reducedMotion && (
        <div
          className="absolute inset-3 rounded-full border pointer-events-none"
          style={{
            borderColor: activeTokens.voiceOrbBase,
            transform: `scale(${1 + effAudio * 0.16})`,
            opacity: 0.25 + effAudio * 0.55,
          }}
        />
      )}

      {/* Restrained luminous ambient halo */}
      <div
        className="absolute inset-5 rounded-full blur-2xl pointer-events-none m3-transition"
        style={{
          opacity: isPaused ? 0.18 : 0.45 + effAudio * 0.35,
          transform: `translate3d(${pointerOffset.x * 0.5}px, ${pointerOffset.y * 0.5}px, 0) scale(${
            1 + effAudio * 0.12
          })`,
          background: isError
            ? `radial-gradient(circle, ${activeTokens.error}, transparent 70%)`
            : `radial-gradient(circle at 35% 30%, ${activeTokens.voiceOrbGlow}, ${activeTokens.primaryContainer} 60%, transparent 78%)`,
        }}
      />

      {/* Interactive Three.js WebGL 3D Pastel Plasma Orb (isolated canvas host) */}
      {!webglFallback ? (
        <div
          ref={hostRef}
          className="relative z-10 w-[86%] h-[86%] pointer-events-none rounded-full overflow-hidden"
        />
      ) : (
        /* Graceful 2D SVG Fallback if WebGL context is unavailable */
        <svg
          viewBox="0 0 240 240"
          className={`w-[78%] h-[78%] drop-shadow-2xl ${stateClass}`}
          style={{
            transform: `translate3d(${pointerOffset.x}px, ${pointerOffset.y}px, 0) scale(${baseScale})`,
            transition: reducedMotion ? 'none' : 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <defs>
            <radialGradient id="orbLobePrimary" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor={activeTokens.voiceOrbHighlight} />
              <stop offset="55%" stopColor={activeTokens.voiceOrbBase} />
              <stop offset="100%" stopColor={activeTokens.primary} stopOpacity="0.92" />
            </radialGradient>
            <radialGradient id="orbLobeSecondary" cx="65%" cy="35%" r="70%">
              <stop offset="0%" stopColor={activeTokens.voiceOrbRibbon} />
              <stop offset="55%" stopColor={activeTokens.secondary} />
              <stop offset="100%" stopColor={activeTokens.primaryContainer} stopOpacity="0.9" />
            </radialGradient>
            <radialGradient id="orbLobeTertiary" cx="55%" cy="72%" r="70%">
              <stop offset="0%" stopColor={activeTokens.voiceOrbHighlight} />
              <stop offset="55%" stopColor={activeTokens.tertiary} />
              <stop offset="100%" stopColor={activeTokens.voiceOrbBase} stopOpacity="0.88" />
            </radialGradient>
            <linearGradient id="orbCenterRibbon" x1="0%" y1="50%" x2="100%" y2="40%">
              <stop offset="0%" stopColor={activeTokens.voiceOrbBase} />
              <stop offset="50%" stopColor={activeTokens.voiceOrbHighlight} />
              <stop offset="100%" stopColor={activeTokens.voiceOrbRibbon} />
            </linearGradient>
          </defs>

          <g
            style={{
              transformOrigin: '96px 90px',
              transform: `scale(${primaryScale}) translate(${-pointerOffset.x * 0.25}px, ${
                -pointerOffset.y * 0.25
              }px)`,
            }}
          >
            <circle
              cx="96"
              cy="90"
              r="52"
              fill={isError ? activeTokens.error : 'url(#orbLobePrimary)'}
              opacity="0.95"
            />
          </g>

          <g
            style={{
              transformOrigin: '142px 146px',
              transform: `scale(${tertiaryScale}) translate(${pointerOffset.x * 0.22}px, ${
                pointerOffset.y * 0.22
              }px)`,
            }}
          >
            <circle
              cx="142"
              cy="146"
              r="52"
              fill={isError ? activeTokens.errorContainer : 'url(#orbLobeTertiary)'}
              opacity="0.92"
            />
          </g>

          <g
            style={{
              transformOrigin: '152px 96px',
              transform: `scale(${secondaryScale})`,
            }}
          >
            <circle
              cx="152"
              cy="96"
              r="50"
              fill={isError ? activeTokens.error : 'url(#orbLobeSecondary)'}
              opacity="0.9"
            />
          </g>

          <g
            style={{
              transformOrigin: '120px 120px',
              transform: `rotate(${ribbonRotate}deg) scale(${1 + effAudio * 0.06})`,
            }}
          >
            <path
              d="M 48 128 C 48 92, 92 94, 122 114 C 150 132, 192 128, 190 92 C 198 134, 158 164, 118 148 C 86 135, 58 158, 48 128 Z"
              fill={isError ? activeTokens.onErrorContainer : 'url(#orbCenterRibbon)'}
              opacity="0.93"
            />
          </g>

          <ellipse
            cx="92"
            cy="70"
            rx="22"
            ry="11"
            fill="#FFFFFF"
            opacity={0.22 + effAudio * 0.14}
            transform="rotate(-22 92 70)"
          />
        </svg>
      )}
    </button>
  );
};
