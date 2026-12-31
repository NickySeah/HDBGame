import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Everything goes into one index.html, so it can be hosted or shared anywhere.
export default defineConfig({ base: './', plugins: [react(), viteSingleFile()] })
