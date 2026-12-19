import { afterEach, describe, expect, it, vi } from 'vitest';
import swSource from '../public/sw.js?raw';

const SCOPE = 'https://kokkerstar.github.io/Menu/';
const PAGE_URL = SCOPE;
const INDEX_HTML_URL = `${SCOPE}index.html`;

const META_URLS = [
  `${SCOPE}manifest.webmanifest`,
  `${SCOPE}icon.svg`,
  `${SCOPE}apple-touch-icon.png`,
  `${SCOPE}icon-192.png`,
  `${SCOPE}icon-512.png`,
];

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

function createDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function htmlWithAssets(version: string, assets: string[]): string {
  const tags = assets
    .map((asset) =>
      asset.endsWith('.css')
        ? `<link rel="stylesheet" crossorigin href="${asset}">`
        : `<script type="module" crossorigin src="${asset}"></script>`,
    )
    .join('\n    ');
  return `<!doctype html>
<html lang="pl">
  <head>
    <link rel="icon" href="./icon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <title>Menu ${version}</title>
    ${tags}
  </head>
  <body><div id="app">${version}</div></body>
</html>`;
}

type CacheOp =
  | { type: 'put'; url: string }
  | { type: 'delete'; url: string };

class FakeCache {
  readonly entries = new Map<string, Response>();
  readonly ops: CacheOp[] = [];

  private normalize(request: RequestInfo | URL): string {
    if (typeof request === 'string') {
      return request;
    }
    if (request instanceof URL) {
      return request.href;
    }
    return request.url;
  }

  async match(request: RequestInfo | URL): Promise<Response | undefined> {
    const found = this.entries.get(this.normalize(request));
    return found ? found.clone() : undefined;
  }

  async put(request: RequestInfo | URL, response: Response): Promise<void> {
    const url = this.normalize(request);
    this.ops.push({ type: 'put', url });
    this.entries.set(url, response.clone());
  }

  async delete(request: RequestInfo | URL): Promise<boolean> {
    const url = this.normalize(request);
    this.ops.push({ type: 'delete', url });
    return this.entries.delete(url);
  }

  async keys(): Promise<Request[]> {
    return Array.from(this.entries.keys(), (url) => new Request(url));
  }
}

class FakeCacheStorage {
  readonly stores = new Map<string, FakeCache>();

  async open(name: string): Promise<FakeCache> {
    let cache = this.stores.get(name);
    if (!cache) {
      cache = new FakeCache();
      this.stores.set(name, cache);
    }
    return cache;
  }

  async keys(): Promise<string[]> {
    return Array.from(this.stores.keys());
  }

  async delete(name: string): Promise<boolean> {
    return this.stores.delete(name);
  }
}

type FetchMock = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

interface SwEvent {
  waitUntil: (promise: Promise<unknown>) => void;
}

interface SwFetchEvent extends SwEvent {
  request: { url: string; method: string; mode?: string };
  respondWith: (promise: Promise<Response>) => void;
}

function createSwHarness(fetchImpl: FetchMock, scope: string = SCOPE) {
  const caches = new FakeCacheStorage();
  const fetchMock = vi.fn<FetchMock>(fetchImpl);
  const skipWaiting = vi.fn(async () => undefined);
  const claim = vi.fn(async () => undefined);
  const listeners = new Map<string, Array<(event: never) => void>>();

  const selfMock = {
    registration: { scope },
    location: new URL('./sw.js', scope),
    skipWaiting,
    clients: { claim },
    addEventListener(type: string, listener: (event: never) => void) {
      const list = listeners.get(type) ?? [];
      list.push(listener);
      listeners.set(type, list);
    },
  };

  const evaluateSw = new Function('self', 'caches', 'fetch', swSource) as (
    selfArg: typeof selfMock,
    cachesArg: FakeCacheStorage,
    fetchArg: typeof fetchMock,
  ) => void;
  evaluateSw(selfMock, caches, fetchMock);

  async function dispatchLifecycle(type: 'install' | 'activate'): Promise<void> {
    const pending: Promise<unknown>[] = [];
    const event: SwEvent = {
      waitUntil(promise) {
        pending.push(promise);
      },
    };
    for (const listener of listeners.get(type) ?? []) {
      (listener as (e: SwEvent) => void)(event);
    }
    await Promise.all(pending);
  }

  function dispatchFetch(
    url: string,
    options: { method?: string; mode?: string } = {},
  ) {
    let responded = false;
    let responsePromise: Promise<Response> | undefined;
    const waitUntilPromises: Promise<unknown>[] = [];

    const event: SwFetchEvent = {
      request: {
        url,
        method: options.method ?? 'GET',
        mode: options.mode ?? 'cors',
      },
      respondWith(promise) {
        responded = true;
        responsePromise = promise;
      },
      waitUntil(promise) {
        waitUntilPromises.push(promise);
      },
    };

    for (const listener of listeners.get('fetch') ?? []) {
      (listener as (e: SwFetchEvent) => void)(event);
    }

    return { responded, responsePromise, waitUntilPromises };
  }

  return {
    caches,
    fetchMock,
    skipWaiting,
    claim,
    dispatchInstall: () => dispatchLifecycle('install'),
    dispatchActivate: () => dispatchLifecycle('activate'),
    dispatchFetch,
  };
}

function createResponsesMap(
  html: string,
  assets: Record<string, string>,
  metaOverrides: Record<string, Response> = {},
): Map<string, () => Response> {
  const map = new Map<string, () => Response>();
  map.set(
    PAGE_URL,
    () =>
      new Response(html, {
        status: 200,
        headers: { 'content-type': 'text/html' },
      }),
  );
  map.set(
    INDEX_HTML_URL,
    () =>
      new Response(html, {
        status: 200,
        headers: { 'content-type': 'text/html' },
      }),
  );

  for (const [path, body] of Object.entries(assets)) {
    const url = new URL(path, SCOPE).href;
    map.set(url, () => new Response(body, { status: 200 }));
  }

  for (const metaUrl of META_URLS) {
    const override = metaOverrides[metaUrl];
    map.set(
      metaUrl,
      () =>
        override
          ? override.clone()
          : new Response(`content:${metaUrl}`, { status: 200 }),
    );
  }

  return map;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('public/sw.js', () => {
  it('installs page, assets, manifest and icons in /Menu/ scope and calls skipWaiting', async () => {
    const v1Html = htmlWithAssets('v1', [
      './assets/index-v1.js',
      './assets/index-v1.css',
    ]);
    const responses = createResponsesMap(v1Html, {
      './assets/index-v1.js': 'console.log("v1");',
      './assets/index-v1.css': 'body { color: black; }',
    });

    const sw = createSwHarness(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      const factory = responses.get(url);
      if (!factory) {
        return new Response('Not found', { status: 404 });
      }
      return factory();
    });

    await sw.dispatchInstall();

    expect(sw.skipWaiting).toHaveBeenCalledTimes(1);
    const cacheNames = await sw.caches.keys();
    expect(cacheNames).toHaveLength(1);
    expect(cacheNames[0].startsWith('menu-')).toBe(true);

    const cache = await sw.caches.open(cacheNames[0]);
    expect(await (await cache.match(PAGE_URL))?.text()).toBe(v1Html);
    expect(
      await (await cache.match(`${SCOPE}assets/index-v1.js`))?.text(),
    ).toBe('console.log("v1");');
    expect(
      await (await cache.match(`${SCOPE}assets/index-v1.css`))?.text(),
    ).toBe('body { color: black; }');

    for (const metaUrl of META_URLS) {
      expect(await cache.match(metaUrl)).toBeDefined();
    }
  });

  it('fails install when a resource rejects or returns a non-ok status', async () => {
    const v1Html = htmlWithAssets('v1', ['./assets/index-v1.js']);

    // Case 1: network error on asset
    const swReject = createSwHarness(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === PAGE_URL) {
        return new Response(v1Html, { status: 200 });
      }
      if (url === `${SCOPE}assets/index-v1.js`) {
        throw new Error('Network down');
      }
      return new Response('ok', { status: 200 });
    });

    await expect(swReject.dispatchInstall()).rejects.toThrow('Network down');
    expect(swReject.skipWaiting).not.toHaveBeenCalled();

    // Case 2: non-ok status on icon
    const swNotOk = createSwHarness(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === PAGE_URL) {
        return new Response(v1Html, { status: 200 });
      }
      if (url === `${SCOPE}icon-192.png`) {
        return new Response('Missing', { status: 404 });
      }
      return new Response('ok', { status: 200 });
    });

    await expect(swNotOk.dispatchInstall()).rejects.toThrow();
    expect(swNotOk.skipWaiting).not.toHaveBeenCalled();
  });

  it('deletes only old menu-* caches on activate and claims clients', async () => {
    const sw = createSwHarness(async () => new Response('ok', { status: 200 }));

    await sw.caches.open('menu-v0');
    await sw.caches.open('menu-old');
    await sw.caches.open('menu-v1');
    await sw.caches.open('other-project-v1');
    await sw.caches.open('my-menu-v1');

    await sw.dispatchActivate();

    expect(sw.claim).toHaveBeenCalledTimes(1);
    const remaining = await sw.caches.keys();
    expect(remaining.sort()).toEqual([
      'menu-v1',
      'my-menu-v1',
      'other-project-v1',
    ]);
  });

  it('opens page from network first with cache: no-cache when online', async () => {
    const v1Html = htmlWithAssets('v1', ['./assets/index-v1.js']);
    const v2Html = htmlWithAssets('v2', ['./assets/index-v2.js']);
    let currentHtml = v1Html;

    const sw = createSwHarness(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === PAGE_URL) {
        return new Response(currentHtml, { status: 200 });
      }
      if (url === `${SCOPE}assets/index-v1.js`) {
        return new Response('v1-js', { status: 200 });
      }
      if (url === `${SCOPE}assets/index-v2.js`) {
        return new Response('v2-js', { status: 200 });
      }
      return new Response('meta', { status: 200 });
    });

    await sw.dispatchInstall();
    sw.fetchMock.mockClear();
    currentHtml = v2Html;

    const { responded, responsePromise, waitUntilPromises } = sw.dispatchFetch(
      PAGE_URL,
      { mode: 'navigate' },
    );
    expect(responded).toBe(true);

    const response = await responsePromise;
    expect(await response?.text()).toBe(v2Html);
    expect(sw.fetchMock).toHaveBeenCalledWith(PAGE_URL, { cache: 'no-cache' });

    await Promise.all(waitUntilPromises);
  });

  it('serves cached page offline and on server error for ./, ./?x=1 and ./index.html', async () => {
    const v1Html = htmlWithAssets('v1', ['./assets/index-v1.js']);
    let mode: 'online' | 'offline' | 'error' = 'online';

    const sw = createSwHarness(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (mode === 'offline') {
        throw new Error('Offline');
      }
      if (mode === 'error') {
        return new Response('Server error', { status: 500 });
      }
      if (url === PAGE_URL) {
        return new Response(v1Html, { status: 200 });
      }
      return new Response('ok', { status: 200 });
    });

    await sw.dispatchInstall();

    // Offline for ./, ./?x=1, ./index.html
    mode = 'offline';
    for (const url of [PAGE_URL, `${PAGE_URL}?x=1`, INDEX_HTML_URL]) {
      const { responded, responsePromise, waitUntilPromises } =
        sw.dispatchFetch(url, { mode: 'navigate' });
      expect(responded).toBe(true);
      const response = await responsePromise;
      expect(await response?.text()).toBe(v1Html);
      await Promise.all(waitUntilPromises);
    }

    // Server 500 error also falls back to cached page
    mode = 'error';
    const errFetch = sw.dispatchFetch(PAGE_URL, { mode: 'navigate' });
    const errResponse = await errFetch.responsePromise;
    expect(errResponse?.status).toBe(200);
    expect(await errResponse?.text()).toBe(v1Html);
    await Promise.all(errFetch.waitUntilPromises);
  });

  it('falls back to cached page after 3s timeout and still updates cache when slow network resolves', async () => {
    vi.useFakeTimers();

    const v1Html = htmlWithAssets('v1', ['./assets/index-v1.js']);
    const v2Html = htmlWithAssets('v2', ['./assets/index-v2.js']);
    let slowPageDeferred: Deferred<Response> | null = null;

    const sw = createSwHarness(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === PAGE_URL && slowPageDeferred) {
        return slowPageDeferred.promise;
      }
      if (url === PAGE_URL) {
        return new Response(v1Html, { status: 200 });
      }
      if (url === `${SCOPE}assets/index-v1.js`) {
        return new Response('v1-js', { status: 200 });
      }
      if (url === `${SCOPE}assets/index-v2.js`) {
        return new Response('v2-js', { status: 200 });
      }
      return new Response('meta', { status: 200 });
    });

    await sw.dispatchInstall();

    slowPageDeferred = createDeferred<Response>();
    const { responsePromise, waitUntilPromises } = sw.dispatchFetch(PAGE_URL, {
      mode: 'navigate',
    });

    let resolvedEarly = false;
    void responsePromise?.then(() => {
      resolvedEarly = true;
    });

    await vi.advanceTimersByTimeAsync(2999);
    expect(resolvedEarly).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    const timedOutResponse = await responsePromise;
    expect(await timedOutResponse?.text()).toBe(v1Html);

    // Slow network finally responds after 3 seconds with v2
    slowPageDeferred.resolve(new Response(v2Html, { status: 200 }));
    await Promise.all(waitUntilPromises);

    const cache = await sw.caches.open('menu-v1');
    expect(await (await cache.match(PAGE_URL))?.text()).toBe(v2Html);
    expect(await (await cache.match(`${SCOPE}assets/index-v2.js`))?.text()).toBe(
      'v2-js',
    );
    expect(await cache.match(`${SCOPE}assets/index-v1.js`)).toBeUndefined();
  });

  it('waits for network beyond 3s when no page is cached and returns its response or error', async () => {
    vi.useFakeTimers();

    const slowOk = createDeferred<Response>();
    const swOk = createSwHarness(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === PAGE_URL) {
        return slowOk.promise;
      }
      return new Response('ok', { status: 200 });
    });

    const first = swOk.dispatchFetch(PAGE_URL, { mode: 'navigate' });
    let settled = false;
    void first.responsePromise?.then(() => {
      settled = true;
    });

    await vi.advanceTimersByTimeAsync(5000);
    expect(settled).toBe(false);

    const v1Html = htmlWithAssets('v1', ['./assets/index-v1.js']);
    slowOk.resolve(new Response(v1Html, { status: 200 }));
    const okRes = await first.responsePromise;
    expect(await okRes?.text()).toBe(v1Html);
    await Promise.all(first.waitUntilPromises);

    // Non-ok response returned when nothing cached
    const sw500 = createSwHarness(
      async () => new Response('Unavailable', { status: 503 }),
    );
    const res500 = await sw500.dispatchFetch(PAGE_URL).responsePromise;
    expect(res500?.status).toBe(503);

    // Network rejection propagated when nothing cached
    const swFail = createSwHarness(async () => {
      throw new Error('No connection');
    });
    const failed = swFail.dispatchFetch(PAGE_URL);
    await expect(failed.responsePromise).rejects.toThrow('No connection');
    await Promise.all(failed.waitUntilPromises);
  });

  it('updates cache in order: missing assets first, then page, then removes old assets', async () => {
    const v1Html = htmlWithAssets('v1', [
      './assets/app-v1.js',
      './assets/shared.css',
    ]);
    const v2Html = htmlWithAssets('v2', [
      './assets/app-v2.js',
      './assets/shared.css',
    ]);
    let pageHtml = v1Html;

    const sw = createSwHarness(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === PAGE_URL) {
        return new Response(pageHtml, { status: 200 });
      }
      return new Response(`body:${url}`, { status: 200 });
    });

    await sw.dispatchInstall();
    const cache = await sw.caches.open('menu-v1');
    cache.ops.length = 0;
    sw.fetchMock.mockClear();

    pageHtml = v2Html;
    const { responsePromise, waitUntilPromises } = sw.dispatchFetch(PAGE_URL, {
      mode: 'navigate',
    });
    expect(await (await responsePromise)?.text()).toBe(v2Html);
    await Promise.all(waitUntilPromises);

    // shared.css was already cached, so it should NOT be fetched again
    const fetchedUrls = sw.fetchMock.mock.calls.map(([input]) =>
      typeof input === 'string' ? input : input.toString(),
    );
    expect(fetchedUrls).toContain(`${SCOPE}assets/app-v2.js`);
    expect(fetchedUrls).not.toContain(`${SCOPE}assets/shared.css`);

    // Order: put app-v2.js -> put page -> delete app-v1.js
    expect(cache.ops).toEqual([
      { type: 'put', url: `${SCOPE}assets/app-v2.js` },
      { type: 'put', url: PAGE_URL },
      { type: 'delete', url: `${SCOPE}assets/app-v1.js` },
    ]);

    // Shared CSS, manifest and icons remain untouched
    expect(await cache.match(`${SCOPE}assets/shared.css`)).toBeDefined();
    for (const metaUrl of META_URLS) {
      expect(await cache.match(metaUrl)).toBeDefined();
    }
  });

  it('keeps the entire previous version when background update fails to fetch a new asset', async () => {
    const v1Html = htmlWithAssets('v1', [
      './assets/app-v1.js',
      './assets/style-v1.css',
    ]);
    const v2Html = htmlWithAssets('v2', [
      './assets/app-v2.js',
      './assets/style-v2.css',
    ]);
    let pageHtml = v1Html;

    const sw = createSwHarness(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === PAGE_URL) {
        return new Response(pageHtml, { status: 200 });
      }
      if (url === `${SCOPE}assets/style-v2.css`) {
        return new Response('Missing', { status: 404 });
      }
      return new Response(`body:${url}`, { status: 200 });
    });

    await sw.dispatchInstall();

    pageHtml = v2Html;
    const { responsePromise, waitUntilPromises } = sw.dispatchFetch(PAGE_URL, {
      mode: 'navigate',
    });
    expect(await (await responsePromise)?.text()).toBe(v2Html);
    await Promise.all(waitUntilPromises);

    // Entire v1 version stays intact in cache
    const cache = await sw.caches.open('menu-v1');
    expect(await (await cache.match(PAGE_URL))?.text()).toBe(v1Html);
    expect(await cache.match(`${SCOPE}assets/app-v1.js`)).toBeDefined();
    expect(await cache.match(`${SCOPE}assets/style-v1.css`)).toBeDefined();
    expect(await cache.match(`${SCOPE}assets/app-v2.js`)).toBeUndefined();
    expect(await cache.match(`${SCOPE}assets/style-v2.css`)).toBeUndefined();
  });

  it('serializes concurrent page updates so cached page always has all of its assets', async () => {
    const v1Html = htmlWithAssets('v1', ['./assets/app-v1.js']);
    const v2Html = htmlWithAssets('v2', ['./assets/app-v2.js']);
    const v3Html = htmlWithAssets('v3', ['./assets/app-v3.js']);

    const v2AssetDeferred = createDeferred<Response>();
    const v3AssetDeferred = createDeferred<Response>();
    let nextPageHtml = v1Html;

    const sw = createSwHarness(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === PAGE_URL) {
        return new Response(nextPageHtml, { status: 200 });
      }
      if (url === `${SCOPE}assets/app-v2.js`) {
        return v2AssetDeferred.promise;
      }
      if (url === `${SCOPE}assets/app-v3.js`) {
        return v3AssetDeferred.promise;
      }
      return new Response(`body:${url}`, { status: 200 });
    });

    await sw.dispatchInstall();

    // Start two concurrent page fetches for v2 and v3
    nextPageHtml = v2Html;
    const fetchV2 = sw.dispatchFetch(PAGE_URL, { mode: 'navigate' });
    await fetchV2.responsePromise;

    nextPageHtml = v3Html;
    const fetchV3 = sw.dispatchFetch(PAGE_URL, { mode: 'navigate' });
    await fetchV3.responsePromise;

    // Resolve v3 asset first, then v2 asset (out of order!)
    v3AssetDeferred.resolve(new Response('v3-js', { status: 200 }));
    v2AssetDeferred.resolve(new Response('v2-js', { status: 200 }));

    await Promise.all([
      ...fetchV2.waitUntilPromises,
      ...fetchV3.waitUntilPromises,
    ]);

    const cache = await sw.caches.open('menu-v1');
    const cachedHtml = await (await cache.match(PAGE_URL))?.text();
    expect(cachedHtml).toBe(v3Html);
    expect(await (await cache.match(`${SCOPE}assets/app-v3.js`))?.text()).toBe(
      'v3-js',
    );
    expect(await cache.match(`${SCOPE}assets/app-v2.js`)).toBeUndefined();
    expect(await cache.match(`${SCOPE}assets/app-v1.js`)).toBeUndefined();
  });

  it('serves assets cache-first and manifest/icons network-first with cache fallback', async () => {
    const v1Html = htmlWithAssets('v1', ['./assets/app-v1.js']);
    let mode: 'online' | 'offline' | 'error' = 'online';
    let manifestBody = '{"name":"Menu v1"}';

    const sw = createSwHarness(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (mode === 'offline') {
        throw new Error('Offline');
      }
      if (mode === 'error') {
        return new Response('Server error', { status: 500 });
      }
      if (url === PAGE_URL) {
        return new Response(v1Html, { status: 200 });
      }
      if (url === `${SCOPE}manifest.webmanifest`) {
        return new Response(manifestBody, { status: 200 });
      }
      if (url === `${SCOPE}assets/missing.js`) {
        return new Response('Not found', { status: 404 });
      }
      return new Response(`net:${url}`, { status: 200 });
    });

    await sw.dispatchInstall();
    sw.fetchMock.mockClear();

    // Cached asset: served from cache without hitting fetch
    const assetCached = await sw.dispatchFetch(`${SCOPE}assets/app-v1.js`)
      .responsePromise;
    expect(await assetCached?.text()).toBe(`net:${SCOPE}assets/app-v1.js`);
    expect(sw.fetchMock).not.toHaveBeenCalled();

    // Uncached asset: fetched from network and stored in cache
    const assetUncached = await sw.dispatchFetch(`${SCOPE}assets/extra.js`)
      .responsePromise;
    expect(await assetUncached?.text()).toBe(`net:${SCOPE}assets/extra.js`);
    expect(sw.fetchMock).toHaveBeenCalledTimes(1);

    sw.fetchMock.mockClear();
    const assetNowCached = await sw.dispatchFetch(`${SCOPE}assets/extra.js`)
      .responsePromise;
    expect(await assetNowCached?.text()).toBe(`net:${SCOPE}assets/extra.js`);
    expect(sw.fetchMock).not.toHaveBeenCalled();

    // Missing asset (404): returned but not cached
    const missingAsset = await sw.dispatchFetch(`${SCOPE}assets/missing.js`)
      .responsePromise;
    expect(missingAsset?.status).toBe(404);
    const cache = await sw.caches.open('menu-v1');
    expect(await cache.match(`${SCOPE}assets/missing.js`)).toBeUndefined();

    // Manifest online: network first and updates cache
    manifestBody = '{"name":"Menu v2"}';
    const manifestOnline = await sw.dispatchFetch(
      `${SCOPE}manifest.webmanifest`,
    ).responsePromise;
    expect(await manifestOnline?.text()).toBe('{"name":"Menu v2"}');

    // Manifest on server error: falls back to cached v2
    mode = 'error';
    const manifestOnError = await sw.dispatchFetch(
      `${SCOPE}manifest.webmanifest`,
    ).responsePromise;
    expect(manifestOnError?.status).toBe(200);
    expect(await manifestOnError?.text()).toBe('{"name":"Menu v2"}');

    // Manifest & icon offline: fallback to cache (gets updated manifest v2!)
    mode = 'offline';
    const manifestOffline = await sw.dispatchFetch(
      `${SCOPE}manifest.webmanifest`,
    ).responsePromise;
    expect(await manifestOffline?.text()).toBe('{"name":"Menu v2"}');

    const iconOffline = await sw.dispatchFetch(`${SCOPE}icon.svg`)
      .responsePromise;
    expect(await iconOffline?.text()).toBe(`net:${SCOPE}icon.svg`);
  });

  it('ignores non-GET, cross-origin, out-of-scope and sw.js requests without calling respondWith', async () => {
    const sw = createSwHarness(async () => new Response('ok', { status: 200 }));

    const ignoredCases: Array<{ url: string; method?: string }> = [
      { url: PAGE_URL, method: 'POST' },
      { url: `${SCOPE}assets/app-v1.js`, method: 'HEAD' },
      { url: 'https://other.example/Menu/' },
      { url: 'https://kokkerstar.github.io/' },
      { url: 'https://kokkerstar.github.io/other/' },
      { url: 'https://kokkerstar.github.io/Menu2/' },
      { url: `${SCOPE}sw.js` },
    ];

    for (const testCase of ignoredCases) {
      const result = sw.dispatchFetch(testCase.url, {
        method: testCase.method,
      });
      expect(result.responded, `Expected ignore for ${testCase.method ?? 'GET'} ${testCase.url}`).toBe(false);
      expect(result.waitUntilPromises).toHaveLength(0);
    }
  });

  it('never references localStorage', () => {
    expect(swSource).not.toMatch(/\blocalStorage\b/);
  });
});
