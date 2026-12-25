import { useState } from 'react';
import { PHOTO_PRESETS } from '../../constants/presets';
import { usePhotoStore } from '../../store/usePhotoStore';
import { Unit } from '../../types';
import { fromMm, mmToPixels, pixelsToMm, toMm } from '../../utils/unitConverter';
import { ResolutionAlert } from '../common/ResolutionAlert';

type SizeUnit = Unit | 'px';

export function SizePanel() {
  const { selectedPreset, setPreset, unit, setCustomSize, crop, dpi } = usePhotoStore();
  const [sizeUnit, setSizeUnit] = useState<SizeUnit>(unit);
  const [error, setError] = useState('');
  const [width, setWidth] = useState(valuesFor(unit)[0]);
  const [height, setHeight] = useState(valuesFor(unit)[1]);

  function valuesFor(nextUnit: SizeUnit, preset = selectedPreset) {
    return [preset.widthMm, preset.heightMm].map(size =>
      String(nextUnit === 'px' ? mmToPixels(size, dpi) : +fromMm(size, nextUnit).toFixed(4)));
  }

  function updateFields(nextUnit: SizeUnit, preset = selectedPreset) {
    const [nextWidth, nextHeight] = valuesFor(nextUnit, preset);
    setWidth(nextWidth);
    setHeight(nextHeight);
    setError('');
  }

  function applySize() {
    const w = Number(width);
    const h = Number(height);
    const pxW = sizeUnit === 'px' ? w : mmToPixels(toMm(w, sizeUnit), dpi);
    const pxH = sizeUnit === 'px' ? h : mmToPixels(toMm(h, sizeUnit), dpi);
    if (!Number.isInteger(pxW) || !Number.isInteger(pxH) || pxW < 1 || pxH < 1 ||
      pxW > 16384 || pxH > 16384 || pxW * pxH > 40_000_000) {
      setError('Enter a valid width and height. Pixel dimensions must be whole numbers.');
      return;
    }

    if (sizeUnit === 'px') setCustomSize(pixelsToMm(w, dpi), pixelsToMm(h, dpi), 'mm');
    else setCustomSize(w, h, sizeUnit);
    setError('');
  }

  return (
    <div className="space-y-4 text-sm">
      <label className="block font-semibold">
        Photo size preset
        <select className="preset-picker" value={selectedPreset.id} onChange={event => {
          const preset = PHOTO_PRESETS.find(option => option.id === event.target.value);
          if (preset) { setPreset(preset); updateFields(sizeUnit, preset); }
        }}>
          {selectedPreset.id === 'custom' && <option value="custom">Custom size</option>}
          {PHOTO_PRESETS.map(preset => <option key={preset.id} value={preset.id}>{preset.name} · {preset.widthMm} × {preset.heightMm} mm</option>)}
        </select>
      </label>
      <form onSubmit={event => { event.preventDefault(); applySize(); }}>
        <h2 className="mb-2 font-semibold">Custom dimensions</h2>
        <div className="size-fields">
          <label>Width<input type="number" required min="0" step="any" inputMode="decimal" value={width} onChange={event => setWidth(event.target.value)} /></label>
          <label>Height<input type="number" required min="0" step="any" inputMode="decimal" value={height} onChange={event => setHeight(event.target.value)} /></label>
          <label>Unit<select value={sizeUnit} onChange={event => {
            const nextUnit = event.target.value as SizeUnit;
            setSizeUnit(nextUnit);
            updateFields(nextUnit);
          }}>
            <option value="mm">mm</option><option value="cm">cm</option><option value="in">inches</option><option value="px">pixels</option>
          </select></label>
        </div>
        <button className="button secondary size-apply" type="submit">Apply size</button>
        {sizeUnit === 'px' && <p className="field-note mt-2">Pixel sizes use {dpi} DPI. Changing DPI during export changes the pixel count.</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>
      <ResolutionAlert cropWidthPx={crop.width} cropHeightPx={crop.height} preset={selectedPreset} targetDpi={dpi} />
    </div>
  );
}
