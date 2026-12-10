<<<<<<< HEAD
=======
import jsPDF from 'jspdf';
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
import { DPI, ExportFormat, PhotoPreset, BorderSettings, LightingAdjustments } from '../types';
import { mmToPixels } from './unitConverter';
import { applyLightingAdjustments } from './imageFilters';
import { PhotoCellPosition } from './gridCalculator';

/**
<<<<<<< HEAD
=======
 * Calculates the exact bounding box width and height for any rotation angle.
 */
export const getTransformedDimensions = (width: number, height: number, rotation: number) => {
  const rad = (rotation * Math.PI) / 180;
  const boxW = Math.abs(width * Math.cos(rad)) + Math.abs(height * Math.sin(rad));
  const boxH = Math.abs(width * Math.sin(rad)) + Math.abs(height * Math.cos(rad));
  return { width: Math.round(boxW), height: Math.round(boxH) };
};

/**
 * Renders the source image with rotation and flips baked in.
 */
export const createTransformedSourceCanvas = (
  image: HTMLImageElement,
  rotation: number,
  flipH: boolean,
  flipV: boolean
): HTMLCanvasElement => {
  const { width: boxW, height: boxH } = getTransformedDimensions(
    image.naturalWidth,
    image.naturalHeight,
    rotation
  );

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, boxW);
  canvas.height = Math.max(1, boxH);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(
    image,
    -image.naturalWidth / 2,
    -image.naturalHeight / 2,
    image.naturalWidth,
    image.naturalHeight
  );
  ctx.restore();

  return canvas;
};

/**
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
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
<<<<<<< HEAD
  backgroundColor: string // 'transparent' or hex
=======
  backgroundColor: string
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
): Promise<HTMLCanvasElement> => {
  const canvas = document.createElement('canvas');
  const targetWidthPx = mmToPixels(preset.widthMm, dpi);
  const targetHeightPx = mmToPixels(preset.heightMm, dpi);

<<<<<<< HEAD
  assertCanvasSize(targetWidthPx, targetHeightPx);
=======
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  canvas.width = targetWidthPx;
  canvas.height = targetHeightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

<<<<<<< HEAD
  // Fill background
=======
  // 1. Fill background
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  if (backgroundColor !== 'transparent') {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, targetWidthPx, targetHeightPx);
  }

<<<<<<< HEAD
  // Calculate borders and paddings in pixels
=======
  // 2. Calculate borders and paddings in pixels
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  const borderWidthPx = border.enabled ? mmToPixels(border.widthMm, dpi) : 0;
  const paddingPx = border.enabled ? mmToPixels(border.paddingMm, dpi) : 0;
  const radiusPx = border.enabled ? mmToPixels(border.radiusMm, dpi) : 0;

  const photoAreaX = borderWidthPx + paddingPx;
  const photoAreaY = borderWidthPx + paddingPx;
  const photoAreaW = Math.max(1, targetWidthPx - 2 * (borderWidthPx + paddingPx));
  const photoAreaH = Math.max(1, targetHeightPx - 2 * (borderWidthPx + paddingPx));

<<<<<<< HEAD
  // Save context for clipping and transformation
  ctx.save();

  // Rounded corner clipping for photo area
=======
  ctx.save();
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  if (radiusPx > 0) {
    drawRoundedRectPath(ctx, photoAreaX, photoAreaY, photoAreaW, photoAreaH, radiusPx);
    ctx.clip();
  }

<<<<<<< HEAD
  // Temporary canvas to process crop, flip, rotate and lighting
=======
  // 3. Bake rotation and flips into an intermediate source canvas
  const transformedSource = createTransformedSourceCanvas(image, rotation, flipH, flipV);

  // 4. Crop from the transformed source into the target photo area
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = photoAreaW;
  tempCanvas.height = photoAreaH;
  const tCtx = tempCanvas.getContext('2d');

  if (tCtx) {
<<<<<<< HEAD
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
=======
    const sx = Math.max(0, Math.min(crop.x, transformedSource.width - 1));
    const sy = Math.max(0, Math.min(crop.y, transformedSource.height - 1));
    const sw = Math.min(crop.width, transformedSource.width - sx);
    const sh = Math.min(crop.height, transformedSource.height - sy);

    tCtx.drawImage(transformedSource, sx, sy, sw, sh, 0, 0, photoAreaW, photoAreaH);

    // 5. Bake lighting filters
    applyLightingAdjustments(tCtx, photoAreaW, photoAreaH, adjustments);

    // 6. Composite onto main canvas
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
    ctx.drawImage(tempCanvas, photoAreaX, photoAreaY);
  }

  ctx.restore();

<<<<<<< HEAD
  // Draw border stroke if enabled
=======
  // 7. Draw border stroke if enabled
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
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

<<<<<<< HEAD
  assertCanvasSize(sheetWidthPx, sheetHeightPx);
=======
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  canvas.width = sheetWidthPx;
  canvas.height = sheetHeightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

<<<<<<< HEAD
  // Print paper background is always white
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheetWidthPx, sheetHeightPx);

  // Render each photo cell at exact coordinates
=======
  // Sheet paper is white
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheetWidthPx, sheetHeightPx);

>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  for (const cell of cells) {
    const xPx = mmToPixels(cell.xMm, dpi);
    const yPx = mmToPixels(cell.yMm, dpi);
    const wPx = mmToPixels(cell.widthMm, dpi);
    const hPx = mmToPixels(cell.heightMm, dpi);

    ctx.drawImage(singlePhotoCanvas, xPx, yPx, wPx, hPx);

<<<<<<< HEAD
    // Cutting guides (trim marks) around each photo
=======
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
    if (showCuttingGuides) {
      drawCropMarks(ctx, xPx, yPx, wPx, hPx, mmToPixels(2.5, dpi));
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
<<<<<<< HEAD
  ctx.strokeStyle = '#9ca3af'; // light gray guides
=======
  ctx.strokeStyle = '#9ca3af';
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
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

<<<<<<< HEAD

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

export function downloadFile(blob: Blob, filename: string) {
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
=======
export const downloadCanvasFile = (
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  filename: string,
  quality = 0.95
) => {
  if (format === 'pdf') return;

  const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  canvas.toBlob(
    (blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.${format === 'jpeg' ? 'jpg' : 'png'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    mimeType,
    quality
  );
};

export const exportToPdf = (
  canvas: HTMLCanvasElement,
  widthMm: number,
  heightMm: number,
  filename: string,
  orientation: 'portrait' | 'landscape' = 'portrait'
) => {
  const doc = new jsPDF({
    orientation: orientation === 'portrait' ? 'p' : 'l',
    unit: 'mm',
    format: [widthMm, heightMm]
  });

  const imgData = canvas.toDataURL('image/jpeg', 0.98);
  doc.addImage(imgData, 'JPEG', 0, 0, widthMm, heightMm, undefined, 'FAST');
  doc.save(`${filename}.pdf`);
};
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
