# @trinity/design

The Trinity.OS design tokens (`tokens.css`) and `tr-*` component styles (`components.css`), taken from the Trinity.OS design system. Plain CSS, no build step.

Apps reach it through a Vite alias rather than an npm workspace, so each app keeps its own lockfile:

```ts
// vite.config.ts
resolve: { alias: { "@trinity/design": fileURLToPath(new URL("../../packages/design", import.meta.url)) } },
server: { fs: { allow: ["../.."] } },
```

```css
/* src/styles/index.css */
@import "@trinity/design/tokens.css";
@import "@trinity/design/components.css";
```

Fonts (Space Grotesk, JetBrains Mono) stay in each app as `@fontsource` packages, because CSS imports of npm packages resolve from the importing file.

Used by `apps/node-console` and `apps/installer`.
