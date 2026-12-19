// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import indexHtml from '../index.html?raw';
import manifestRaw from '../public/manifest.webmanifest?raw';

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: string;
}

interface WebAppManifest {
  id?: string;
  name: string;
  short_name: string;
  description: string;
  lang: string;
  start_url: string;
  scope: string;
  display: string;
  background_color: string;
  theme_color: string;
  icons: ManifestIcon[];
}

const publicPngs = import.meta.glob<string>('../public/*.png', {
  query: '?inline',
  eager: true,
  import: 'default',
});

const publicTextAssets = import.meta.glob<string>('../public/*.{svg,webmanifest}', {
  query: '?raw',
  eager: true,
  import: 'default',
});

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const IHDR_TYPE = [0x49, 0x48, 0x44, 0x52];

function toPublicKey(href: string): string {
  expect(href.startsWith('/')).toBe(false);
  expect(/^[a-z]+:/i.test(href)).toBe(false);
  const normalized = href.replace(/^\.\//, '');
  return `../public/${normalized}`;
}

function readPngHeader(dataUrl: string): { width: number; height: number; colorType: number } {
  const prefix = 'data:image/png;base64,';
  expect(dataUrl.startsWith(prefix)).toBe(true);

  const binary = atob(dataUrl.slice(prefix.length));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  expect(bytes.length).toBeGreaterThanOrEqual(26);
  expect(Array.from(bytes.slice(0, 8))).toEqual(PNG_SIGNATURE);
  expect(Array.from(bytes.slice(12, 16))).toEqual(IHDR_TYPE);

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return {
    width: view.getUint32(16, false),
    height: view.getUint32(20, false),
    colorType: bytes[25],
  };
}

function parseIndexHtml(): Document {
  return new DOMParser().parseFromString(indexHtml, 'text/html');
}

describe('web app manifest and icons', () => {
  it('contains valid JSON with all required fields', () => {
    const manifest = JSON.parse(manifestRaw) as WebAppManifest;
    const doc = parseIndexHtml();
    const metaDescription = doc
      .querySelector('meta[name="description"]')
      ?.getAttribute('content');

    // Pole `id` w manifeście jest rozwiązywane względem samego origin (np. https://kokkerstar.github.io/),
    // a nie podkatalogu `/Menu/`. Jego brak sprawia, że przeglądarka używa rozwiązanego `start_url`.
    expect('id' in manifest).toBe(false);
    expect(manifest.name).toBe('Menu');
    expect(manifest.short_name).toBe('Menu');
    expect(manifest.lang).toBe('pl');
    expect(manifest.description).toBe(metaDescription);
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.display).toBe('standalone');
    expect(manifest.background_color).toBe('#f5f1e8');
    expect(manifest.theme_color).toBe('#f5f1e8');
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons).toEqual([
      {
        src: './icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: './icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: './icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ]);
  });

  it('has existing opaque PNG files matching sizes for every icon in manifest', () => {
    const manifest = JSON.parse(manifestRaw) as WebAppManifest;

    for (const icon of manifest.icons) {
      const key = toPublicKey(icon.src);
      const dataUrl = publicPngs[key];
      expect(dataUrl, `Missing PNG asset for ${icon.src}`).toBeDefined();

      const header = readPngHeader(dataUrl);
      expect(`${header.width}x${header.height}`).toBe(icon.sizes);
      // PNG colorType 4 (grayscale+alpha) and 6 (RGBA) have an alpha channel
      expect(header.colorType).not.toBe(4);
      expect(header.colorType).not.toBe(6);
    }
  });

  it('links manifest, svg icon and 180x180 apple-touch-icon with relative paths in index.html', () => {
    const doc = parseIndexHtml();

    const manifestLink = doc.querySelector('link[rel="manifest"]');
    const manifestHref = manifestLink?.getAttribute('href') ?? '';
    expect(manifestHref).toBe('./manifest.webmanifest');
    expect(publicTextAssets[toPublicKey(manifestHref)]).toBe(manifestRaw);

    const iconLink = doc.querySelector('link[rel="icon"]');
    const iconHref = iconLink?.getAttribute('href') ?? '';
    expect(iconHref).toBe('./icon.svg');
    expect(iconLink?.getAttribute('type')).toBe('image/svg+xml');
    const svgContent = publicTextAssets[toPublicKey(iconHref)];
    expect(svgContent).toBeDefined();
    expect(svgContent).toContain('#2c2620');
    expect(svgContent).toContain('#fffdf9');
    expect(svgContent).not.toContain('<text');

    const appleIconLink = doc.querySelector('link[rel="apple-touch-icon"]');
    const appleIconHref = appleIconLink?.getAttribute('href') ?? '';
    expect(appleIconHref).toBe('./apple-touch-icon.png');
    const appleIconDataUrl = publicPngs[toPublicKey(appleIconHref)];
    expect(appleIconDataUrl).toBeDefined();
    const appleHeader = readPngHeader(appleIconDataUrl);
    expect(`${appleHeader.width}x${appleHeader.height}`).toBe('180x180');
    expect(appleHeader.colorType).not.toBe(4);
    expect(appleHeader.colorType).not.toBe(6);
  });
});
