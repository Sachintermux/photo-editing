import { Download, Grid2X2, SlidersHorizontal } from 'lucide-react';
import { usePhotoStore } from '../../store/usePhotoStore';

const steps = [
  { id: 'edit', label: 'Edit photo', icon: SlidersHorizontal },
  { id: 'layout', label: 'Print sheet', icon: Grid2X2 },
  { id: 'export-single', label: 'Export photo', icon: Download },
] as const;

export function StepperNav() {
  const { currentStep, setStep } = usePhotoStore();
  if (currentStep === 'upload') return null;

  return (
    <nav className="app-nav" aria-label="Workspace views">
      {steps.map(({ id, label, icon: Icon }) => (
        <button key={id} type="button" aria-current={currentStep === id || (id === 'layout' && currentStep === 'export-layout') ? 'page' : undefined}
          onClick={() => { setStep(id); window.scrollTo(0, 0); }}>
          <Icon size={16} /><span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
