# Pictures of the Jap Mala looks

`paint.html` paints every picture in `public/textures/mala/` with Canvas 2D (beads, flowers, lamp tower,
brass plate, the six backgrounds). Nothing is copied from anywhere: all of it is drawn by `sprites.js`
and `paint.js`; the far temples use the app's own `textures/skyline/odisha.webp`.

The app never runs this code. It only loads the finished pictures, so a small phone has nothing to paint.
To make them again, open the page with any Chrome driver and call `paintAll()`; it returns `{ name: dataUrl }`.
