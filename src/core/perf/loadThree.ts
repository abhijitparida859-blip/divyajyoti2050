// The 3D library is as large as a fifth of the app's first file. The pages that open first (Panchang,
// Calendar) draw their words and cards without waiting for it; their 3D pictures follow as soon as it is
// there. Once it is loaded, a scene is built at once, as before.
import type * as Three from 'three';

let lib: typeof Three | null = null;
let coming: Promise<typeof Three> | null = null;

export function loadThree(): Promise<typeof Three> {
  coming ??= import('three').then(
    (m) => (lib = m),
    (e: unknown) => {
      coming = null; // the next page that needs it asks again
      throw e;
    }
  );
  return coming;
}

/** For an effect: builds the scene when the library is there; returns the function that ends it. */
export function withThree(build: (three: typeof Three) => (() => void) | void): () => void {
  if (lib) return build(lib) ?? (() => {});
  let gone = false;
  let end: (() => void) | void;
  loadThree().then(
    (three) => {
      if (!gone) end = build(three);
    },
    () => undefined // the card stays without its 3D picture
  );
  return () => {
    gone = true;
    end?.();
  };
}
