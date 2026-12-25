/**
 * Splash final + fullscreen (checklist entry-flow item 7).
 * Bundel splash-nawakai-global-final.zip (ACC Ferry 2026-12-25):
 * muka full-bleed lirik/kedip -> zoom-out stay lockup -> morph di
 * lockup (tanpa bounce) -> wordmark per huruf -> spinner busur kecil.
 * Dynamic colour 16 palet; Burgundy Klasik/Emas = warna resmi
 * Official NawakAi (dipisah dari palet lain, keputusan Ferry).
 * Modul murni supaya timeline/palet/cover bisa diuji unit.
 */
export const SPLASH_DURATION_MS = 6300;
export const SPLASH_REDUCED_MOTION_MS = 420;
/**
 * Anti-macet (Bagian 3): watchdog keras independen dari rAF. Bila frame
 * berhenti (tab/WebView dibekukan, WebGL hang, auth lambat) splash tetap
 * di-dismiss paling lambat segini; reduced-motion jauh lebih singkat.
 */
export const SPLASH_WATCHDOG_MS = 7500;
export const SPLASH_REDUCED_WATCHDOG_MS = 1800;
/** Tap-skip baru diterima setelah 2500ms (hindari skip tak sengaja); TIDAK dikunci authResolved. */
export const SPLASH_TAP_SKIP_MIN_MS = 2500;
/** Update checker otomatis ditunda sampai splash unmount + idle segini. */
export const SPLASH_UPDATER_IDLE_MS = 1500;
export function splashWatchdogMs(reducedMotion=false):number {
  return reducedMotion ? SPLASH_REDUCED_WATCHDOG_MS : SPLASH_WATCHDOG_MS;
}
/** Watchdog: paksa dismiss walau auth belum resolved (gerbang auth tetap di entryFlow). */
export function shouldForceExitSplash(ms:number, reducedMotion=false):boolean {
  return ms >= splashWatchdogMs(reducedMotion);
}
/** Tap-skip: sesudah 2500ms, TIDAK dikunci authResolved (gerbang auth tetap di entryFlow); reduced-motion boleh langsung. Parameter auth dipertahankan untuk kompatibilitas pemanggil. */
export function canTapSkipSplash(ms:number, _isAuthResolved?:boolean, reducedMotion=false):boolean {
  return reducedMotion || ms >= SPLASH_TAP_SKIP_MIN_MS;
}
/**
 * Elapsed dari jam dinding (Date.now), bukan akumulasi rAF: sesudah tab/
 * WebView dibekukan lalu visible lagi, elapsed langsung melompat ke nilai
 * sebenarnya sehingga fase/exit mengejar, bukan mengulang dari titik beku.
 */
export function splashElapsedMs(startWallMs:number, nowWallMs:number):number {
  return Math.max(0, nowWallMs - startWallMs);
}
export type SplashPhase = 'look-right'|'look-left'|'squint-right'|'curious-left-zoom'|'morph-lockup'|'wordmark'|'spinner'|'done';
export const SPLASH_PHASES: readonly {atMs:number;phase:SplashPhase}[] = [
  {atMs:0,phase:'look-right'},{atMs:660,phase:'look-left'},
  {atMs:1250,phase:'squint-right'},{atMs:2050,phase:'curious-left-zoom'},
  {atMs:3000,phase:'morph-lockup'},{atMs:5350,phase:'wordmark'},
  {atMs:5800,phase:'spinner'},{atMs:6300,phase:'done'},
];
export function splashPhaseAt(ms:number, reducedMotion=false):SplashPhase {
  if (reducedMotion) return ms>=SPLASH_REDUCED_MOTION_MS?'done':'wordmark';
  let p:SplashPhase='look-right';
  for (const e of SPLASH_PHASES) if (ms>=e.atMs) p=e.phase;
  return p;
}
/** Splash hanya selesai bila animasi selesai DAN auth resolved (item 1/2): zero-flicker. */
export function shouldExitSplash(ms:number, isAuthResolved:boolean, reducedMotion=false):boolean {
  return isAuthResolved && splashPhaseAt(ms,reducedMotion)==='done';
}
export interface SplashPalette {id:string;name:string;official:boolean;bg:string[];glow:string[];accent:string;spin:string[];ring:string}
export const SPLASH_PALETTES: readonly SplashPalette[] = [
  { id: "burgundy_klasik", name: "Burgundy Klasik", official: true, bg: ["#9E1B32", "#6E0F22", "#2B060E"], glow: ["rgba(229,72,107,.34)", "rgba(158,27,50,.20)"], accent: "#E5486B", spin: ["#9E1B32", "#E5486B", "#FDA4AF"], ring: "rgba(253,164,175,.18)" },
  { id: "burgundy_emas", name: "Burgundy Emas", official: true, bg: ["#8C2438", "#4A0E1C", "#20060D"], glow: ["rgba(232,196,118,.36)", "rgba(166,124,46,.22)"], accent: "#E8C476", spin: ["#8C2438", "#E8C476", "#FFF3D6"], ring: "rgba(232,196,118,.22)" },
  { id: "sky", name: "Sky", official: false, bg: ["#0F5E83", "#0A3C55", "#041620"], glow: ["rgba(79,179,218,.34)", "rgba(23,134,180,.20)"], accent: "#7ACCEB", spin: ["#0F5E83", "#4FB3DA", "#E1F2FA"], ring: "rgba(152,213,238,.18)" },
  { id: "slate", name: "Slate", official: false, bg: ["#253745", "#11212D", "#06141B"], glow: ["rgba(155,168,171,.30)", "rgba(74,92,106,.20)"], accent: "#CCD0CF", spin: ["#253745", "#9BA8AB", "#FFFFFF"], ring: "rgba(204,208,207,.18)" },
  { id: "twilight", name: "Twilight", official: false, bg: ["#27425D", "#16264D", "#0E1B48"], glow: ["rgba(193,141,180,.32)", "rgba(135,167,208,.20)"], accent: "#C18DB4", spin: ["#27425D", "#87A7D0", "#E2CAD8"], ring: "rgba(193,141,180,.20)" },
  { id: "elan", name: "Elan", official: false, bg: ["#6A2931", "#421A21", "#1B090D"], glow: ["rgba(231,216,195,.30)", "rgba(198,183,162,.18)"], accent: "#E7D8C3", spin: ["#6A2931", "#C6B7A2", "#F3ECE2"], ring: "rgba(231,216,195,.20)" },
  { id: "fae_opal", name: "Fae Opal", official: false, bg: ["#6850AD", "#3D1E5C", "#140619"], glow: ["rgba(217,115,82,.32)", "rgba(104,80,173,.22)"], accent: "#F0A488", spin: ["#6850AD", "#D97352", "#FFE3D6"], ring: "rgba(217,115,82,.20)" },
  { id: "sky_cyan", name: "Sky Cyan", official: false, bg: ["#38A3C7", "#0F5E83", "#07314A"], glow: ["rgba(125,214,246,.34)", "rgba(117,144,247,.20)"], accent: "#7DD6F6", spin: ["#0F5E83", "#7DD6F6", "#E1F2FA"], ring: "rgba(125,214,246,.18)" },
  { id: "periwinkle_indigo", name: "Periwinkle Indigo", official: false, bg: ["#6970E6", "#3E43A6", "#1B1F54"], glow: ["rgba(121,126,246,.34)", "rgba(80,205,225,.20)"], accent: "#A5A9FF", spin: ["#3E43A6", "#797EF6", "#50CDE1"], ring: "rgba(121,126,246,.18)" },
  { id: "aqua_turquoise", name: "Aqua Turquoise", official: false, bg: ["#24B6B8", "#0C7578", "#063B3D"], glow: ["rgba(74,222,222,.34)", "rgba(35,179,232,.20)"], accent: "#4ADEDE", spin: ["#0C7578", "#4ADEDE", "#E0FFFF"], ring: "rgba(74,222,222,.18)" },
  { id: "vibrant_azure", name: "Vibrant Azure", official: false, bg: ["#1A94D9", "#1655A6", "#0A2654"], glow: ["rgba(26,167,236,.34)", "rgba(32,72,168,.22)"], accent: "#5CC8FF", spin: ["#1655A6", "#1AA7EC", "#D6F0FF"], ring: "rgba(26,167,236,.18)" },
  { id: "mint_seafoam", name: "Mint Seafoam", official: false, bg: ["#3CB595", "#15755F", "#0B3D32"], glow: ["rgba(134,227,206,.34)", "rgba(191,232,172,.20)"], accent: "#86E3CE", spin: ["#15755F", "#86E3CE", "#EFFFF8"], ring: "rgba(134,227,206,.18)" },
  { id: "warm_butter", name: "Warm Butter", official: false, bg: ["#D98E2B", "#9C5A11", "#4A2B09"], glow: ["rgba(255,221,149,.36)", "rgba(254,160,132,.22)"], accent: "#FFDD95", spin: ["#9C5A11", "#FFDD95", "#FFF6E0"], ring: "rgba(255,221,149,.20)" },
  { id: "coral_salmon", name: "Coral Salmon", official: false, bg: ["#D96566", "#9B3042", "#4A141E"], glow: ["rgba(252,136,123,.34)", "rgba(218,161,194,.22)"], accent: "#FC887B", spin: ["#9B3042", "#FC887B", "#FFE8E2"], ring: "rgba(252,136,123,.18)" },
  { id: "burgundy", name: "Burgundi (Apps)", official: false, bg: ["#7B1E3A", "#4A0E23", "#20060D"], glow: ["rgba(178,58,90,.36)", "rgba(242,182,198,.20)"], accent: "#F2B6C6", spin: ["#7B1E3A", "#B23A5A", "#F2B6C6"], ring: "rgba(242,182,198,.20)" },
  { id: "material_you", name: "Material You", official: false, bg: ["#2563EB", "#1E3A8A", "#0B101B"], glow: ["rgba(96,165,250,.34)", "rgba(37,99,235,.20)"], accent: "#A8C7FA", spin: ["#1D5FD6", "#60A5FA", "#EFF6FF"], ring: "rgba(147,197,253,.18)" },
];
export const OFFICIAL_PALETTES = SPLASH_PALETTES.filter(p=>p.official);
export const DEFAULT_PALETTE_ID = 'burgundy_klasik';
/** Tema aktif app -> palet splash; id tak dikenal jatuh ke Burgundy Klasik resmi. */
export function resolveSplashPalette(themeId?:string|null):SplashPalette {
  return SPLASH_PALETTES.find(p=>p.id===themeId) ?? SPLASH_PALETTES[0];
}
/** Cover global mockup: sisi mana pun lebih menuntut menang (max, bukan min repo lama). */
export function introCoverScale(rootW:number,rootH:number,mascotW:number,mascotH:number):number {
  if ([rootW,rootH,mascotW,mascotH].some(v=>!(v>0))) return 1;
  return Math.max(rootW/(mascotW*0.56), rootH/(mascotH*0.58))*1.02;
}
export function coverPercent(rootW:number,rootH:number,mascotW:number,mascotH:number) {
  const s=introCoverScale(rootW,rootH,mascotW,mascotH);
  return {width:mascotW*0.56*s/rootW*100, height:mascotH*0.58*s/rootH*100};
}
/**
 * Rencana fullscreen S21 Ultra: immersive selama splash, restore sesudah.
 * Native: WindowInsetsController.hide(statusBars|navigationBars),
 * behavior show-transient-by-swipe; restore show() saat exit splash.
 * Web: root 100dvw x 100lvh (fallback 100dvh), kompensasi inset
 * negatif safe-area supaya background mentok tepi fisik.
 */
export interface FullscreenPlan {hideSystemBars:boolean;restoreAfterSplash:true;rootHeight:'100lvh';rootWidth:'100dvw';insetCompensation:true;behavior:'show-transient-by-swipe'}
export function splashFullscreenPlan(isSplashActive:boolean):FullscreenPlan {
  return {hideSystemBars:isSplashActive,restoreAfterSplash:true,rootHeight:'100lvh',rootWidth:'100dvw',insetCompensation:true,behavior:'show-transient-by-swipe'};
}
