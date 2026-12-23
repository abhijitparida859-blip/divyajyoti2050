// Made by scripts/palm-art/outline.mjs from the app's hand model; do not edit by hand.
// Points round the hand: x and y in halves of 1/480 unit from the corner (-0.9, 1.2), three characters each, base 36.
const RUN =
  '0h101f0hx01h0ih01t0it0290j702v0jf03n0k106h0kh09p0kp0at0lj0h50lx0l90mc0na0mj0nt0mp0o10ms0o40my0o60na0o40nh0o10nm0nw0nq0nm' +
  '0nt0nd0ny0m40ny0k60nw0jm0nv0hl0nw0h20ns0fa0ns0cu0nm0960ng07a0ng0640nj05f0nr04t0o004i0og04a0p40460ps04a0qc04k0qo04y0qw05g' +
  '0r50670rh07v0rs0am0s80dw0sc0ew0sq0ko0t00nk0t50of0tg0rg0ti0ss0tn0u70u50wx0ue0xy0um0yi0up0yp0uu0yr0uz0yr0vv0yh0wf0y70x70xp' +
  '0y40x212s0t213r0sf14o0s015e0rq1610rl16w0rk17p0rp1890rv18r0s71930sn1970t11960t81920tk18t0u117y0uu16q0vo15x0wb1410yb12r0zd' +
  '11y10a11i10w10x11x10b1350zl14t0y91710wz1910vh1b10ub1cd0t51dh0sc1eg0rs1fq0rk1gg0rd1hj0r81is0r21km0r01lm0r01nq0qw1oc0qs1om' +
  '0qk1ou0q11p50pe1pe0om1pm0nt1px0n11pz0ma1q70la1q40ja1q80ic1q80h81qa0gp1q90fz1q30et1pz0dk1pq0da1pm0ci1p40c31of0by1o20bw1nq' +
  '0bw1ls0bu1l00bo1je0bj1ih0bb1hn0b21gw0at1g909x1el09k1do08y1bq08718j07p16107612e06w0zc06w0yg06k0v606d0tr0580oi03u0ju03b0hp' +
  '0310gj02u0f802x0en0360e803f0e103w0ds04g0dq04v0dt0590e305k0ei05y0fc06s0hg0880ly08s0nc0a40rm0ah0sh0al0sn0as0sp0b20sm0ba0se' +
  '0bh0s30bk0rq0bd0q70a60lk09o0k208z0gz08j0dz07v0az07h08v07e08407e07e07h06x07l06j07v06508f05t08t05p09g05o09s05q0a005u0ae068' +
  '0ar06t0b007k0br0ax0c40cg0cq0eo0d80g40dy0j40f60nm0fm0oq0fv0p50g00pa0g60pb0gd0p90gn0p30gx0op0h30nz0h40nk0h40lu0gw0iq0gk0fs' +
  '0gi0e40ga0ay0g108f0fm05c0fi04a0fh03f0fm02g0fu0200g201s0gb01n';

/** Outline of the right hand in units of the model (palmGeometry.ts). */
export const HAND_OUTLINE: readonly (readonly [number, number])[] = Array.from({ length: RUN.length / 6 }, (_, i) => {
  const at = (k: number) => parseInt(RUN.slice(i * 6 + k, i * 6 + k + 3), 36) / 960;
  return [at(0) - 0.9, 1.2 - at(3)] as const;
});
