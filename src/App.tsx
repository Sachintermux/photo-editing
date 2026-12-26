import { lazy, Suspense, useState } from 'react';
import { ArrowRight, Crop, Download, FlipHorizontal2, Palette, SlidersHorizontal, Square } from 'lucide-react';
import { StepperNav } from './components/common/StepperNav';
import { DropZone } from './components/upload/DropZone';
import { usePhotoStore } from './store/usePhotoStore';

const Perspective = lazy(() => import('./shop/Perspective'));
const EditorWorkspace = lazy(() => import('./components/editor/EditorWorkspace').then(module => ({ default: module.EditorWorkspace })));
const SizePanel = lazy(() => import('./components/editor/SizePanel').then(module => ({ default: module.SizePanel })));
const AdjustmentsPanel = lazy(() => import('./components/editor/AdjustmentsPanel').then(module => ({ default: module.AdjustmentsPanel })));
const TransformPanel = lazy(() => import('./components/editor/TransformPanel').then(module => ({ default: module.TransformPanel })));
const BackgroundPanel = lazy(() => import('./components/editor/BackgroundPanel').then(module => ({ default: module.BackgroundPanel })));
const BorderPanel = lazy(() => import('./components/editor/BorderPanel').then(module => ({ default: module.BorderPanel })));
const LayoutWorkspace = lazy(() => import('./components/layout/LayoutWorkspace').then(module => ({ default: module.LayoutWorkspace })));
const LayoutSidebar = lazy(() => import('./components/layout/LayoutSidebar').then(module => ({ default: module.LayoutSidebar })));
const ExportPanel = lazy(() => import('./components/export/ExportPanel'));

const tools = [
  { label: 'Size & crop', shortLabel: 'Crop', icon: Crop, panel: SizePanel },
  { label: 'Lighting', shortLabel: 'Light', icon: SlidersHorizontal, panel: AdjustmentsPanel },
  { label: 'Transform', shortLabel: 'Rotate', icon: FlipHorizontal2, panel: TransformPanel },
  { label: 'Background', shortLabel: 'Background', icon: Palette, panel: BackgroundPanel },
  { label: 'Border', shortLabel: 'Border', icon: Square, panel: BorderPanel },
];

const loading = <p className="loading" role="status">Loading tools…</p>;

export function App() {
  const [perspective, openCrop] = useState(false);
  const [previous, remember] = useState<HTMLImageElement>();
  const [message, report] = useState('');
  const [activeTool, setActiveTool] = useState(0);
  const { currentStep, originalImage, setStep } = usePhotoStore();
  async function applyCrop(c: HTMLCanvasElement) {
    try {
      const image = new Image();
      image.src = c.toDataURL();
      await image.decode();
      if (usePhotoStore.getState().originalImage !== originalImage) return;
      remember(originalImage!);
      usePhotoStore.getState().setImage(image, image.src);
      openCrop(false);
    } catch { report('Could not apply this crop. Try a smaller image.'); openCrop(false); }
  }
  const ToolPanel = tools[activeTool].panel;


  function openStep(step: typeof currentStep) {
    setStep(step);
    window.scrollTo(0, 0);
  }

  return (
    <div className="app-shell">
      {originalImage && <StepperNav />}
      <main className="app-main">
        {currentStep === 'upload' && <DropZone />}
        <Suspense fallback={loading}>
          {currentStep === 'edit' && originalImage && (
            <div className="workspace">
              <section className="workspace-preview" aria-label="Photo preview">
                <div className="preview-heading"><span>Photo preview</span><span>{originalImage.naturalWidth} × {originalImage.naturalHeight} px</span></div>
                <EditorWorkspace />
              </section>

              <aside className="workspace-panel" aria-label="Editing tools">
                <div className="panel-heading"><h1>Edit photo</h1></div>
                <div className="tool-list" role="group" aria-label="Editing tool">
                  {tools.map(({ label, shortLabel, icon: Icon }, index) => (
                    <button key={label} type="button" aria-label={label} title={label}
                      aria-pressed={activeTool === index} onClick={() => setActiveTool(index)}>
                      <Icon size={18} /><span>{shortLabel}</span>
                    </button>
                  ))}
                </div>
                <div className="panel-body">
                  {activeTool === 0 && <div className="actions mb-3">
                    <button className="button secondary" onClick={()=>{report('');openCrop(true)}}>Perspective crop</button>
                    {previous && <button onClick={()=>{usePhotoStore.getState().setImage(previous,previous.src);remember(undefined)}}>Undo crop</button>}
                    {message && <p role="alert">{message}</p>}
                  </div>}
                  {perspective && <Perspective image={originalImage} onApply={applyCrop} onClose={()=>openCrop(false)}/>}
                  <Suspense fallback={loading}><ToolPanel /></Suspense></div>
                <div className="panel-actions">
                  <button className="button secondary" onClick={() => openStep('layout')}>Print sheet <ArrowRight size={16} /></button>
                  <button className="button primary" onClick={() => openStep('export-single')}><Download size={16} /> Export</button>
                </div>
              </aside>
            </div>
          )}
          {currentStep === 'layout' && originalImage && (
            <div className="workspace">
              <section className="workspace-preview" aria-label="Print sheet preview">
                <div className="preview-heading"><span>Print preview</span></div>
                <LayoutWorkspace />
              </section>
              <aside className="workspace-panel" aria-label="Print sheet settings">
                <div className="panel-heading"><h1>Print sheet</h1></div>
                <div className="panel-body"><LayoutSidebar /></div>
              </aside>
            </div>
          )}
          {currentStep === 'export-single' && originalImage && <ExportPanel key="photo" />}
          {currentStep === 'export-layout' && originalImage && <ExportPanel key="sheet" sheet />}
        </Suspense>
      </main>
    </div>
  );
}
