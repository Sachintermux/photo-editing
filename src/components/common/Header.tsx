import { Aperture, ImagePlus, Moon, Redo2, Sun, Undo2 } from 'lucide-react';
import { usePhotoStore } from '../../store/usePhotoStore';

interface HeaderProps {
  darkMode: boolean;
  setDarkMode: (value: boolean) => void;
}

export function Header({ darkMode, setDarkMode }: HeaderProps) {
  const { currentStep, undo, redo, history, future, originalImage, setStep } = usePhotoStore();

  return (
    <header className="app-header">
      <button className="wordmark" type="button" onClick={() => setStep(originalImage ? 'edit' : 'upload')}>
        <span className="brand-icon"><Aperture size={22} /></span><span>PhotoCraft<span className="wordmark-studio"> Studio</span></span>
      </button>
      <div className="header-actions">
        {currentStep === 'edit' && (
          <>
            <button className="icon-button" aria-label="Undo" title="Undo" disabled={!history.length} onClick={undo}><Undo2 size={18} /></button>
            <button className="icon-button" aria-label="Redo" title="Redo" disabled={!future.length} onClick={redo}><Redo2 size={18} /></button>
          </>
        )}
        {originalImage && currentStep !== 'upload' && (
          <button className="button secondary new-photo" onClick={() => setStep('upload')} aria-label="Open another photo" title="Open another photo">
            <ImagePlus size={17} /><span>Open photo</span>
          </button>
        )}
        <button className="icon-button" aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setDarkMode(!darkMode)}>
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  );
}
