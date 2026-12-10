import { create } from 'zustand';
import {
  AppStep,
  BorderSettings,
  CropRect,
  DPI,
  LayoutSettings,
  LightingAdjustments,
  PhotoPreset,
  Unit
} from '../types';
import { DEFAULT_PRESET } from '../constants/presets';
import { DEFAULT_PAGE_SIZE } from '../constants/pageSizes';
import { DEFAULT_LIGHTING } from '../utils/imageFilters';
<<<<<<< HEAD
=======
import { getTransformedDimensions } from '../utils/exportHelpers';
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c

export interface EditorSnapshot {
  crop: CropRect;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  adjustments: LightingAdjustments;
  backgroundColor: string;
  border: BorderSettings;
}

interface PhotoStoreState {
<<<<<<< HEAD
  // Navigation
  currentStep: AppStep;
  setStep: (step: AppStep) => void;

  // Image Source
=======
  currentStep: AppStep;
  setStep: (step: AppStep) => void;

>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  originalImage: HTMLImageElement | null;
  imageSrc: string | null;
  isAiRemovingBg: boolean;
  bgRemovalProgress: number;
  bgRemovalStatus: string;
<<<<<<< HEAD
  setImage: (img: HTMLImageElement, src: string) => void;
  resetProject: () => void;

  // Preset & Sizing
=======
  bgRemovalEta: number | null;
  setImage: (img: HTMLImageElement, src: string) => void;
  resetProject: () => void;

>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  selectedPreset: PhotoPreset;
  customWidth: number;
  customHeight: number;
  unit: Unit;
  dpi: DPI;
  setPreset: (p: PhotoPreset) => void;
  setCustomSize: (w: number, h: number, unit: Unit) => void;
  setDpi: (dpi: DPI) => void;

<<<<<<< HEAD
  // Transformations
=======
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  crop: CropRect;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  setCrop: (crop: CropRect) => void;
<<<<<<< HEAD
  rotate90: (direction: 'cw' | 'ccw') => void;
=======
  rotate90: (direction?: 'cw' | 'ccw') => void;
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  setRotation: (deg: number) => void;
  toggleFlipH: () => void;
  toggleFlipV: () => void;
  resetTransform: () => void;

<<<<<<< HEAD
  // Lighting Adjustments
=======
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  adjustments: LightingAdjustments;
  setAdjustment: (key: keyof LightingAdjustments, value: number) => void;
  setAllAdjustments: (adj: LightingAdjustments) => void;
  resetAdjustments: () => void;

<<<<<<< HEAD
  // Background & Borders
=======
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  backgroundColor: string;
  border: BorderSettings;
  setBackgroundColor: (color: string) => void;
  setBorder: (border: Partial<BorderSettings>) => void;
<<<<<<< HEAD
  setIsAiRemovingBg: (val: boolean, status?: string, progress?: number) => void;

  // Layout Sheet Settings
  layout: LayoutSettings;
  setLayout: (settings: Partial<LayoutSettings>) => void;

  // Undo / Redo History
=======
  setIsAiRemovingBg: (val: boolean, status?: string, progress?: number, eta?: number | null) => void;

  layout: LayoutSettings;
  setLayout: (settings: Partial<LayoutSettings>) => void;

>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  history: EditorSnapshot[];
  future: EditorSnapshot[];
  undo: () => void;
  redo: () => void;
  pushHistorySnapshot: () => void;
}

<<<<<<< HEAD
=======
const fitCropToBounds = (
  currentCrop: CropRect,
  boundsW: number,
  boundsH: number,
  aspect: number
): CropRect => {
  let w = currentCrop.width;
  let h = w / aspect;

  if (w > boundsW) {
    w = boundsW;
    h = w / aspect;
  }
  if (h > boundsH) {
    h = boundsH;
    w = h * aspect;
  }

  if (w <= 0 || h <= 0 || isNaN(w) || isNaN(h)) {
    w = boundsW * 0.8;
    h = w / aspect;
    if (h > boundsH) {
      h = boundsH * 0.8;
      w = h * aspect;
    }
  }

  const x = Math.max(0, Math.min(currentCrop.x, boundsW - w));
  const y = Math.max(0, Math.min(currentCrop.y, boundsH - h));

  return { x, y, width: w, height: h };
};

>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
export const usePhotoStore = create<PhotoStoreState>((set, get) => ({
  currentStep: 'upload',
  setStep: (step) => set({ currentStep: step }),

  originalImage: null,
  imageSrc: null,
  isAiRemovingBg: false,
  bgRemovalProgress: 0,
  bgRemovalStatus: '',
<<<<<<< HEAD
  setImage: (img, src) => {
    // Default crop rectangle: centered rectangle with target aspect ratio
    const imgW = img.naturalWidth;
    const imgH = img.naturalHeight;
    const { selectedPreset } = get();
    const targetAspect = selectedPreset.widthMm / selectedPreset.heightMm;

    let cW = imgW;
    let cH = imgW / targetAspect;
    if (cH > imgH) {
      cH = imgH;
      cW = imgH * targetAspect;
    }

    const cX = (imgW - cW) / 2;
    const cY = (imgH - cH) / 2;
=======
  bgRemovalEta: null,

  setImage: (img, src) => {
    const targetAspect = DEFAULT_PRESET.widthMm / DEFAULT_PRESET.heightMm;
    let cW = img.naturalWidth * 0.85;
    let cH = cW / targetAspect;
    if (cH > img.naturalHeight) {
      cH = img.naturalHeight * 0.85;
      cW = cH * targetAspect;
    }

    const cX = (img.naturalWidth - cW) / 2;
    const cY = (img.naturalHeight - cH) / 2;
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c

    set({
      originalImage: img,
      imageSrc: src,
      currentStep: 'edit',
      crop: { x: cX, y: cY, width: cW, height: cH },
      rotation: 0,
      flipH: false,
      flipV: false,
      history: [],
      future: []
    });
  },

  resetProject: () =>
    set({
      currentStep: 'upload',
      originalImage: null,
      imageSrc: null,
      rotation: 0,
      flipH: false,
      flipV: false,
      adjustments: { ...DEFAULT_LIGHTING },
      backgroundColor: 'transparent',
      history: [],
      future: []
    }),

  selectedPreset: DEFAULT_PRESET,
  customWidth: 35,
  customHeight: 45,
  unit: 'mm',
  dpi: 300,
<<<<<<< HEAD
  setPreset: (preset) => {
    const { originalImage, crop } = get();
=======

  setPreset: (preset) => {
    const { originalImage, crop, rotation } = get();
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
    if (!originalImage) {
      set({ selectedPreset: preset });
      return;
    }

<<<<<<< HEAD
    // Adapt crop box to new aspect ratio without exceeding image bounds
    const targetAspect = preset.widthMm / preset.heightMm;
    let newW = crop.width;
    let newH = crop.width / targetAspect;

    if (newH > originalImage.naturalHeight) {
      newH = originalImage.naturalHeight;
      newW = newH * targetAspect;
    }
    if (newW > originalImage.naturalWidth) {
      newW = originalImage.naturalWidth;
      newH = newW / targetAspect;
    }

    const newX = Math.max(0, Math.min(crop.x, originalImage.naturalWidth - newW));
    const newY = Math.max(0, Math.min(crop.y, originalImage.naturalHeight - newH));

    set({
      selectedPreset: preset,
      crop: { x: newX, y: newY, width: newW, height: newH }
    });
=======
    const bounds = getTransformedDimensions(
      originalImage.naturalWidth,
      originalImage.naturalHeight,
      rotation
    );
    const aspect = preset.widthMm / preset.heightMm;
    const newCrop = fitCropToBounds(crop, bounds.width, bounds.height, aspect);

    set({ selectedPreset: preset, crop: newCrop });
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  },

  setCustomSize: (w, h, unit) => {
    const customPreset: PhotoPreset = {
      id: 'custom',
      name: `Custom (${w} x ${h} ${unit})`,
      category: 'standard',
      widthMm: unit === 'in' ? w * 25.4 : unit === 'cm' ? w * 10 : w,
      heightMm: unit === 'in' ? h * 25.4 : unit === 'cm' ? h * 10 : h,
      description: 'Custom user defined photo dimensions'
    };
    get().setPreset(customPreset);
    set({ customWidth: w, customHeight: h, unit });
  },

  setDpi: (dpi) => set({ dpi }),

  crop: { x: 0, y: 0, width: 300, height: 400 },
  rotation: 0,
  flipH: false,
  flipV: false,
  setCrop: (crop) => set({ crop }),
<<<<<<< HEAD
  rotate90: (dir) => {
    get().pushHistorySnapshot();
    const current = get().rotation;
    const next = dir === 'cw' ? (current + 90) % 360 : (current - 90 + 360) % 360;
    set({ rotation: next });
  },
  setRotation: (deg) => set({ rotation: deg }),
=======

  rotate90: (dir = 'cw') => {
    get().pushHistorySnapshot();
    const current = get().rotation;
    const next = dir === 'cw' ? (current + 90) % 360 : (current - 90 + 360) % 360;
    const img = get().originalImage;

    if (img) {
      const bounds = getTransformedDimensions(img.naturalWidth, img.naturalHeight, next);
      const aspect = get().selectedPreset.widthMm / get().selectedPreset.heightMm;
      const newCrop = fitCropToBounds(get().crop, bounds.width, bounds.height, aspect);
      set({ rotation: next, crop: newCrop });
    } else {
      set({ rotation: next });
    }
  },

  setRotation: (deg) => {
    const img = get().originalImage;
    if (img) {
      const bounds = getTransformedDimensions(img.naturalWidth, img.naturalHeight, deg);
      const aspect = get().selectedPreset.widthMm / get().selectedPreset.heightMm;
      const newCrop = fitCropToBounds(get().crop, bounds.width, bounds.height, aspect);
      set({ rotation: deg, crop: newCrop });
    } else {
      set({ rotation: deg });
    }
  },

>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  toggleFlipH: () => {
    get().pushHistorySnapshot();
    set((s) => ({ flipH: !s.flipH }));
  },
<<<<<<< HEAD
=======

>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  toggleFlipV: () => {
    get().pushHistorySnapshot();
    set((s) => ({ flipV: !s.flipV }));
  },
<<<<<<< HEAD
  resetTransform: () => {
    get().pushHistorySnapshot();
    set({ rotation: 0, flipH: false, flipV: false });
=======

  resetTransform: () => {
    get().pushHistorySnapshot();
    const img = get().originalImage;
    if (img) {
      const aspect = get().selectedPreset.widthMm / get().selectedPreset.heightMm;
      const newCrop = fitCropToBounds(get().crop, img.naturalWidth, img.naturalHeight, aspect);
      set({ rotation: 0, flipH: false, flipV: false, crop: newCrop });
    } else {
      set({ rotation: 0, flipH: false, flipV: false });
    }
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  },

  adjustments: { ...DEFAULT_LIGHTING },
  setAdjustment: (key, val) =>
<<<<<<< HEAD
    set((s) => ({
      adjustments: { ...s.adjustments, [key]: val }
    })),
=======
    set((s) => ({ adjustments: { ...s.adjustments, [key]: val } })),
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  setAllAdjustments: (adj) => {
    get().pushHistorySnapshot();
    set({ adjustments: adj });
  },
  resetAdjustments: () => {
    get().pushHistorySnapshot();
    set({ adjustments: { ...DEFAULT_LIGHTING } });
  },

  backgroundColor: 'transparent',
  border: {
    enabled: false,
    color: '#000000',
    widthMm: 1,
    style: 'solid',
    radiusMm: 0,
    paddingMm: 0
  },
  setBackgroundColor: (color) => {
    get().pushHistorySnapshot();
    set({ backgroundColor: color });
  },
  setBorder: (b) => {
    get().pushHistorySnapshot();
    set((s) => ({ border: { ...s.border, ...b } }));
  },
<<<<<<< HEAD
  setIsAiRemovingBg: (val, status = '', progress = 0) =>
    set({ isAiRemovingBg: val, bgRemovalStatus: status, bgRemovalProgress: progress }),
=======

  setIsAiRemovingBg: (val, status = '', progress = 0, eta = null) =>
    set({
      isAiRemovingBg: val,
      bgRemovalStatus: status,
      bgRemovalProgress: progress,
      bgRemovalEta: eta
    }),
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c

  layout: {
    pageSizeId: DEFAULT_PAGE_SIZE.id,
    customPageWidthMm: 210,
    customPageHeightMm: 297,
    orientation: 'portrait',
    dpi: 300,
    duplicateCount: 8,
    spacingHorizontalMm: 5,
    spacingVerticalMm: 5,
    marginTopMm: 10,
    marginBottomMm: 10,
    marginLeftMm: 10,
    marginRightMm: 10,
    showCuttingGuides: true
  },
  setLayout: (settings) =>
    set((s) => ({
      layout: { ...s.layout, ...settings }
    })),

  history: [],
  future: [],
  pushHistorySnapshot: () => {
    const s = get();
    const snap: EditorSnapshot = {
      crop: { ...s.crop },
      rotation: s.rotation,
      flipH: s.flipH,
      flipV: s.flipV,
      adjustments: { ...s.adjustments },
      backgroundColor: s.backgroundColor,
      border: { ...s.border }
    };
    set((state) => ({
      history: [...state.history.slice(-20), snap],
      future: []
    }));
  },
  undo: () => {
    const { history, future } = get();
    if (history.length === 0) return;
<<<<<<< HEAD

=======
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
    const previous = history[history.length - 1];
    const s = get();
    const currentSnap: EditorSnapshot = {
      crop: { ...s.crop },
      rotation: s.rotation,
      flipH: s.flipH,
      flipV: s.flipV,
      adjustments: { ...s.adjustments },
      backgroundColor: s.backgroundColor,
      border: { ...s.border }
    };
<<<<<<< HEAD

=======
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
    set({
      crop: previous.crop,
      rotation: previous.rotation,
      flipH: previous.flipH,
      flipV: previous.flipV,
      adjustments: previous.adjustments,
      backgroundColor: previous.backgroundColor,
      border: previous.border,
      history: history.slice(0, -1),
      future: [currentSnap, ...future]
    });
  },
  redo: () => {
    const { history, future } = get();
    if (future.length === 0) return;
<<<<<<< HEAD

=======
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
    const next = future[0];
    const s = get();
    const currentSnap: EditorSnapshot = {
      crop: { ...s.crop },
      rotation: s.rotation,
      flipH: s.flipH,
      flipV: s.flipV,
      adjustments: { ...s.adjustments },
      backgroundColor: s.backgroundColor,
      border: { ...s.border }
    };
<<<<<<< HEAD

=======
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
    set({
      crop: next.crop,
      rotation: next.rotation,
      flipH: next.flipH,
      flipV: next.flipV,
      adjustments: next.adjustments,
      backgroundColor: next.backgroundColor,
      border: next.border,
      history: [...history, currentSnap],
      future: future.slice(1)
    });
  }
}));