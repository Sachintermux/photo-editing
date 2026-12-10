<<<<<<< HEAD
/**
 * In-browser AI Background Removal using @imgly/background-removal
 * with dynamic fallback to Canvas manual eraser / color chroma replacement.
 */

export interface BgRemovalProgress {
  status: string;
  progress: number;
}

=======
export interface BgRemovalProgress {
  status: string;
  progress: number;
  eta: number | null; // estimated seconds remaining
}

let workerInstance: Worker | null = null;

const getWorker = (): Worker => {
  if (!workerInstance) {
    workerInstance = new Worker(
      new URL('../workers/bgRemoval.worker.ts', import.meta.url),
      { type: 'module' }
    );
  }
  return workerInstance;
};

>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
export const removeBackgroundAI = async (
  imageSource: HTMLImageElement | string,
  onProgress?: (p: BgRemovalProgress) => void
): Promise<Blob> => {
<<<<<<< HEAD
  try {
    const { removeBackground } = await import('@imgly/background-removal');

    const blob = await removeBackground(imageSource, {
      progress: (key: string, current: number, total: number) => {
        const percentage = total > 0 ? Math.round((current / total) * 100) : 50;
        onProgress?.({
          status: `AI Model: ${key}`,
          progress: percentage
        });
      },
      output: {
        format: 'image/png',
        quality: 0.95
      }
    });

    return blob;
  } catch (err) {
    console.warn('AI Background Removal in-browser failed or WebAssembly was constrained:', err);
    throw err;
  }
=======
  const worker = getWorker();
  const sourceUrl = typeof imageSource === 'string' ? imageSource : imageSource.src;

  return new Promise((resolve, reject) => {
    const handleMessage = (e: MessageEvent) => {
      const { type, status, progress, eta, blob, error } = e.data;

      if (type === 'PROGRESS') {
        onProgress?.({
          status,
          progress,
          eta: eta ?? null
        });
      } else if (type === 'SUCCESS') {
        worker.removeEventListener('message', handleMessage);
        resolve(blob);
      } else if (type === 'ERROR') {
        worker.removeEventListener('message', handleMessage);
        reject(new Error(error));
      }
    };

    worker.addEventListener('message', handleMessage);
    worker.postMessage({ type: 'PROCESS_IMAGE', imageSrc: sourceUrl });
  });
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
};