# Skyline Residences

A real estate launch concept. Turn a 3D tower, open any of 24 floors, pick a home, walk through its plan, work out the EMI and book a visit.

**Live:** https://skyline-residences-five.vercel.app

**Stack:** React, TypeScript, Three.js, GSAP, Vite

The tower is generated in code (`src/tower.ts`), with no 3D model files. Homes, prices and plans live in `src/data.ts`. All of them are samples, and the visit form does not send anything.

## Run it

```bash
npm install
npm run dev
npm run build   # output in dist/
```
