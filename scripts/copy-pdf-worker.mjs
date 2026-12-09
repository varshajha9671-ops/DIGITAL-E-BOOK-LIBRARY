import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('public', { recursive: true });
copyFileSync('node_modules/pdfjs-dist/build/pdf.worker.min.js', 'public/pdf.worker.min.js');
console.log('PDF.js worker copied to public/');
