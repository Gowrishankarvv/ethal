// Tailwind v4 puts every rule inside @layer. Browsers older than Chrome 99 (many budget Android phones, old
// Samsung Internet / Mi Browser / WebViews) drop @layer blocks completely and show an unstyled page. The second
// plugin rewrites the layers into plain rules with the same cascade order; modern browsers render identically.
export default { plugins: { "@tailwindcss/postcss": {}, "@csstools/postcss-cascade-layers": {} } };
