import brand from '../data/brand.json';
import { url } from '../lib/site.js';
export const GET = () => new Response(JSON.stringify({ name: `${brand.name}: ${brand.tagline}`, short_name: brand.name, lang: 'he', dir: 'rtl', start_url: url('/'), scope: url('/'), display: 'standalone', background_color: '#1d33c9', theme_color: '#1d33c9', icons: [{ src: url('/icon-192.png'), sizes: '192x192', type: 'image/png' }, { src: url('/icon-512.png'), sizes: '512x512', type: 'image/png' }, { src: url('/icon-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }));
