import { useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import { PHOTO_PRESETS } from '../../constants/presets';
import { usePhotoStore } from '../../store/usePhotoStore';
import { Unit } from '../../types';
import { fromMm, mmToPixels, pixelsToMm, toMm } from '../../utils/unitConverter';
import { ResolutionAlert } from '../common/ResolutionAlert';

type SizeUnit = Unit | 'px';
type Dimension = 'widthMm' | 'heightMm';

export function SizePanel() {
  const { selectedPreset, setPreset, unit, setCustomSize, crop, dpi, sizeRatioLocked, setSizeRatioLocked } = usePhotoStore();
  const [sizeUnit, setSizeUnit] = useState<SizeUnit>(unit);
  const [error, setError] = useState('');
  // Keep full precision between edits and unit changes. Only round for display.
  const [size, setSize] = useState({ widthMm: selectedPreset.widthMm, heightMm: selectedPreset.heightMm });
  const [ratio, setRatio] = useState(selectedPreset.widthMm / selectedPreset.heightMm);
  const [editing, setEditing] = useState<{ field: Dimension; value: string } | null>(null);

  function displayValue(field: Dimension) {
    if (editing?.field === field) return editing.value;
    const mm = size[field];
    if (!Number.isFinite(mm)) return '';
    return sizeUnit === 'px' ? mmToPixels(mm, dpi) : +fromMm(mm, sizeUnit).toFixed(4);
  }

  function editSize(field: Dimension, value: string) {
    const amount = value === '' ? NaN : Number(value);
    const inMm = (n: number) => sizeUnit === 'px' ? pixelsToMm(n, dpi) : toMm(n, sizeUnit);
    const next = { ...size, [field]: inMm(amount) };
    if (sizeRatioLocked && amount > 0) {
      const other = field === 'widthMm' ? 'heightMm' : 'widthMm';
      const linked = field === 'widthMm' ? amount / ratio : amount * ratio;
      next[other] = inMm(sizeUnit === 'px' ? Math.round(linked) : linked);
    }
    setSize(next);
    setEditing({ field, value });
    setError('');
  }

  function toggleLock() {
    if (!sizeRatioLocked) {
      if (!(size.widthMm > 0 && size.heightMm > 0)) {
        setError('Enter a positive width and height before locking the ratio.');
        return;
      }
      setRatio(size.widthMm / size.heightMm);
    }
    setSizeRatioLocked(!sizeRatioLocked);
    setError('');
  }

  function applySize() {
    const pxW = mmToPixels(size.widthMm, dpi);
    const pxH = mmToPixels(size.heightMm, dpi);
    if (!Number.isInteger(pxW) || !Number.isInteger(pxH) || pxW < 1 || pxH < 1 ||
      pxW > 16384 || pxH > 16384 || pxW * pxH > 40_000_000) {
      setError('Enter a valid width and height. Pixel dimensions must be whole numbers.');
      return;
    }

    if (sizeUnit === 'px') setCustomSize(pixelsToMm(pxW, dpi), pixelsToMm(pxH, dpi), 'mm');
    else setCustomSize(fromMm(size.widthMm, sizeUnit), fromMm(size.heightMm, sizeUnit), sizeUnit);
    setError('');
  }

  return (
    <div className="space-y-4 text-sm">
      <label className="block font-semibold">
        Photo size preset
        <select className="preset-picker" value={selectedPreset.id} onChange={event => {
          const preset = PHOTO_PRESETS.find(option => option.id === event.target.value);
          if (!preset) return;
          setPreset(preset);
          setSize({ widthMm: preset.widthMm, heightMm: preset.heightMm });
          setRatio(preset.widthMm / preset.heightMm);
          setEditing(null);
          setError('');
        }}>
          {selectedPreset.id === 'custom' && <option value="custom">Custom size</option>}
          {PHOTO_PRESETS.map(preset => <option key={preset.id} value={preset.id}>{preset.name} · {preset.widthMm} × {preset.heightMm} mm</option>)}
        </select>
      </label>
      <form onSubmit={event => { event.preventDefault(); applySize(); }}>
        <div className="size-heading">
          <h2 className="font-semibold">Custom dimensions</h2>
          <button type="button" className="ratio-toggle" aria-label="Lock aspect ratio"
            aria-pressed={sizeRatioLocked} onClick={toggleLock}
            title={sizeRatioLocked ? 'Unlock to edit width and height separately' : 'Lock the current width-to-height ratio'}>
            {sizeRatioLocked ? <Lock size={15} /> : <Unlock size={15} />}
            {sizeRatioLocked ? 'Ratio locked' : 'Unlocked'}
          </button>
        </div>
        <div className="size-fields">
          {(['widthMm', 'heightMm'] as const).map(field => (
            <label key={field}>{field === 'widthMm' ? 'Width' : 'Height'}
              <input type="number" required min={sizeUnit === 'px' ? 1 : 0} step={sizeUnit === 'px' ? 1 : 'any'}
                inputMode={sizeUnit === 'px' ? 'numeric' : 'decimal'} value={displayValue(field)}
                onChange={event => editSize(field, event.target.value)} />
            </label>
          ))}
          <label>Unit<select value={sizeUnit} onChange={event => {
            const nextUnit = event.target.value as SizeUnit;
            setSizeUnit(nextUnit);
            setEditing(null);
            setError('');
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
