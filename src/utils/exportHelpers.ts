import { DPI, ExportFormat, PhotoPreset, BorderSettings, LightingAdjustments } from '../types';
import { mmToPixels } from './unitConverter';
import { applyLightingAdjustments } from './imageFilters';
import { PhotoCellPosition } from './gridCalculator';

/**
 * Render single edited photo to high-resolution Canvas at precise target DPI.
 */
export const renderSinglePhotoCanvas = async (
  image: HTMLImageElement,
  crop: { x: number; y: number; width: number; height: number },
  rotation: number,
  flipH: boolean,
  flipV: boolean,
  preset: PhotoPreset,
  dpi: DPI,
  adjustments: LightingAdjustments,
  border: BorderSettings,
  backgroundColor: string // 'transparent' or hex
): Promise<HTMLCanvasElement> => {
  const canvas = document.createElement('canvas');
  const targetWidthPx = mmToPixels(preset.widthMm, dpi);
  const targetHeightPx = mmToPixels(preset.heightMm, dpi);

  assertCanvasSize(targetWidthPx, targetHeightPx);
  canvas.width = targetWidthPx;
  canvas.height = targetHeightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Fill background
  if (backgroundColor !== 'transparent') {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, targetWidthPx, targetHeightPx);
  }

  // Calculate borders and paddings in pixels
  const borderWidthPx = border.enabled ? mmToPixels(border.widthMm, dpi) : 0;
  const paddingPx = border.enabled ? mmToPixels(border.paddingMm, dpi) : 0;
  const radiusPx = border.enabled ? mmToPixels(border.radiusMm, dpi) : 0;

  const photoAreaX = borderWidthPx + paddingPx;
  const photoAreaY = borderWidthPx + paddingPx;
  const photoAreaW = Math.max(1, targetWidthPx - 2 * (borderWidthPx + paddingPx));
  const photoAreaH = Math.max(1, targetHeightPx - 2 * (borderWidthPx + paddingPx));

  // Save context for clipping and transformation
  ctx.save();

  // Rounded corner clipping for photo area
  if (radiusPx > 0) {
    drawRoundedRectPath(ctx, photoAreaX, photoAreaY, photoAreaW, photoAreaH, radiusPx);
    ctx.clip();
  }

  // Temporary canvas to process crop, flip, rotate and lighting
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = photoAreaW;
  tempCanvas.height = photoAreaH;
  const tCtx = tempCanvas.getContext('2d');

  if (tCtx) {
    tCtx.save();
    const imageCenterX = image.naturalWidth / 2;
    const imageCenterY = image.naturalHeight / 2;
    tCtx.scale(photoAreaW / crop.width, photoAreaH / crop.height);
    tCtx.translate(imageCenterX - crop.x, imageCenterY - crop.y);
    tCtx.rotate((rotation * Math.PI) / 180);
    tCtx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    tCtx.drawImage(image, -imageCenterX, -imageCenterY);
    tCtx.restore();

    // Bake lighting adjustments directly into pixels
    applyLightingAdjustments(tCtx, photoAreaW, photoAreaH, adjustments);

    // Draw baked photo onto main canvas
    ctx.drawImage(tempCanvas, photoAreaX, photoAreaY);
  }

  ctx.restore();

  // Draw border stroke if enabled
  if (border.enabled && borderWidthPx > 0) {
    ctx.save();
    ctx.strokeStyle = border.color;
    ctx.lineWidth = borderWidthPx;

    if (border.style === 'dashed') {
      ctx.setLineDash([borderWidthPx * 3, borderWidthPx * 2]);
    } else if (border.style === 'dotted') {
      ctx.setLineDash([borderWidthPx, borderWidthPx * 1.5]);
    }

    const halfB = borderWidthPx / 2;
    drawRoundedRectPath(
      ctx,
      halfB,
      halfB,
      targetWidthPx - borderWidthPx,
      targetHeightPx - borderWidthPx,
      radiusPx
    );
    ctx.stroke();
    ctx.restore();
  }

  return canvas;
};

const drawRoundedRectPath = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
};

/**
 * Render complete printable layout sheet to high-resolution Canvas.
 */
export const renderLayoutSheetCanvas = async (
  singlePhotoCanvas: HTMLCanvasElement,
  pageWidthMm: number,
  pageHeightMm: number,
  dpi: DPI,
  cells: PhotoCellPosition[],
  showCuttingGuides: boolean
): Promise<HTMLCanvasElement> => {
  const canvas = document.createElement('canvas');
  const sheetWidthPx = mmToPixels(pageWidthMm, dpi);
  const sheetHeightPx = mmToPixels(pageHeightMm, dpi);

  assertCanvasSize(sheetWidthPx, sheetHeightPx);
  canvas.width = sheetWidthPx;
  canvas.height = sheetHeightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Print paper background is always white
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheetWidthPx, sheetHeightPx);

  // Render each photo cell at exact coordinates
  for (const cell of cells) {
    const xPx = mmToPixels(cell.xMm, dpi);
    const yPx = mmToPixels(cell.yMm, dpi);
    const wPx = mmToPixels(cell.widthMm, dpi);
    const hPx = mmToPixels(cell.heightMm, dpi);

    ctx.drawImage(singlePhotoCanvas, xPx, yPx, wPx, hPx);

    // Cutting guides (trim marks) around each photo
    if (showCuttingGuides) {
      drawCropMarks(ctx, xPx, yPx, wPx, hPx, mmToPixels(0.7, dpi));
    }
  }

  return canvas;
};

const drawCropMarks = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  markLength: number
) => {
  ctx.save();
  ctx.strokeStyle = '#9ca3af'; // light gray guides
  ctx.lineWidth = 1;
  ctx.setLineDash([]);

  // Top-left
  ctx.beginPath();
  ctx.moveTo(x - markLength, y);
  ctx.lineTo(x, y);
  ctx.moveTo(x, y - markLength);
  ctx.lineTo(x, y);
  ctx.stroke();

  // Top-right
  ctx.beginPath();
  ctx.moveTo(x + w + markLength, y);
  ctx.lineTo(x + w, y);
  ctx.moveTo(x + w, y - markLength);
  ctx.lineTo(x + w, y);
  ctx.stroke();

  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(x - markLength, y + h);
  ctx.lineTo(x, y + h);
  ctx.moveTo(x, y + h + markLength);
  ctx.lineTo(x, y + h);
  ctx.stroke();

  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(x + w + markLength, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.moveTo(x + w, y + h + markLength);
  ctx.lineTo(x + w, y + h);
  ctx.stroke();

  ctx.restore();
};


function assertCanvasSize(width: number, height: number) {
  if (width < 1 || height < 1 || width > 16384 || height > 16384 || width * height > 40_000_000) {
    throw new Error('This output is too large or too small to render. Adjust its dimensions or DPI.');
  }
}

function canvasBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob) reject(new Error('This device could not encode the image. Try a lower DPI.'));
      else if (blob.type !== mimeType) reject(new Error('This browser cannot export this format. Choose JPG, PNG or PDF.'));
      else resolve(blob);
    }, mimeType, quality);
  });
}

export async function encodeExport(
  canvas: HTMLCanvasElement, format: ExportFormat, widthMm: number, heightMm: number,
  quality: number, maxBytes?: number
): Promise<Blob> {
  const mimeType = format === 'pdf' ? 'image/jpeg' : 'image/' + format;
  const PDF = format === 'pdf' ? (await import('jspdf')).jsPDF : null;

  async function encode(atQuality: number) {
    const image = await canvasBlob(canvas, mimeType, atQuality);
    if (!PDF) return image;

    const pdf = new PDF({
      orientation: widthMm > heightMm ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [widthMm, heightMm],
      compress: true,
    });
    pdf.addImage(new Uint8Array(await image.arrayBuffer()), 'JPEG', 0, 0, widthMm, heightMm);
    return pdf.output('blob');
  }

  const preferred = await encode(quality);
  if (maxBytes === undefined || preferred.size <= maxBytes) return preferred;

  if (format === 'png') {
    throw new Error('This PNG exceeds your file size limit. Lower the DPI, choose JPG or WebP, or increase the limit.');
  }

  let lowest = 0;
  let highest = quality;
  let best = await encode(lowest);
  if (best.size > maxBytes) {
    throw new Error('This file cannot fit your limit at this resolution. Lower the DPI or increase the limit.');
  }

  for (let attempt = 0; attempt < 7; attempt += 1) {
    const candidate = (lowest + highest) / 2;
    const blob = await encode(candidate);
    if (blob.size <= maxBytes) {
      best = blob;
      lowest = candidate;
    } else {
      highest = candidate;
    }
  }
  return best;
}

export async function downloadFile(blob: Blob, filename: string) {
  if (window.ShopAndroid) return (await import('../shop/engine')).androidSave(blob,filename);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

let clearPrint: (() => void) | undefined;

export async function printCanvas(canvas: HTMLCanvasElement, widthMm: number, heightMm: number) {
  if (window.ShopAndroid) {
    const pdf = await encodeExport(canvas,'pdf',widthMm,heightMm,.98);
    return (await import('../shop/engine')).androidSave(pdf,'photo.pdf',true);
  }
  const image = new Image();
  const url = URL.createObjectURL(await canvasBlob(canvas, 'image/jpeg', 0.98));
  image.src = url;
  image.alt = 'Print output';
  try {
    await image.decode();
  } finally {
    URL.revokeObjectURL(url);
  }

  clearPrint?.();
  const printPage = document.createElement('div');
  printPage.id = 'photo-print-page';
  printPage.hidden = true;
  printPage.append(image);
  const style = document.createElement('style');
  style.textContent = [
    '@page{size:' + widthMm + 'mm ' + heightMm + 'mm;margin:0}',
    '@media print{',
    'html,body{margin:0!important;padding:0!important;background:white!important}',
    'body > :not(#photo-print-page){display:none!important}',
    '#photo-print-page{display:block!important}',
    '#photo-print-page img{display:block;width:' + widthMm + 'mm;height:' + heightMm + 'mm}',
    '}',
  ].join('');
  clearPrint = () => {
    URL.revokeObjectURL(url);
    printPage.remove();
    style.remove();
    window.removeEventListener('afterprint', clearPrintPage);
    clearPrint = undefined;
  };
  const clearPrintPage = clearPrint;
  window.addEventListener('afterprint', clearPrintPage);
  document.head.append(style);
  document.body.append(printPage);
  try {
    window.print();
  } catch (error) {
    clearPrintPage();
    throw error;
  }
}
