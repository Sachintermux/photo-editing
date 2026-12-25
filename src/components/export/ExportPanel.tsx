import { useState } from 'react';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import { paperFor } from '../../constants/pageSizes';
import { usePhotoStore } from '../../store/usePhotoStore';
import { DPI, ExportFormat } from '../../types';
import { calculateGrid } from '../../utils/gridCalculator';
import { downloadFile, encodeExport, printCanvas, renderLayoutSheetCanvas, renderSinglePhotoCanvas } from '../../utils/exportHelpers';
import { mmToPixels } from '../../utils/unitConverter';

const formats = { jpeg: 'JPG', png: 'PNG', webp: 'WebP', pdf: 'PDF' };
const extensions = { ...formats, jpeg: 'jpg' };

export default function ExportPanel({ sheet = false }: { sheet?: boolean }) {
  const { originalImage, selectedPreset, crop, rotation, flipH, flipV, adjustments, border, backgroundColor, dpi, layout, setStep } = usePhotoStore();
  const [format, setFormat] = useState<ExportFormat>(sheet ? 'pdf' : 'jpeg');
  const [resolution, setResolution] = useState<DPI>(sheet ? layout.dpi : dpi);
  const [quality, setQuality] = useState(0.95);
  const [fileName, setFileName] = useState(sheet ? 'photo-print-sheet' : 'edited-photo');
  const [fileLimit, setFileLimit] = useState('');
  const [fileUnit, setFileUnit] = useState('KB');
  const [busy, setBusy] = useState<'print' | 'download' | null>(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const paper = paperFor(layout);
  const landscape = layout.orientation === 'landscape';
  const widthMm = sheet ? (landscape ? paper.heightMm : paper.widthMm) : selectedPreset.widthMm;
  const heightMm = sheet ? (landscape ? paper.widthMm : paper.heightMm) : selectedPreset.heightMm;
  const grid = sheet ? calculateGrid({
    ...layout,
    pageWidthMm: widthMm,
    pageHeightMm: heightMm,
    photoWidthMm: selectedPreset.widthMm,
    photoHeightMm: selectedPreset.heightMm,
    desiredCount: layout.duplicateCount,
  }) : null;

  async function output(action: 'print' | 'download') {
    if (!originalImage || busy) return;
    setError('');
    setStatus('');
    const limit = fileLimit.trim() && action === 'download'
      ? Math.floor(Number(fileLimit) * (fileUnit === 'MB' ? 1_000_000 : 1_000))
      : undefined;
    if (limit !== undefined && (!Number.isSafeInteger(limit) || limit <= 0)) {
      setError('Enter a positive maximum file size.');
      return;
    }
    setBusy(action);

    try {
      // Allow the browser to paint the busy state before rendering a high-DPI canvas.
      await new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
      const flatten = Boolean(sheet || action === 'print' || format === 'jpeg' || format === 'pdf');
      const photo = await renderSinglePhotoCanvas(originalImage, crop, rotation, flipH, flipV, selectedPreset, resolution,
        adjustments, border, flatten && backgroundColor === 'transparent' ? '#ffffff' : backgroundColor);
      if (grid && layout.duplicateCount > grid.maxCapacity) {
        if (action === 'download' && (format !== 'pdf' || limit !== undefined)) {
          throw Error('Choose PDF without a file limit for multiple sheets.');
        }
        const {deliver} = await import('../../shop/engine');
        const {paginate} = await import('../../shop/core');
        const batches = paginate(layout.duplicateCount, grid.maxCapacity);
        setStatus(await deliver(batches.length, widthMm, heightMm, i =>
          renderLayoutSheetCanvas(photo, widthMm, heightMm, resolution, grid.cells.slice(0,batches[i]), layout.showCuttingGuides),
          fileName.trim() || 'photo-print-sheet', action === 'print', quality));
        return;
      }
      const canvas = grid
        ? await renderLayoutSheetCanvas(photo, widthMm, heightMm, resolution, grid.cells, layout.showCuttingGuides)
        : photo;

      if (action === 'print') {
        await printCanvas(canvas, widthMm, heightMm);
        return;
      }

      const blob = await encodeExport(canvas, format, widthMm, heightMm, quality, limit);
      await downloadFile(blob, (fileName.trim() || (sheet ? 'photo-print-sheet' : 'edited-photo')) + '.' + extensions[format].toLowerCase());
      const bytes = blob.size;
      setStatus(`${formats[format]} ready · ${bytes < 1_000_000 ? (bytes / 1_000).toFixed(1) + ' KB' : (bytes / 1_000_000).toFixed(2) + ' MB'}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'This output could not be created. Try again.');
    } finally {
      setBusy(null);
    }
  }

  const isEmpty = grid?.cells.length === 0;

  return (
    <section className="export-panel">
      <button className="back-button" onClick={() => setStep(sheet ? 'layout' : 'edit')}><ArrowLeft size={17} /> Back to {sheet ? 'print sheet' : 'editor'}</button>
      <h1>{sheet ? 'Export print sheet' : 'Export photo'}</h1>
      <div className="export-summary">
        <div><span>{sheet ? paper.name : 'Print size'}</span><strong>{+widthMm.toFixed(2)} × {+heightMm.toFixed(2)} mm</strong></div>
        <div><span>Output resolution</span><strong>{mmToPixels(widthMm, resolution)} × {mmToPixels(heightMm, resolution)} px</strong></div>
        {grid && <div><span>Photos per sheet</span><strong>{grid.cells.length}</strong></div>}
      </div>
      {grid?.warning && <p className="form-error" role="status">{grid.warning}</p>}
      <fieldset className="export-fields" disabled={Boolean(busy)}>
        <div className="export-inputs">
          <label>File format
            <select value={format} onChange={event => setFormat(event.target.value as ExportFormat)}>
              {Object.entries(formats).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>
          <label>Resolution
            <select value={resolution} onChange={event => setResolution(Number(event.target.value) as DPI)}>
              {[72, 150, 300, 600].map(value => <option key={value} value={value}>{value} DPI</option>)}
            </select>
          </label>
          <label>File name<input value={fileName} onChange={event => setFileName(event.target.value)} /></label>
          <div>
            <label htmlFor="file-limit">Maximum file size <span className="optional">(optional)</span></label>
            <div className="file-size-input">
              <input id="file-limit" type="number" inputMode="decimal" min="0" step="any" placeholder="e.g. 200"
                value={fileLimit} onChange={event => setFileLimit(event.target.value)} />
              <select aria-label="File size unit" value={fileUnit} onChange={event => setFileUnit(event.target.value)}>
                <option>KB</option><option>MB</option>
              </select>
            </div>
          </div>
        </div>
        {format !== 'png' && (
          <label>Image quality <span className="optional">{Math.round(quality * 100)}%</span>
            <input type="range" min="0.1" max="1" step="0.01" value={quality} onChange={event => setQuality(Number(event.target.value))} />
          </label>
        )}
        {fileLimit && <p className="field-note">{format === 'png' ? 'PNG keeps its original quality. Choose a lower resolution or use JPG or WebP if the file exceeds your limit.' : 'If needed, the editor lowers image quality to fit your limit while keeping the selected dimensions.'}</p>}
      </fieldset>
      {error && <p className="form-error" role="alert">{error}</p>}
      {status && <p className="field-note" role="status">{status}</p>}
      <div className="export-actions">
        <button className="button secondary" onClick={() => void output('print')} disabled={Boolean(busy) || isEmpty}><Printer size={18} /> {busy === 'print' ? 'Preparing print…' : 'Print now'}</button>
        <button className="button primary" onClick={() => void output('download')} disabled={Boolean(busy) || isEmpty}><Download size={18} /> {busy === 'download' ? 'Creating file…' : `Download ${formats[format]}`}</button>
      </div>
      <p className="field-note">For the selected print dimensions, choose Actual size or 100% in your print dialog.</p>
    </section>
  );
}
