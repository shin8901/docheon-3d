# 3D interior viewer

three.js + TypeScript. `index.html` is the built single-file viewer.

- `src/plan.ts`: floor plan data (rooms, walls, openings, doors, furniture, options)
- `src/3d.ts`: renderer, walk mode, door interaction

```
npm install
npm run typecheck
npm run build   # writes index.html
```
