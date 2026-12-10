import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
<<<<<<< HEAD
    exclude: ['@imgly/background-removal']
  },
  server: {
    headers: {
      // Required for WebAssembly SIMD multi-threading when used by ONNX/Imgly
=======
    exclude: ['@huggingface/transformers'] // 👈 updated
  },
  server: {
    headers: {
>>>>>>> cf91cda440808ab3408c2d25e08e7fef6b8cb54c
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp'
    }
  }
});