import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../state/AppContext';

const BASE_W = 1129;
const BASE_H = 1080;
const DURATION = 4600;
const EXIT_FADE_MS = 350;
const PATCH_BBOX: readonly [number, number, number, number] = [257, 288, 637, 450];
const PATCH_NX = PATCH_BBOX[0] / BASE_W;
const PATCH_NY = PATCH_BBOX[1] / BASE_H;
const PATCH_NW = PATCH_BBOX[2] / BASE_W;
const PATCH_NH = PATCH_BBOX[3] / BASE_H;

type Point = readonly [number, number];
type MutablePoint = [number, number];
type DecodedAsset = ImageBitmap | HTMLImageElement;

const CONTOURS: {
  open_left: readonly Point[];
  open_right: readonly Point[];
  closed_left: readonly Point[];
  closed_right: readonly Point[];
} = {
  open_left: [
    [0.37677, 0.31944], [0.36585, 0.32222], [0.35567, 0.32685], [0.34634, 0.33364],
    [0.33777, 0.34194], [0.33156, 0.35181], [0.32624, 0.36207], [0.32358, 0.37347],
    [0.32181, 0.38526], [0.32092, 0.39743], [0.32092, 0.40999], [0.32092, 0.42254],
    [0.32092, 0.4351], [0.32092, 0.44765], [0.32092, 0.46021], [0.32092, 0.47277],
    [0.32092, 0.48532], [0.32092, 0.49788], [0.32092, 0.51043], [0.32092, 0.52299],
    [0.32092, 0.53554], [0.32092, 0.5481], [0.32092, 0.56065], [0.32181, 0.57282],
    [0.32382, 0.58451], [0.32731, 0.59556], [0.33267, 0.60579], [0.33929, 0.61548],
    [0.34805, 0.62371], [0.35772, 0.62963], [0.36791, 0.63426], [0.3792, 0.63611],
    [0.39085, 0.63519], [0.40198, 0.63293], [0.41204, 0.62798], [0.42157, 0.62173],
    [0.42971, 0.61323], [0.43633, 0.60354], [0.44149, 0.59322], [0.44504, 0.5822],
    [0.44678, 0.5704], [0.44681, 0.55785], [0.44681, 0.5453], [0.44681, 0.53274],
    [0.44681, 0.52019], [0.44681, 0.50763], [0.44681, 0.49508], [0.44681, 0.48252],
    [0.44681, 0.46996], [0.44681, 0.45741], [0.44681, 0.44485], [0.44681, 0.4323],
    [0.44681, 0.41974], [0.44681, 0.40719], [0.44681, 0.39463], [0.44658, 0.38217],
    [0.44435, 0.37058], [0.44087, 0.35954], [0.43613, 0.34903], [0.42888, 0.33961],
    [0.42012, 0.33139], [0.41058, 0.32513], [0.40008, 0.3213], [0.38879, 0.31944],
  ],
  open_right: [
    [0.61968, 0.31944], [0.60886, 0.32241], [0.59862, 0.32685], [0.58955, 0.33425],
    [0.58143, 0.34273], [0.57535, 0.35263], [0.57073, 0.36316], [0.56738, 0.37424],
    [0.56649, 0.38639], [0.5656, 0.39854], [0.56649, 0.41069], [0.5656, 0.42284],
    [0.5656, 0.43538], [0.5656, 0.44791], [0.5656, 0.46045], [0.5656, 0.47298],
    [0.5656, 0.48551], [0.5656, 0.49728], [0.5656, 0.50981], [0.5656, 0.52235],
    [0.56649, 0.5345], [0.56649, 0.54626], [0.5656, 0.55841], [0.56649, 0.57056],
    [0.56821, 0.58235], [0.57105, 0.59365], [0.57624, 0.60394], [0.58245, 0.61379],
    [0.59087, 0.62268], [0.60039, 0.62893], [0.61064, 0.63333], [0.62178, 0.63552],
    [0.63338, 0.6357], [0.64444, 0.63333], [0.6546, 0.6287], [0.66403, 0.6222],
    [0.67214, 0.61372], [0.67875, 0.60405], [0.68351, 0.59357], [0.68706, 0.58257],
    [0.68883, 0.57081], [0.68883, 0.55827], [0.68883, 0.54574], [0.68883, 0.53321],
    [0.68883, 0.52067], [0.68883, 0.50814], [0.68883, 0.49561], [0.68883, 0.48307],
    [0.68883, 0.47054], [0.68883, 0.45801], [0.68883, 0.44547], [0.68883, 0.43294],
    [0.68883, 0.42041], [0.68883, 0.40787], [0.68883, 0.39534], [0.68883, 0.38281],
    [0.68688, 0.37111], [0.68341, 0.36008], [0.67819, 0.34981], [0.67146, 0.34019],
    [0.66271, 0.33198], [0.65319, 0.32574], [0.64295, 0.3213], [0.63168, 0.31944],
  ],
  closed_left: [
    [0.36613, 0.4], [0.35903, 0.40185], [0.35168, 0.40306], [0.34483, 0.40556],
    [0.33774, 0.40743], [0.33116, 0.4106], [0.32463, 0.41389], [0.31852, 0.41825],
    [0.31246, 0.42272], [0.3064, 0.4272], [0.30086, 0.43299], [0.29532, 0.43878],
    [0.29103, 0.44511], [0.28723, 0.45165], [0.28371, 0.45831], [0.28191, 0.46571],
    [0.28191, 0.4739], [0.28369, 0.48131], [0.28849, 0.48742], [0.29501, 0.49074],
    [0.30247, 0.49167], [0.30958, 0.48981], [0.3161, 0.48651], [0.32216, 0.48204],
    [0.32796, 0.47691], [0.33428, 0.47308], [0.34068, 0.46944], [0.34741, 0.46667],
    [0.35414, 0.46389], [0.36124, 0.46204], [0.36871, 0.46111], [0.37655, 0.46111],
    [0.38423, 0.46149], [0.39149, 0.46296], [0.39869, 0.46456], [0.40553, 0.46707],
    [0.41211, 0.47024], [0.41843, 0.47406], [0.42475, 0.47788], [0.43055, 0.48302],
    [0.43661, 0.48749], [0.44319, 0.49066], [0.45062, 0.49167], [0.45764, 0.48961],
    [0.46365, 0.48511], [0.4672, 0.47846], [0.46809, 0.47066], [0.46776, 0.46262],
    [0.46543, 0.45544], [0.46232, 0.4486], [0.45803, 0.44228], [0.45374, 0.43595],
    [0.4482, 0.43016], [0.44241, 0.425], [0.4366, 0.41989], [0.43041, 0.41574],
    [0.42405, 0.41204], [0.41764, 0.40843], [0.4108, 0.40591], [0.40384, 0.4037],
    [0.39674, 0.40185], [0.38927, 0.40093], [0.38181, 0.4], [0.37397, 0.4],
  ],
  closed_right: [
    [0.64273, 0.40093], [0.63546, 0.40203], [0.62842, 0.4037], [0.62145, 0.40556],
    [0.61485, 0.40833], [0.60822, 0.41105], [0.60173, 0.41412], [0.5955, 0.41784],
    [0.58954, 0.42223], [0.58367, 0.42685], [0.57812, 0.4323], [0.57267, 0.43799],
    [0.56785, 0.44395], [0.56383, 0.45026], [0.56071, 0.45696], [0.55851, 0.46405],
    [0.55762, 0.47172], [0.55897, 0.47918], [0.56254, 0.48569], [0.5685, 0.49007],
    [0.57558, 0.49167], [0.58304, 0.49105], [0.58978, 0.48863], [0.59601, 0.48491],
    [0.60162, 0.47963], [0.60749, 0.475], [0.61373, 0.4713], [0.62014, 0.46804],
    [0.62689, 0.46562], [0.63363, 0.4632], [0.64088, 0.46204], [0.64822, 0.46111],
    [0.65592, 0.46111], [0.66326, 0.46204], [0.67023, 0.46389], [0.6772, 0.46574],
    [0.68372, 0.46874], [0.69004, 0.47222], [0.69617, 0.47619], [0.70188, 0.48122],
    [0.70785, 0.4856], [0.71388, 0.48981], [0.72086, 0.49167], [0.72809, 0.49048],
    [0.73432, 0.48675], [0.73848, 0.4805], [0.74025, 0.47322], [0.74025, 0.46517],
    [0.73848, 0.45789], [0.73582, 0.451], [0.73227, 0.44448], [0.72747, 0.43851],
    [0.72265, 0.43255], [0.7172, 0.42686], [0.7115, 0.42182], [0.70553, 0.41744],
    [0.6993, 0.41371], [0.693, 0.41019], [0.68639, 0.40741], [0.67958, 0.40515],
    [0.67257, 0.40339], [0.66548, 0.40185], [0.65814, 0.40093], [0.65044, 0.40093],
  ],
};

const LEFT_PTS: MutablePoint[] = CONTOURS.open_left.map(() => [0, 0]);
const RIGHT_PTS: MutablePoint[] = CONTOURS.open_right.map(() => [0, 0]);

const easeInCubic = (t: number) => t * t * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutExpoish = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t));
const smoothstep = (e0: number, e1: number, x: number) => {
  const v = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return v * v * (3 - 2 * v);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function loadAndDecode(src: string): Promise<DecodedAsset> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      if (typeof createImageBitmap === 'function') {
        try {
          const bmp = await createImageBitmap(img, {
            premultiplyAlpha: 'premultiply',
            resizeQuality: 'high',
          });
          resolve(bmp);
          return;
        } catch {
          // Fallback to HTMLImageElement if ImageBitmap decode is unavailable
        }
      }
      resolve(img);
    };
    img.onerror = reject;
    img.src = src;
  });
}

function traceSmoothClosedSpline(
  c: CanvasRenderingContext2D,
  pts: MutablePoint[],
  ox = 0,
  oy = 0
) {
  const n = pts.length;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    if (i === 0) c.moveTo(p1[0] + ox, p1[1] + oy);
    c.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6 + ox,
      p1[1] + (p2[1] - p0[1]) / 6 + oy,
      p2[0] - (p3[0] - p1[0]) / 6 + ox,
      p2[1] - (p3[1] - p1[1]) / 6 + oy,
      p2[0] + ox,
      p2[1] + oy
    );
  }
  c.closePath();
}

function drawMorphedContourEye(
  c: CanvasRenderingContext2D,
  W: number,
  H: number,
  openPts: readonly Point[],
  closedPts: readonly Point[],
  outPts: MutablePoint[],
  mt: number,
  gx: number,
  gy: number
) {
  let minY = Infinity;
  let maxY = -Infinity;
  let cx = 0;
  const len = openPts.length;
  for (let i = 0; i < len; i++) {
    const x = lerp(openPts[i][0], closedPts[i][0], mt) * W + gx;
    const y = lerp(openPts[i][1], closedPts[i][1], mt) * H + gy;
    outPts[i][0] = x;
    outPts[i][1] = y;
    cx += x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  cx /= len;

  c.save();
  traceSmoothClosedSpline(c, outPts, 0, H * 0.0022);
  c.lineWidth = H * 0.0055;
  c.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  c.stroke();
  traceSmoothClosedSpline(c, outPts, 0, -H * 0.0018);
  c.lineWidth = H * 0.0042;
  c.strokeStyle = 'rgba(182, 194, 214, 0.45)';
  c.stroke();
  c.restore();

  c.save();
  traceSmoothClosedSpline(c, outPts, 0, 0);
  const grad = c.createLinearGradient(cx, minY, cx, maxY);
  grad.addColorStop(0, '#151e2b');
  grad.addColorStop(0.38, '#222f40');
  grad.addColorStop(0.85, '#1b2636');
  grad.addColorStop(1, '#121a24');
  c.fillStyle = grad;
  c.fill();
  c.clip();
  traceSmoothClosedSpline(c, outPts, 0, H * 0.0075);
  c.lineWidth = H * 0.011;
  c.strokeStyle = 'rgba(9, 13, 20, 0.52)';
  c.stroke();
  c.restore();
}

function sampleBlinkEnvelope(ms: number, speed = 1): number {
  const closeMs = 115 / speed;
  const holdMs = 95 / speed;
  const openMs = 145 / speed;
  const total = closeMs + holdMs + openMs;
  if (ms < 0 || ms > total) return 0;
  if (ms < closeMs) return easeInCubic(ms / closeMs);
  if (ms < closeMs + holdMs) return 1;
  return 1 - easeOutCubic((ms - closeMs - holdMs) / openMs);
}

export const SplashBoot: React.FC = () => {
  const { dismissSplash, reducedMotion } = useApp();
  const [isDone, setIsDone] = useState(false);

  const rootRef = useRef<HTMLElement | null>(null);
  const mascotRef = useRef<HTMLDivElement | null>(null);
  const wordmarkRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const bottomLoaderWrapRef = useRef<HTMLDivElement | null>(null);
  const loaderFillRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const exitedRef = useRef(false);

  const triggerExit = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    setIsDone(true);
    window.setTimeout(() => {
      dismissSplash();
    }, EXIT_FADE_MS);
  }, [dismissSplash]);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let holdTimer: number | null = null;
    const decodedBitmaps: DecodedAsset[] = [];

    const fallbackTimer = window.setTimeout(
      () => {
        if (!cancelled) triggerExit();
      },
      reducedMotion ? 1200 : 6200
    );

    const startSplash = async () => {
      try {
        const fontReadyPromise = document.fonts?.ready
          ? Promise.race([
              document.fonts.ready.catch(() => undefined),
              new Promise<void>((resolve) => window.setTimeout(resolve, 450)),
            ])
          : Promise.resolve();

        const [bodyAsset, openAsset, closedAsset] = await Promise.all([
          loadAndDecode('/splash/assets/mascot_eyeless_ultra_hd.png'),
          loadAndDecode('/splash/assets/eye_patch_open.png'),
          loadAndDecode('/splash/assets/eye_patch_closed.png'),
          fontReadyPromise,
        ]);

        decodedBitmaps.push(bodyAsset, openAsset, closedAsset);

        if (cancelled) return;

        const splashRoot = rootRef.current;
        const mascotActor = mascotRef.current;
        const wordmarkActor = wordmarkRef.current;
        const ambientGlow = glowRef.current;
        const bottomLoaderWrap = bottomLoaderWrapRef.current;
        const loaderFill = loaderFillRef.current;
        const canvas = canvasRef.current;
        const ctx =
          canvas?.getContext('2d', { alpha: true, desynchronized: true }) ??
          canvas?.getContext('2d', { alpha: true });

        if (!splashRoot || !mascotActor || !wordmarkActor || !ambientGlow || !canvas || !ctx) {
          triggerExit();
          return;
        }

        const drawFrame = (mt: number, gx: number, gy: number) => {
          const W = canvas.width;
          const H = canvas.height;
          ctx.clearRect(0, 0, W, H);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(bodyAsset, 0, 0, W, H);

          const gxo = gx * W * (1 - mt * 0.65);
          const gyo = gy * H * (1 - mt * 0.65);

          if (mt > 0.005 && mt < 0.995) {
            drawMorphedContourEye(ctx, W, H, CONTOURS.open_left, CONTOURS.closed_left, LEFT_PTS, mt, gxo, gyo);
            drawMorphedContourEye(ctx, W, H, CONTOURS.open_right, CONTOURS.closed_right, RIGHT_PTS, mt, gxo, gyo);
          }

          const px = PATCH_NX * W + gxo;
          const py = PATCH_NY * H + gyo;
          const pw = PATCH_NW * W;
          const ph = PATCH_NH * H;

          const openAlpha = 1 - smoothstep(0.0, 0.14, mt);
          if (openAlpha > 0.001) {
            ctx.save();
            ctx.globalAlpha = openAlpha;
            ctx.drawImage(openAsset, px, py, pw, ph);
            ctx.restore();
          }

          const closedAlpha = smoothstep(0.86, 1.0, mt);
          if (closedAlpha > 0.001) {
            ctx.save();
            ctx.globalAlpha = closedAlpha;
            ctx.drawImage(closedAsset, px, py, pw, ph);
            ctx.restore();
          }
        };

        if (reducedMotion) {
          drawFrame(0, 0, 0);
          mascotActor.style.transform = 'translate3d(0px, 0px, 0) scale(1) rotate(0deg)';
          wordmarkActor.style.opacity = '1';
          wordmarkActor.style.transform = 'translate3d(0px, 0, 0) scale(1)';
          ambientGlow.style.opacity = '0.68';
          ambientGlow.style.transform = 'translate3d(0, 0, 0) scale(1)';
          if (bottomLoaderWrap && loaderFill) {
            bottomLoaderWrap.style.opacity = '1';
            bottomLoaderWrap.style.transform = 'translate3d(-50%, 0px, 0)';
            loaderFill.style.transform = 'scaleX(1) translateZ(0)';
          }
          holdTimer = window.setTimeout(triggerExit, 550);
          return;
        }

        // Cache layout metrics once and on viewport resize so animation frames cause zero layout reflow
        let introScale = 14.5;
        let cx = 82;
        const measureLayout = () => {
          const baseW = mascotActor.offsetWidth || 74;
          const baseH = mascotActor.offsetHeight || 70.8;
          const rootW = splashRoot.clientWidth || window.innerWidth;
          const rootH = splashRoot.clientHeight || window.innerHeight;
          introScale = Math.max(14.5, rootW / (baseW * 0.78), rootH / (baseH * 0.76));
          const marginL = parseFloat(getComputedStyle(wordmarkActor).marginLeft) || 12;
          cx = ((wordmarkActor.offsetWidth || 136) + marginL) / 2;
        };

        measureLayout();
        window.addEventListener('resize', measureLayout, { passive: true });

        let lastBlinkQ = -1;
        let lastGxQ = -999;
        let lastGyQ = -999;
        let splashStart: number | null = null;
        let completed = false;

        const cleanupResize = () => {
          window.removeEventListener('resize', measureLayout);
        };

        const tick = (now: number) => {
          if (cancelled) {
            cleanupResize();
            return;
          }
          if (splashStart === null) splashStart = now;
          const elapsed = now - splashStart;
          const p = Math.min(1, elapsed / DURATION);

          let tx = cx;
          let ty = 0;
          let sc = introScale;
          let rot = 0;

          if (p < 0.18) {
            const k = easeInOutSine(p / 0.18);
            ty = lerp(0, -3, k);
            sc = lerp(introScale, introScale * 1.02, k);
            rot = lerp(0, 2.2, k);
          } else if (p < 0.38) {
            const k = easeInOutSine((p - 0.18) / 0.2);
            ty = lerp(-3, 2, k);
            sc = lerp(introScale * 1.02, introScale * 1.01, k);
            rot = lerp(2.2, -2.2, k);
          } else if (p < 0.48) {
            const k = easeInOutSine((p - 0.38) / 0.1);
            ty = lerp(2, 0, k);
            sc = lerp(introScale * 1.01, introScale, k);
            rot = lerp(-2.2, 0, k);
          } else if (p < 0.62) {
            const k = easeOutExpoish((p - 0.48) / 0.14);
            sc = lerp(introScale, 1.0, k);
            rot = lerp(0, 5.2, k);
          } else if (p < 0.67) {
            const k = easeInOutSine((p - 0.62) / 0.05);
            sc = 1.0;
            rot = lerp(5.2, 0, k);
          } else {
            const k = easeOutExpoish((p - 0.67) / 0.14);
            tx = lerp(cx, 0, k);
            sc = 1.0;
            rot = 0;
          }

          // Eyes move: center -> right (+0.022) -> left (-0.022) -> center (0)
          let gx = 0;
          let gy = 0;
          if (p < 0.08) {
            const k = easeInOutSine(p / 0.08);
            gx = lerp(0, 0.022, k);
            gy = lerp(0, -0.004, k);
          } else if (p < 0.2) {
            gx = 0.022;
            gy = -0.004;
          } else if (p < 0.3) {
            const k = easeInOutSine((p - 0.2) / 0.1);
            gx = lerp(0.022, -0.022, k);
            gy = lerp(-0.004, 0.003, k);
          } else if (p < 0.4) {
            gx = -0.022;
            gy = 0.003;
          } else if (p < 0.49) {
            const k = easeInOutSine((p - 0.4) / 0.09);
            gx = lerp(-0.022, 0, k);
            gy = lerp(0.003, 0, k);
          }

          // Two natural eye blinks (~460ms & ~1480ms)
          const blinkT = Math.max(
            sampleBlinkEnvelope(elapsed - 460, 1.02),
            sampleBlinkEnvelope(elapsed - 1480, 1.05)
          );

          // Wordmark enters using Plus Jakarta Sans 700
          let wmOpacity = 0;
          let wmX = -16;
          let wmScale = 0.94;
          if (p >= 0.66) {
            const k = easeOutExpoish(Math.min(1, (p - 0.66) / 0.13));
            wmOpacity = k;
            wmX = lerp(-16, 0, k);
            wmScale = lerp(0.94, 1, k);
          }

          // Ambient radial glow
          let glowOp = 0;
          let glowScale = 0.85;
          if (p >= 0.48 && p < 0.66) {
            const k = easeInOutSine((p - 0.48) / 0.18);
            glowOp = lerp(0, 0.9, k);
            glowScale = lerp(0.85, 1.05, k);
          } else if (p >= 0.66) {
            const k = easeInOutSine((p - 0.66) / 0.34);
            glowOp = lerp(0.9, 0.68, k);
            glowScale = lerp(1.05, 1.0, k);
          }

          // Thin 2.5px white bottom loader bar appears cleanly AFTER NawakAi text enters
          let loaderOpacity = 0;
          let loaderY = 6;
          let loaderScaleX = 0;
          if (p >= 0.74) {
            const fadeK = easeOutCubic(Math.min(1, (p - 0.74) / 0.06));
            loaderOpacity = fadeK;
            loaderY = lerp(6, 0, fadeK);
            const fillP = Math.min(1, (p - 0.75) / 0.24);
            loaderScaleX = easeInOutCubic(fillP);
          }

          mascotActor.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
          wordmarkActor.style.opacity = wmOpacity.toFixed(3);
          wordmarkActor.style.transform = `translate3d(${wmX.toFixed(2)}px, 0, 0) scale(${wmScale.toFixed(4)})`;
          ambientGlow.style.opacity = glowOp.toFixed(3);
          ambientGlow.style.transform = `translate3d(0, 0, 0) scale(${glowScale.toFixed(4)})`;

          if (bottomLoaderWrap && loaderFill) {
            bottomLoaderWrap.style.opacity = loaderOpacity.toFixed(3);
            bottomLoaderWrap.style.transform = `translate3d(-50%, ${loaderY.toFixed(2)}px, 0)`;
            loaderFill.style.transform = `scaleX(${loaderScaleX.toFixed(4)}) translateZ(0)`;
          }

          // Skip canvas redraw when quantized gaze & blink values haven't changed
          const bq = Math.round(blinkT * 1000);
          const gxq = Math.round(gx * 10000);
          const gyq = Math.round(gy * 10000);
          if (bq !== lastBlinkQ || gxq !== lastGxQ || gyq !== lastGyQ) {
            lastBlinkQ = bq;
            lastGxQ = gxq;
            lastGyQ = gyq;
            const mt = easeInOutSine(Math.max(0, Math.min(1, blinkT)));
            drawFrame(mt, gx, gy);
          }

          if (p < 1) {
            rafId = window.requestAnimationFrame(tick);
          } else if (!completed) {
            completed = true;
            cleanupResize();
            holdTimer = window.setTimeout(triggerExit, 120);
          }
        };

        rafId = window.requestAnimationFrame(tick);
      } catch {
        if (!cancelled) triggerExit();
      }
    };

    void startSplash();

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      if (holdTimer !== null) window.clearTimeout(holdTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      for (const asset of decodedBitmaps) {
        if ('close' in asset && typeof asset.close === 'function') {
          try {
            asset.close();
          } catch {
            // Ignore bitmap cleanup error if already detached
          }
        }
      }
    };
  }, [reducedMotion, triggerExit]);

  return (
    <main
      ref={rootRef}
      onClick={triggerExit}
      aria-label="NawakAi splash screen"
      style={{
        backgroundColor: '#000000',
        contain: 'layout style paint',
        transition: `opacity ${EXIT_FADE_MS}ms cubic-bezier(0.2, 0, 0, 1)`,
      }}
      className={`fixed inset-0 z-[120] flex items-center justify-center overflow-hidden select-none ${
        isDone ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        ref={glowRef}
        aria-hidden="true"
        style={{
          opacity: 0,
          transform: 'translate3d(0, 0, 0) scale(0.85)',
          background:
            'radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.24) 0%, rgba(6, 182, 212, 0.12) 34%, rgba(0, 0, 0, 0) 68%)',
          willChange: 'opacity, transform',
        }}
        className="pointer-events-none absolute -inset-[30%]"
      />

      <div className="relative z-[2] flex items-center justify-center pointer-events-none">
        <div
          ref={mascotRef}
          style={{
            width: 'clamp(64px, min(18.97vw, 9.024dvh), 92px)',
            aspectRatio: '1129 / 1080',
            transformOrigin: 'center center',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            willChange: 'transform',
          }}
          className="relative shrink-0"
        >
          <canvas
            ref={canvasRef}
            width={BASE_W}
            height={BASE_H}
            aria-label="NawakAi"
            style={{
              imageRendering: 'auto',
              transform: 'translateZ(0)',
            }}
            className="block w-full h-full"
          />
        </div>

        <div
          ref={wordmarkRef}
          style={{
            marginLeft: 'calc(clamp(64px, min(18.97vw, 9.024dvh), 92px) * 0.155)',
            fontFamily: "'Plus Jakarta Sans', 'Google Sans', 'Segoe UI', system-ui, sans-serif",
            fontWeight: 700,
            fontSize: 'calc(clamp(64px, min(18.97vw, 9.024dvh), 92px) * 0.44)',
            lineHeight: 1,
            letterSpacing: '-0.032em',
            fontFeatureSettings: '"ss01" 1, "cv01" 1',
            color: '#ffffff',
            opacity: 0,
            transformOrigin: 'left center',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            willChange: 'transform, opacity',
          }}
          className="whitespace-nowrap"
        >
          NawakAi
        </div>
      </div>

      <div
        ref={bottomLoaderWrapRef}
        aria-hidden="true"
        style={{
          bottom: 'max(48px, calc(env(safe-area-inset-bottom, 0px) + 32px))',
          transform: 'translate3d(-50%, 6px, 0)',
          width: 'clamp(128px, 36vw, 176px)',
          opacity: 0,
          willChange: 'opacity, transform',
        }}
        className="pointer-events-none absolute left-1/2 z-[3]"
      >
        <div
          style={{
            height: '2.5px',
            borderRadius: '999px',
            backgroundColor: 'rgba(255, 255, 255, 0.16)',
          }}
          className="relative w-full overflow-hidden"
        >
          <div
            ref={loaderFillRef}
            style={{
              borderRadius: '999px',
              backgroundColor: '#ffffff',
              boxShadow: '0 0 10px rgba(255, 255, 255, 0.48)',
              transformOrigin: 'left center',
              transform: 'scaleX(0) translateZ(0)',
              willChange: 'transform',
            }}
            className="h-full w-full"
          />
        </div>
      </div>
    </main>
  );
};
