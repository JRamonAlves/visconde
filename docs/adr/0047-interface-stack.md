---
status: accepted
---

# Stack: React, electron-vite, React Flow with ELK, Shiki and the TypeScript compiler API

The interface uses React with TypeScript on electron-vite. The map is rendered with React Flow and laid out by ELK, because layout is the app's responsibility (ADR-0032). The code reader uses Shiki, lighter than Monaco and enough for a reader without editing. The symbol index and anchor validation use the TypeScript compiler API in the main process.
