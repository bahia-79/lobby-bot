import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' para que funcione en GitHub Pages (carpeta docs/) y abriendo en cualquier subruta.
export default defineConfig({ plugins: [react()], base: './', build: { outDir: 'docs', emptyOutDir: true } })
