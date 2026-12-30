/** 휴대폰 사진은 한 장이 5MB를 넘기도 해서, 기기 안에서 줄인 뒤에만 올린다. */
const SIDE = 1280;
export interface Shot { url: string; ratio: number }

export function toShot(src: CanvasImageSource, w: number, h: number): Shot {
  const k = Math.min(1, SIDE / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height);
  return { url: c.toDataURL('image/jpeg', 0.85), ratio: c.width / c.height };
}
export const BAD_PHOTO = '이 사진은 열 수 없어요. 화면을 캡처해서 넣거나, 카메라 설정에서 사진 형식을 JPG로 바꿔 주세요.';
export async function readPhoto(file: File): Promise<Shot> {
  const img = await loadImage(URL.createObjectURL(file), true);
  return toShot(img, img.naturalWidth, img.naturalHeight);
}
export const loadImage = (url: string, free = false) => new Promise<HTMLImageElement>((ok, no) => {
  const i = new Image();
  i.crossOrigin = 'anonymous';
  i.onload = () => { if (free) URL.revokeObjectURL(url); ok(i); };
  i.onerror = () => { if (free) URL.revokeObjectURL(url); no(new Error(BAD_PHOTO)); };
  i.src = url;
});

/** 얼굴 자리를 알아볼 수 없게 뭉갠다. 좌표는 0~1, r은 세로에 대한 비율 */
export async function hideFace(url: string, at: { x: number; y: number; r: number }): Promise<string> {
  const img = await loadImage(url), c = document.createElement('canvas'), w = c.width = img.naturalWidth, h = c.height = img.naturalHeight;
  const g = c.getContext('2d')!, r = at.r * h, x = at.x * w - r, y = at.y * h - r, t = document.createElement('canvas');
  g.drawImage(img, 0, 0);
  t.width = t.height = 7;
  t.getContext('2d')!.drawImage(img, x, y, r * 2, r * 2, 0, 0, 7, 7);
  g.save(); g.beginPath(); g.arc(at.x * w, at.y * h, r, 0, Math.PI * 2); g.clip();
  g.imageSmoothingEnabled = true; g.drawImage(t, x, y, r * 2, r * 2); g.restore();
  return c.toDataURL('image/jpeg', 0.88);
}

/** 리포트 안에서 아직 기기에만 있는 사진(data:)을 하나씩 올리고 주소로 바꾼다. 올린 것은 바로 알려서, 실패해도 다시 올리지 않게 한다. */
export async function uploadShots<T>(value: T, send: (file: Blob) => Promise<string>, tell: (value: T, done: number, all: number) => void): Promise<T> {
  let text = JSON.stringify(value);
  const all = [...new Set([...text.matchAll(/"(data:image\/[^"]+)"/g)].map(m => m[1]))];
  for (const [i, d] of all.entries()) {
    const url = await send(await (await fetch(d)).blob());
    text = text.split(JSON.stringify(d)).join(JSON.stringify(url));
    tell(JSON.parse(text), i + 1, all.length);
  }
  return JSON.parse(text);
}
export async function sendPhoto(file: Blob): Promise<string> {
  const f = new FormData();
  f.append('file', file, 'photo.jpg');
  const res = await fetch('/api/upload-image', { method: 'POST', body: f });
  const j = await res.json().catch(() => ({})) as { url?: string; error?: string };
  if (!res.ok || !j.url) throw new Error(j.error ?? '사진을 올리지 못했어요.');
  return j.url;
}
