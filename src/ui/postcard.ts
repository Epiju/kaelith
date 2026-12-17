/**
 * A postcard of an island: its living scene, stitched large on linen with a cream border and a caption,
 * as a PNG. Sent with the share sheet where there is one (AirDrop, Messages), downloaded elsewhere.
 */
import type { Island } from '../data.ts';
import { CHAPTER_SCENES } from '../scenes/index.ts';

/** WebKit can leave a font pending forever if the first visit goes offline.
 * Canvas can still render with the fallback families in each font declaration. */
export async function loadCanvasFonts(fonts: string[]): Promise<void> {
  if (!document.fonts) return;
  let timer: number | undefined;
  try {
    await Promise.race([
      Promise.all(fonts.map(font => document.fonts.load(font).catch(() => []))),
      new Promise<void>(resolve => { timer = window.setTimeout(resolve, 1500); }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function postcardBlob(island: Island): Promise<Blob | null> {
  const scene = CHAPTER_SCENES[island.id];
  if (!scene) return null;
  const s = 8;
  const pad = 48;
  const foot = 92;
  const W = scene.W * s + pad * 2;
  const H = scene.H * s + pad + foot;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  // cream card with a little linen weave
  ctx.fillStyle = '#fbf4e2';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(120, 100, 70, 0.06)';
  for (let y = 0; y < H; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < W; x += 4) ctx.fillRect(x, y, 1.2, 1.2);
  // the scene, in the evening, the island finished: a moment after its finale
  ctx.save();
  ctx.translate(pad, pad);
  ctx.beginPath();
  ctx.rect(0, 0, scene.W * s, scene.H * s);
  ctx.clip();
  // the night fabric under it (in the game, the page shows through where nothing is stitched)
  ctx.fillStyle = '#161a30';
  ctx.fillRect(0, 0, scene.W * s, scene.H * s);
  scene.draw(ctx, 41.3, s, { taps: [], progress: 1 });
  ctx.restore();
  ctx.strokeStyle = '#c8955a';
  ctx.lineWidth = 4;
  ctx.strokeRect(pad - 2, pad - 2, scene.W * s + 4, scene.H * s + 4);
  // a running stitch around the edge
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = '#e3b04b';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, W - 32, H - 32);
  ctx.setLineDash([]);
  // the caption
  await loadCanvasFonts(['600 40px "Pixelify Sans"', '400 30px "Kalam"']);
  ctx.fillStyle = '#1b1f3b';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '600 40px "Pixelify Sans", monospace';
  // (Pixelify draws fi and fl as one odd glyph: a zero-width non-joiner keeps the letters apart)
  ctx.fillText(island.name.replace(/f(?=[il])/g, 'f\u200c'), pad, H - foot / 2 + 6);
  ctx.font = '400 30px Kalam, cursive';
  ctx.fillStyle = '#8c5b3a';
  ctx.textAlign = 'right';
  ctx.fillText('Chapitre 11', W - pad, H - foot / 2 + 6);
  return new Promise((r) => c.toBlob((b) => r(b), 'image/png'));
}

export type PostResult = 'shared' | 'saved' | 'cancelled' | 'failed';

export async function sendPostcard(island: Island): Promise<PostResult> {
  const blob = await postcardBlob(island);
  if (!blob) return 'failed';
  const name = `carte-${island.id}.png`;
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: island.name });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  try {
    downloadPng(blob, name);
    return 'saved';
  } catch {
    return 'failed';
  }
}

export function downloadPng(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
