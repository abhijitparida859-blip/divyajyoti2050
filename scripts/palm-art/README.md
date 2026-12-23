# Pictures of the Palm looks

These scripts make the two pictures in `public/textures/palm` and the outline in
`src/components/palm/look/handOutline.ts` from the app's own 3D hand. Nothing here is shipped.

- `hand.mjs <hand .glb> <etch,glass,geo or all> <folder>`: draws the hand from the front.
  `etch` = the engraving of Samudrik Pothi, `glass` = the glass hand shown in Graha Hast when the phone has no WebGL,
  `geo` = `geo.bin`, the height and position data. It needs `tex.raw` in the same folder: `palm_front_real.jpg`
  as raw bytes, three a pixel, in the order blue, green, red.
- `outline.mjs <folder with geo.bin> <out .ts>`: the outline of the hand as a short run of points.
- `webp.mjs <chrome.exe> <from> <to> name:width:height:quality …`: PNG to WebP with headless Chrome.

If the 3D hand is ever replaced, run all three again and check `palmLooks.test.tsx` ("places on the hand"): the lines
and mounts in `palmGeometry.ts` are measured on this hand.
