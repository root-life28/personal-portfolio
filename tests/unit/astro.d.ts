// Native TypeScript does not load .astro source files. Astro check validates
// component source/props; Vitest's Astro plugin supplies the runtime factory.
// Derive the component type from the documented astro/container entrypoint
// rather than importing an internal astro/runtime subpath.
declare module '*.astro' {
  const component: Parameters<
    import('astro/container').experimental_AstroContainer['renderToString']
  >[0];
  export default component;
}
