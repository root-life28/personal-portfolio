import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import BaseLayout from '../../src/layouts/BaseLayout.astro';

describe('base document layout', () => {
  it('renders its page content inside a semantic English document', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(BaseLayout, {
      props: { title: 'Foundation test' },
      slots: { default: '<h1>Foundation test</h1>' },
    });

    expect(html).toContain('<html lang="en" data-theme="dark">');
    expect(html).toMatch(/<main[^>]*>\s*<h1>Foundation test<\/h1>\s*<\/main>/);
    expect(html).toContain('width=device-width, initial-scale=1');
  });

  it('escapes page titles instead of interpreting them as markup', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(BaseLayout, {
      props: { title: '<script>alert("test")</script>' },
    });

    expect(html).not.toContain('<script>alert("test")</script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
