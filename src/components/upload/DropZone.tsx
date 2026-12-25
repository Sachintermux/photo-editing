import { useRef, useState } from 'react';
import { ArrowUpRight, Camera, ImagePlus, LockKeyhole } from 'lucide-react';
import { PassportCameraModal } from '../camera/PassportCameraModal';
import { usePhotoStore } from '../../store/usePhotoStore';

export function DropZone() {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadId = useRef(0);
  const { resetProject, setImage } = usePhotoStore();

  function openImage(src: string, id: number) {
    const image = new Image();
    image.onload = () => {
      if (id !== uploadId.current) return;
      resetProject();
      setImage(image, src);
    };
    image.onerror = () => { if (id === uploadId.current) setError('This image could not be opened. Try a different file.'); };
    image.src = src;
  }

  function handleFile(file?: File) {
    if (!file) return;
    const id = ++uploadId.current;
    if (!/\.(jpe?g|png|webp)$/i.test(file.name) && !/^image\/(jpe?g|png|webp)$/i.test(file.type)) {
      setError('Choose a JPG, PNG or WebP photo.');
      return;
    }

    setError('');
    const reader = new FileReader();
    reader.onload = () => { if (id === uploadId.current) openImage(String(reader.result), id); };
    reader.onerror = () => { if (id === uploadId.current) setError('This file could not be read.'); };
    reader.readAsDataURL(file);
  }

  function openDemo() {
    setError('');
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1200;
    const context = canvas.getContext('2d');
    if (!context) return;
    const gradient = context.createLinearGradient(0, 0, 900, 1200);
    gradient.addColorStop(0, '#e5ddff');
    gradient.addColorStop(1, '#9b82f0');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 900, 1200);
    context.fillStyle = '#3e2b76';
    context.beginPath();
    context.ellipse(450, 460, 158, 195, 0, 0, Math.PI * 2);
    context.ellipse(450, 1050, 340, 340, 0, 0, Math.PI * 2);
    context.fill();
    openImage(canvas.toDataURL('image/jpeg', 0.92), ++uploadId.current);
  }

  return (
    <section className="welcome">
      {cameraOpen && (
        <PassportCameraModal
          isOpen={cameraOpen}
          onClose={() => setCameraOpen(false)}
          onCapture={src => openImage(src, ++uploadId.current)}
        />
      )}
      <div className="welcome-copy">
        <h1>Get your photos<br className="welcome-break" /> <em>print-ready.</em></h1>
        <p>Crop and adjust a photo, set its exact size, then print it or save a copy.</p>
        <div className="privacy-note"><LockKeyhole size={15} /> Your photos stay in your browser</div>
      </div>
      <div className="welcome-card">
        <div className="drop-area" data-dragging={isDragOver}
          onDragOver={event => { event.preventDefault(); setIsDragOver(true); }}
          onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setIsDragOver(false); }}
          onDrop={event => { event.preventDefault(); setIsDragOver(false); handleFile(event.dataTransfer.files[0]); }}>
          <div className="upload-icon"><ImagePlus size={29} /></div>
          <h2>Open a photo</h2>
          <p>Drag it here or choose one from your device.</p>
          <button className="button primary" onClick={() => fileInput.current?.click()}>Choose photo <ArrowUpRight size={17} /></button>
          <small>JPG, PNG, WEBP</small>
          <button type="button" className="button secondary" onClick={() => { setError(''); setCameraOpen(true); }}>
            <Camera size={17} /> Open camera
          </button>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden
            onChange={event => { handleFile(event.target.files?.[0]); event.target.value = ''; }} />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="demo-button" onClick={openDemo}>Try with a sample photo <ArrowUpRight size={15} /></button>
      </div>
      <div className="privacy-note mobile-privacy"><LockKeyhole size={15} /> Your photos stay in your browser</div>
    </section>
  );
}
