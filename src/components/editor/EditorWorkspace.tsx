import React, { useRef, useEffect, useState, useCallback } from 'react';
import { usePhotoStore } from '../../store/usePhotoStore';
import { applyLightingAdjustments } from '../../utils/imageFilters';
<<<<<<< HEAD
=======
import { getTransformedDimensions } from '../../utils/exportHelpers';
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

export const EditorWorkspace: React.FC = () => {
  const {
    originalImage,
    crop,
    setCrop,
    selectedPreset,
    rotation,
    flipH,
    flipV,
    adjustments,
    backgroundColor,
    border
  } = usePhotoStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [zoom, setZoom] = useState(1);
<<<<<<< HEAD
=======
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const touchState = useRef<{
    initialDist: number;
    initialZoom: number;
    initialPan: { x: number; y: number };
    midpoint: { x: number; y: number };
    isPinching: boolean;
  }>({
    initialDist: 0,
    initialZoom: 1,
    initialPan: { x: 0, y: 0 },
    midpoint: { x: 0, y: 0 },
    isPinching: false
  });

>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  const [isDraggingCrop, setIsDraggingCrop] = useState(false);
  const [dragHandle, setDragHandle] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [initialCrop, setInitialCrop] = useState(crop);

<<<<<<< HEAD
  // Render baked preview onto canvas whenever image, adjustments, or crop changes
=======
  // Active transformed dimensions of the source image
  const transformedDim = originalImage
    ? getTransformedDimensions(originalImage.naturalWidth, originalImage.naturalHeight, rotation)
    : { width: 1, height: 1 };

  // Render transformed canvas
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  const renderPreview = useCallback(() => {
    if (!originalImage || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

<<<<<<< HEAD
    // Viewport preview dimensions
    const scale = Math.min(1, 1440 / Math.max(originalImage.naturalWidth, originalImage.naturalHeight));
    canvas.width = Math.max(1, Math.round(originalImage.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(originalImage.naturalHeight * scale));

    ctx.save();
    // Fill custom background color if set
    if (backgroundColor !== 'transparent') {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Transformations
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(originalImage, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
    ctx.restore();

    // Bake lighting filters in real-time
    applyLightingAdjustments(ctx, canvas.width, canvas.height, adjustments);
  }, [originalImage, rotation, flipH, flipV, adjustments, backgroundColor]);

  useEffect(() => {
    const frame = requestAnimationFrame(renderPreview);
    return () => cancelAnimationFrame(frame);
  }, [renderPreview]);

  // Handle pointer drag for crop manipulation
=======
    const { width: boxW, height: boxH } = getTransformedDimensions(
      originalImage.naturalWidth,
      originalImage.naturalHeight,
      rotation
    );

    canvas.width = boxW;
    canvas.height = boxH;

    ctx.save();
    if (backgroundColor !== 'transparent') {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, boxW, boxH);
    }

    ctx.translate(boxW / 2, boxH / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(
      originalImage,
      -originalImage.naturalWidth / 2,
      -originalImage.naturalHeight / 2,
      originalImage.naturalWidth,
      originalImage.naturalHeight
    );
    ctx.restore();

    applyLightingAdjustments(ctx, boxW, boxH, adjustments);
  }, [originalImage, rotation, flipH, flipV, adjustments, backgroundColor]);

  useEffect(() => {
    renderPreview();
  }, [renderPreview]);

  const getDistance = (t1: React.Touch, t2: React.Touch) => {
    return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
  };

  const getMidpoint = (t1: React.Touch, t2: React.Touch) => {
    return {
      x: (t1.clientX + t2.clientX) / 2,
      y: (t1.clientY + t2.clientY) / 2
    };
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const dist = getDistance(e.touches[0], e.touches[1]);
      const mid = getMidpoint(e.touches[0], e.touches[1]);
      touchState.current = {
        initialDist: dist,
        initialZoom: zoom,
        initialPan: { ...pan },
        midpoint: mid,
        isPinching: true
      };
      setIsDraggingCrop(false);
      setDragHandle(null);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchState.current.isPinching && e.touches.length === 2) {
      e.preventDefault();
      const newDist = getDistance(e.touches[0], e.touches[1]);
      const newMid = getMidpoint(e.touches[0], e.touches[1]);

      if (touchState.current.initialDist > 0) {
        const scaleFactor = newDist / touchState.current.initialDist;
        const newZoom = Math.min(3.5, Math.max(0.5, touchState.current.initialZoom * scaleFactor));
        setZoom(newZoom);

        const deltaX = newMid.x - touchState.current.midpoint.x;
        const deltaY = newMid.y - touchState.current.midpoint.y;
        setPan({
          x: touchState.current.initialPan.x + deltaX,
          y: touchState.current.initialPan.y + deltaY
        });
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      touchState.current.isPinching = false;
    }
  };

>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
  const handlePointerDown = (e: React.PointerEvent, handle: string | null) => {
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setIsDraggingCrop(true);
    setDragHandle(handle);
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialCrop({ ...crop });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingCrop || !originalImage || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
<<<<<<< HEAD
    const scaleX = originalImage.naturalWidth / rect.width;
    const scaleY = originalImage.naturalHeight / rect.height;
=======
    const scaleX = transformedDim.width / rect.width;
    const scaleY = transformedDim.height / rect.height;
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c

    const deltaX = (e.clientX - dragStart.x) * scaleX;
    const deltaY = (e.clientY - dragStart.y) * scaleY;
    const targetAspect = selectedPreset.widthMm / selectedPreset.heightMm;

    if (dragHandle === 'move') {
<<<<<<< HEAD
      // Pan crop frame
      const maxX = originalImage.naturalWidth - initialCrop.width;
      const maxY = originalImage.naturalHeight - initialCrop.height;
=======
      const maxX = transformedDim.width - initialCrop.width;
      const maxY = transformedDim.height - initialCrop.height;
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
      setCrop({
        ...crop,
        x: Math.max(0, Math.min(maxX, initialCrop.x + deltaX)),
        y: Math.max(0, Math.min(maxY, initialCrop.y + deltaY))
      });
    } else if (dragHandle === 'se') {
<<<<<<< HEAD
      // Corner resize keeping aspect ratio locked
      let newW = Math.max(100, initialCrop.width + deltaX);
      let newH = newW / targetAspect;

      if (initialCrop.x + newW > originalImage.naturalWidth) {
        newW = originalImage.naturalWidth - initialCrop.x;
        newH = newW / targetAspect;
      }
      if (initialCrop.y + newH > originalImage.naturalHeight) {
        newH = originalImage.naturalHeight - initialCrop.y;
=======
      let newW = Math.max(80, initialCrop.width + deltaX);
      let newH = newW / targetAspect;

      if (initialCrop.x + newW > transformedDim.width) {
        newW = transformedDim.width - initialCrop.x;
        newH = newW / targetAspect;
      }
      if (initialCrop.y + newH > transformedDim.height) {
        newH = transformedDim.height - initialCrop.y;
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
        newW = newH * targetAspect;
      }

      setCrop({
        ...crop,
        width: newW,
        height: newH
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isDraggingCrop) {
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // Safe release
      }
      setIsDraggingCrop(false);
      setDragHandle(null);
    }
  };

<<<<<<< HEAD
  if (!originalImage) return null;

  // Percentage calculations for responsive crop overlay box
  const cropLeftPct = (crop.x / originalImage.naturalWidth) * 100;
  const cropTopPct = (crop.y / originalImage.naturalHeight) * 100;
  const cropWidthPct = (crop.width / originalImage.naturalWidth) * 100;
  const cropHeightPct = (crop.height / originalImage.naturalHeight) * 100;

  return (
    <div className="canvas-surface select-none">
      {/* Zoom controls floating bar */}
      <div className="absolute top-4 right-4 z-30 flex items-center bg-zinc-900/80 backdrop-blur border border-zinc-700/60 rounded-lg p-1 space-x-1 shadow-lg">
        <button
          onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))}
          className="p-1.5 text-zinc-300 hover:text-white hover:bg-zinc-800 rounded"
=======
  const resetZoomAndPan = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  if (!originalImage) return null;

  // Normalized crop percentages over transformed dimensions
  const cropLeftPct = (crop.x / transformedDim.width) * 100;
  const cropTopPct = (crop.y / transformedDim.height) * 100;
  const cropWidthPct = (crop.width / transformedDim.width) * 100;
  const cropHeightPct = (crop.height / transformedDim.height) * 100;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative w-full h-full flex flex-col items-center justify-center p-2 bg-gray-200 dark:bg-zinc-950 select-none overflow-hidden touch-none transition-colors duration-200"
    >
      {/* Floating Zoom Controls */}
      <div className="absolute top-3 right-3 z-20 flex items-center bg-white/90 dark:bg-zinc-900/80 text-gray-800 dark:text-zinc-200 backdrop-blur border border-gray-300 dark:border-zinc-700/60 rounded-lg p-1 space-x-1 shadow-lg">
        <button
          onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))}
          className="p-1.5 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded"
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
          title="Zoom out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
<<<<<<< HEAD
        <span className="text-[11px] font-mono font-medium text-zinc-300 px-1">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom((z) => Math.min(2.5, z + 0.2))}
          className="p-1.5 text-zinc-300 hover:text-white hover:bg-zinc-800 rounded"
=======
        <span className="text-[11px] font-mono font-medium px-1">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom((z) => Math.min(3.5, z + 0.2))}
          className="p-1.5 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded"
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
          title="Zoom in"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
<<<<<<< HEAD
          onClick={() => setZoom(1)}
          className="p-1.5 text-zinc-300 hover:text-white hover:bg-zinc-800 rounded"
          title="Reset Zoom"
=======
          onClick={resetZoomAndPan}
          className="p-1.5 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded"
          title="Reset View"
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

<<<<<<< HEAD
      {/* Main Canvas + Crop overlay wrapper */}
=======
      {/* Two-finger touch hint on mobile */}
      <div className="absolute top-3 left-3 z-20 pointer-events-none md:hidden bg-white/80 dark:bg-zinc-900/70 backdrop-blur text-[10px] text-gray-600 dark:text-zinc-400 px-2 py-1 rounded-md border border-gray-300 dark:border-zinc-800 shadow-sm">
        ✌️ Pinch with 2 fingers to zoom
      </div>

      {/* Main Transformed Canvas + Crop Selection */}
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
<<<<<<< HEAD
        style={{ transform: `scale(${zoom})` }}
        className="editor-image relative aspect-auto shadow-2xl transition-transform duration-100 ease-out touch-none"
      >
        <canvas ref={canvasRef} className="rounded" />

        {/* Dimmed backdrop outside of crop area */}
=======
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: 'center center'
        }}
        className="relative max-w-full max-h-full aspect-auto shadow-2xl transition-transform duration-75 ease-out touch-none"
      >
        <canvas
          ref={canvasRef}
          className="max-w-full max-h-[75vh] md:max-h-[70vh] object-contain rounded block"
        />

        {/* Outer Backdrop Mask */}
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
        <div className="absolute inset-0 pointer-events-none">
          <div
            style={{
              clipPath: `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${cropLeftPct}% ${cropTopPct}%, ${cropLeftPct}% ${cropTopPct + cropHeightPct}%, ${cropLeftPct + cropWidthPct}% ${cropTopPct + cropHeightPct}%, ${cropLeftPct + cropWidthPct}% ${cropTopPct}%, ${cropLeftPct}% ${cropTopPct}%)`
            }}
            className="w-full h-full bg-black/60 backdrop-blur-[1px]"
          />
        </div>

<<<<<<< HEAD
        {/* Active Crop Frame with Rule of Thirds */}
=======
        {/* Active Crop Frame */}
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
        <div
          onPointerDown={(e) => handlePointerDown(e, 'move')}
          style={{
            left: `${cropLeftPct}%`,
            top: `${cropTopPct}%`,
            width: `${cropWidthPct}%`,
            height: `${cropHeightPct}%`,
            borderColor: border.enabled ? border.color : '#3b82f6',
            borderStyle: border.enabled ? border.style : 'solid'
          }}
<<<<<<< HEAD
          className="absolute border-2 cursor-move shadow-outline"
        >
          {/* Rule of Thirds lines */}
=======
          className="absolute border-2 cursor-move shadow-outline touch-none"
        >
          {/* Rule of Thirds Grid */}
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
          <div className="w-full h-full grid grid-cols-3 grid-rows-3 pointer-events-none opacity-40">
            <div className="border-r border-b border-white/60" />
            <div className="border-r border-b border-white/60" />
            <div className="border-b border-white/60" />
            <div className="border-r border-b border-white/60" />
            <div className="border-r border-b border-white/60" />
            <div className="border-b border-white/60" />
<<<<<<< HEAD
            <div className="border-r border-white/60" />
            <div className="border-r border-white/60" />
            <div />
          </div>

          {/* Corner resize handle */}
          <div
            onPointerDown={(e) => handlePointerDown(e, 'se')}
            className="absolute -bottom-2 -right-2 w-5 h-5 bg-brand-500 border-2 border-white rounded-full cursor-se-resize shadow-md flex items-center justify-center hover:scale-125 transition-transform"
          />
=======
            <div className="border-r border-b border-white/60" />
            <div className="border-r border-b border-white/60" />
            <div />
          </div>

          {/* Corner Resize Handle */}
          <div
            onPointerDown={(e) => handlePointerDown(e, 'se')}
            className="absolute -bottom-3 -right-3 w-7 h-7 bg-brand-500 border-2 border-white rounded-full cursor-se-resize shadow-lg flex items-center justify-center hover:scale-110 active:scale-125 transition-transform touch-none"
          >
            <div className="w-2 h-2 bg-white rounded-full pointer-events-none" />
          </div>
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
        </div>
      </div>
    </div>
  );
};