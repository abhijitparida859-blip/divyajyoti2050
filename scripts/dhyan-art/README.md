# Pictures of the Meditation looks

`public/textures/dhyan/` holds three pictures, all worked out by the scripts here; nothing is copied from anywhere:

- `yogi.webp`: a sitting figure of glass on a lotus (`yogi.mjs`, ray marching on the CPU)
- `peak.webp`: a snow mountain at dusk (`peak.mjs`, a made-up mountain, no real place)
- `floor.webp`: a red clay floor (`floor.html`, SVG noise, shown at 420 x 910 and photographed at double size)

The app never runs this code. To make them again (some minutes):

    node yogi.mjs yogi.png
    node peak.mjs peak.png
    (floor.html with any Chrome: --headless=new --force-device-scale-factor=2 --window-size=420,1100 --screenshot=floor.png;
     a taller window than the picture, because Chrome paints the last strip of a window wrongly; webp.mjs cuts it)
    node webp.mjs <chrome.exe> <folder of the three png> ../../public/textures/dhyan
