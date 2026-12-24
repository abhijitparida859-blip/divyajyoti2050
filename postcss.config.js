import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

/**
 * For phones whose Android WebView was never updated. New browsers read the result exactly as before.
 *  • :has() (WebView 105): an older one throws away a whole rule when one selector of its list has it, so
 *    the pages of Mala, Dhyan, Palm and Planner lost all their colours. The list is written as two rules.
 *  • dvh (WebView 108): the same line with vh stands before it, else the height is missing altogether.
 */
const forOldWebViews = () => ({
  postcssPlugin: 'for-old-webviews',
  OnceExit(root) {
    root.walkRules((rule) => {
      const has = rule.selectors.filter((s) => s.includes(':has('));
      if (has.length === 0 || has.length === rule.selectors.length) return;
      const later = rule.clone({ selectors: has });
      rule.selectors = rule.selectors.filter((s) => !s.includes(':has('));
      rule.after(later);
    });
    root.walkDecls((decl) => {
      if (!/\ddvh\b/.test(decl.value)) return;
      const before = decl.prev();
      const old = decl.value.replace(/(\d)dvh\b/g, '$1vh');
      if (before && before.type === 'decl' && before.prop === decl.prop) return; // it has its own already
      decl.cloneBefore({ value: old });
    });
  },
});
forOldWebViews.postcss = true;

export default {
  plugins: [tailwindcss(), autoprefixer(), forOldWebViews()],
};
