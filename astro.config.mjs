import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import brand from './src/data/brand.json' with { type: 'json' };

export default defineConfig({
  site: `https://${brand.owner}.github.io`,
  base: `/${brand.repo}`,
  trailingSlash: 'always',
  compressHTML: true,
  markdown: { smartypants: false },
  integrations: [mdx()],
});
