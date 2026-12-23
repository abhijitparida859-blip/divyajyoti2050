# Pictures of Divya Nagari (Services page)

`public/textures/nagari/` holds a picture of each of the 24 things (also used by the list) and the whole city by
day and at night, upright and across. They are made from the app's own 3D scene
(`src/components/layout/nagari/city.ts`, `things.ts`); nothing is copied from anywhere.

Phones without 3D, "Lite" and calm motion show these instead of the live city.

After a change of a model or of the plan (`plan.ts`) make them again: start the dev server, open
`/scripts/nagari-art/paint.html` in a browser with WebGL and call `paintAll()`; it returns `{ name: dataUrl }`,
each is one `.webp` file.
