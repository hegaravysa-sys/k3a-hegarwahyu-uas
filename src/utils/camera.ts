import { formatDateDDMMMYYYY, formatTimeHHmmss } from './dateFormat';

/**
 * Captures a mirrored selfie frame from an HTMLVideoElement, stamps a crisp
 * verification bar (employee name + DD-MMM-YYYY + time), and compresses to
 * JPEG (< 110 KB) so it fits safely within Firestore limits.
 */
export function captureWatermarkedSelfie(
  video: HTMLVideoElement,
  employeeName: string,
  actionLabel: 'CLOCK-IN' | 'CLOCK-OUT'
): string {
  const size = 360;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context tidak tersedia di perangkat ini.');
  }

  const vw = video.videoWidth || size;
  const vh = video.videoHeight || size;
  const minSide = Math.min(vw, vh);
  const sx = (vw - minSide) / 2;
  const sy = (vh - minSide) / 2;

  // Draw mirrored selfie
  ctx.save();
  ctx.translate(size, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, minSide, minSide, 0, 0, size, size);
  ctx.restore();

  // Bottom verification scrim
  const barHeight = 56;
  const grad = ctx.createLinearGradient(0, size - barHeight - 20, 0, size);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0)');
  grad.addColorStop(0.35, 'rgba(15, 23, 42, 0.72)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, size - barHeight - 20, size, barHeight + 20);

  const now = new Date();
  const stamp = `${formatDateDDMMMYYYY(now)} · ${formatTimeHHmmss(now)}`;

  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`KARYAPAY ${actionLabel}`, 14, size - 32);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 12px sans-serif';
  const safeName = employeeName.slice(0, 26);
  ctx.fillText(`${safeName}  |  ${stamp}`, 14, size - 14);

  // Compress with quality fallback to ensure <= 130KB string length
  let quality = 0.68;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > 130000 && quality > 0.3) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  return dataUrl;
}
