import { loadImage } from './photo';
import type { PosePhoto, View } from './report2';

interface Mark { x: number; y: number; visibility?: number }
interface PoseApi { setOptions(o: object): void; reset(): void; onResults(f: (r: { poseLandmarks?: Mark[]; segmentationMask?: CanvasImageSource }) => void): void; send(o: { image: HTMLCanvasElement }): Promise<void> }
declare global { interface Window { Pose?: new (o: { locateFile: (f: string) => string }) => PoseApi } }

const PACK = ['pose_landmark_full.tflite', 'pose_solution_packed_assets.data', 'pose_web.binarypb'], files: Record<string, string> = {};
let ready: Promise<PoseApi> | null = null;
const load = (base: string) => ready ??= Promise.all(PACK.map(async n => {
  const res = await fetch(`${base}${n.split('.')[0]}.json`);
  if (!res.ok) throw new Error(String(res.status));
  const { b64 } = await res.json() as { b64: string };
  files[n] = URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))]));
})).then(() => new Promise<PoseApi>((ok, no) => {
  const s = document.createElement('script');
  s.src = `${base}pose.js`;
  s.onload = () => { try {
    const p = new window.Pose!({ locateFile: f => files[f] ?? new URL(base + f, document.baseURI).href });
    p.setOptions({ staticImageMode: true, modelComplexity: 1, enableSegmentation: true, minDetectionConfidence: 0.5 });
    ok(p);
  } catch (e) { no(e); } };
  s.onerror = no;
  document.head.append(s);
})).catch(e => { ready = null; throw e; });

export interface Found { photo: Omit<PosePhoto, 'url' | 'ratio'>; face: { x: number; y: number; r: number }; warn: string }
let queue: Promise<unknown> = Promise.resolve();
/** 사진은 이 기기 안에서만 분석한다. 사람을 못 찾으면 null. */
export function findPose(url: string, view: View, base = '/pose/'): Promise<Found | null> {
  const run = queue.then(() => detect(url, view, base));
  queue = run.catch(() => {});
  return run;
}
async function detect(url: string, view: View, base: string): Promise<Found | null> {
  const pose = await load(base), img = await loadImage(url), k = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'), W = c.width = Math.round(img.naturalWidth * k), H = c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d')!.drawImage(img, 0, 0, W, H);
  let l: Mark[] | undefined, mask: Uint8ClampedArray | undefined;
  pose.reset(); // 앞 사진에서 찾은 자리를 이어 쓰지 않게 한다
  await new Promise<void>((ok, no) => {
    const t = setTimeout(() => no(new Error('time')), 90000);
    pose.onResults(r => {
      l = r.poseLandmarks;
      if (r.segmentationMask) {
        const q = document.createElement('canvas'); q.width = W; q.height = H;
        const g = q.getContext('2d', { willReadFrequently: true })!; g.drawImage(r.segmentationMask, 0, 0, W, H); mask = g.getImageData(0, 0, W, H).data;
      }
      clearTimeout(t); ok();
    });
    pose.send({ image: c }).catch(no);
  });
  if (!l) return null;
  const at = (i: number) => ({ x: l![i].x, y: l![i].y }), mid = (a: number, b: number) => ({ x: (l![a].x + l![b].x) / 2, y: (l![a].y + l![b].y) / 2 });
  const seen = (i: number) => l![i].visibility ?? 0, photo: Found['photo'] = { pts: {} };
  const s = mid(11, 12), h = mid(23, 24), ankle = mid(27, 28), tall = (ankle.y - s.y) * H, warn: string[] = [];
  if (view === 'front') photo.pts = { eR: at(8), eL: at(7), sR: at(12), sL: at(11), hR: at(24), hL: at(23) };
  else { const o = seen(11) >= seen(12) ? 0 : 1; photo.pts = { e: at(7 + o), s: at(11 + o), h: at(23 + o) }; photo.facing = l[0].x < l[7 + o].x ? -1 : 1; }
  if (Math.min(seen(27), seen(28)) < 0.5 || ankle.y > 1) warn.push('발끝까지 나온 사진이 더 정확해요.');
  const wide = (Math.abs(l[11].x - l[12].x) * W) / tall;
  if (view === 'front' && wide < 0.17) warn.push('앞모습이 아니라 옆모습 같아요.');
  if (view === 'side' && wide > 0.2) warn.push('옆모습이 아니라 앞모습 같아요.');
  if (mask && tall > 0 && h.y > s.y) {
    const m = mask, run = (t: number) => {
      const y = Math.round((s.y + (h.y - s.y) * t) * H), on = (x: number) => m[(y * W + x) * 4 + 3] > 127 && m[(y * W + x) * 4] > 127;
      let a = Math.round((s.x + (h.x - s.x) * t) * W), b = a;
      if (!on(a)) return 0;
      while (a > 0 && on(a - 1)) a--;
      while (b < W - 1 && on(b + 1)) b++;
      return b - a;
    };
    const runs = (a: number, b: number) => Array.from({ length: Math.round((b - a) / 0.02) + 1 }, (_, i) => run(a + i * 0.02)).filter(Boolean);
    const waist = runs(0.5, 0.85), hip = runs(0.95, 1.15);
    if (waist.length) photo.waist = Math.min(...waist) / tall;
    if (hip.length && view === 'front') photo.hip = Math.max(...hip) / tall;
  }
  const xs = [0, 7, 8].map(i => l![i].x * W), fx = (Math.min(...xs) + Math.max(...xs)) / 2 / W, fy = (l[0].y + mid(7, 8).y) / 2;
  const r = Math.max((Math.max(...xs) - Math.min(...xs)) * 0.95, Math.abs(s.y - fy) * H * 0.55) / H;
  return { photo, face: { x: fx, y: fy, r }, warn: warn.join(' ') };
}
