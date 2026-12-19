const CACHE_PREFIX = 'menu-';
const CACHE_NAME = 'menu-v1';
const NETWORK_TIMEOUT_MS = 3000;
const SHELL_META_PATHS = [
  './manifest.webmanifest',
  './icon.svg',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
];

let pageUpdateChain = Promise.resolve();

function toUrl(input, base) {
  try {
    return base ? new URL(input, base) : new URL(input);
  } catch {
    return null;
  }
}

function getScopeUrl() {
  const raw =
    self.registration && self.registration.scope
      ? self.registration.scope
      : self.location.href;
  const url = new URL(raw);
  if (!url.pathname.endsWith('/')) {
    url.pathname += '/';
  }
  url.search = '';
  url.hash = '';
  return url;
}

function extractAssetUrls(html, scopeUrl) {
  const assetsPathname = new URL('./assets/', scopeUrl).pathname;
  const cleaned = html.replace(/<!--[\s\S]*?-->/g, '');
  const attrPattern =
    /\b(?:src|href)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/gi;
  const urls = new Set();

  let match = attrPattern.exec(cleaned);
  while (match !== null) {
    const raw = match[1] || match[2] || match[3];
    if (raw) {
      const resolved = toUrl(raw, scopeUrl);
      if (
        resolved &&
        resolved.origin === scopeUrl.origin &&
        resolved.pathname.startsWith(assetsPathname) &&
        resolved.pathname.length > assetsPathname.length
      ) {
        resolved.hash = '';
        urls.add(resolved.href);
      }
    }
    match = attrPattern.exec(cleaned);
  }

  return Array.from(urls);
}

async function fetchOk(url, init) {
  const response = init ? await fetch(url, init) : await fetch(url);
  if (!response || !response.ok) {
    throw new Error(
      `Failed to fetch ${url}: ${response ? response.status : 'no response'}`,
    );
  }
  return response;
}

async function deleteStaleAssets(cache, scopeUrl, keepAssetUrls) {
  const assetsPathname = new URL('./assets/', scopeUrl).pathname;
  const cachedRequests = await cache.keys();

  await Promise.all(
    cachedRequests
      .filter((req) => {
        const rawUrl = typeof req === 'string' ? req : req.url;
        const url = toUrl(rawUrl);
        if (!url) {
          return false;
        }
        url.hash = '';
        return (
          url.origin === scopeUrl.origin &&
          url.pathname.startsWith(assetsPathname) &&
          !keepAssetUrls.has(url.href)
        );
      })
      .map((req) => cache.delete(req)),
  );
}

async function performPageUpdate(pageResponse, scopeUrl) {
  const pageUrl = scopeUrl.href;
  const html = await pageResponse.clone().text();
  const assetUrls = extractAssetUrls(html, scopeUrl);
  const cache = await caches.open(CACHE_NAME);

  const missingAssetUrls = [];
  for (const assetUrl of assetUrls) {
    const cached = await cache.match(assetUrl);
    if (!cached) {
      missingAssetUrls.push(assetUrl);
    }
  }

  const fetchedAssets = await Promise.all(
    missingAssetUrls.map(async (url) => [url, await fetchOk(url)]),
  );

  for (const [url, response] of fetchedAssets) {
    await cache.put(url, response);
  }
  await cache.put(pageUrl, pageResponse);
  await deleteStaleAssets(cache, scopeUrl, new Set(assetUrls));
}

function enqueuePageUpdate(pageResponse, scopeUrl) {
  const run = () => performPageUpdate(pageResponse, scopeUrl);
  const next = pageUpdateChain.then(run, run);
  pageUpdateChain = next.catch(() => undefined);
  return next;
}

async function handleInstall() {
  const scopeUrl = getScopeUrl();
  const pageUrl = scopeUrl.href;
  const pageResponse = await fetchOk(pageUrl, { cache: 'no-cache' });
  const html = await pageResponse.clone().text();
  const assetUrls = extractAssetUrls(html, scopeUrl);
  const metaUrls = SHELL_META_PATHS.map((path) => new URL(path, scopeUrl).href);

  const [assetEntries, metaEntries] = await Promise.all([
    Promise.all(assetUrls.map(async (url) => [url, await fetchOk(url)])),
    Promise.all(
      metaUrls.map(async (url) => [
        url,
        await fetchOk(url, { cache: 'no-cache' }),
      ]),
    ),
  ]);

  const cache = await caches.open(CACHE_NAME);
  for (const [url, response] of assetEntries) {
    await cache.put(url, response);
  }
  for (const [url, response] of metaEntries) {
    await cache.put(url, response);
  }
  await cache.put(pageUrl, pageResponse);
  await deleteStaleAssets(cache, scopeUrl, new Set(assetUrls));
  await self.skipWaiting();
}

async function handleActivate() {
  const keys = await caches.keys();
  await Promise.all(
    keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map((key) => caches.delete(key)),
  );
  await self.clients.claim();
}

async function resolvePageResponse(networkPromise, pageUrl) {
  const cache = await caches.open(CACHE_NAME);
  const cachedPage = await cache.match(pageUrl);

  if (!cachedPage) {
    return networkPromise;
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (response) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timeoutId);
      resolve(response);
    };

    const timeoutId = setTimeout(() => {
      finish(cachedPage);
    }, NETWORK_TIMEOUT_MS);

    networkPromise.then(
      (response) => {
        if (response && response.ok) {
          finish(response);
        } else {
          finish(cachedPage);
        }
      },
      () => {
        finish(cachedPage);
      },
    );
  });
}

async function handleAssetRequest(requestUrl) {
  const cacheKey = new URL(requestUrl.href);
  cacheKey.hash = '';
  const key = cacheKey.href;

  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(key);
  if (cached) {
    return cached;
  }

  const networkResponse = await fetch(key);
  if (networkResponse && networkResponse.ok) {
    await cache.put(key, networkResponse.clone());
  }
  return networkResponse;
}

async function handleMetaRequest(requestUrl, scopeUrl) {
  const cache = await caches.open(CACHE_NAME);
  const cacheKey = new URL(requestUrl.pathname, scopeUrl).href;
  const fetchUrl = new URL(requestUrl.href);
  fetchUrl.hash = '';

  try {
    const networkResponse = await fetch(fetchUrl.href, { cache: 'no-cache' });
    if (networkResponse && networkResponse.ok) {
      await cache.put(cacheKey, networkResponse.clone());
      return networkResponse;
    }
    const cached = await cache.match(cacheKey);
    return cached || networkResponse;
  } catch (error) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      return cached;
    }
    throw error;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(handleInstall());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(handleActivate());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (!request || request.method !== 'GET') {
    return;
  }

  const requestUrl = toUrl(request.url);
  if (!requestUrl) {
    return;
  }

  const scopeUrl = getScopeUrl();
  if (
    requestUrl.origin !== scopeUrl.origin ||
    !requestUrl.pathname.startsWith(scopeUrl.pathname)
  ) {
    return;
  }

  const indexPathname = new URL('./index.html', scopeUrl).pathname;
  if (
    requestUrl.pathname === scopeUrl.pathname ||
    requestUrl.pathname === indexPathname
  ) {
    const pageUrl = scopeUrl.href;
    const fetchUrl = new URL(requestUrl.href);
    fetchUrl.hash = '';
    const networkPromise = fetch(fetchUrl.href, { cache: 'no-cache' });

    const backgroundUpdate = networkPromise
      .then((response) => {
        if (!response || !response.ok) {
          return undefined;
        }
        return enqueuePageUpdate(response.clone(), scopeUrl);
      })
      .catch(() => undefined);

    event.waitUntil(backgroundUpdate);
    event.respondWith(resolvePageResponse(networkPromise, pageUrl));
    return;
  }

  const assetsPathname = new URL('./assets/', scopeUrl).pathname;
  if (
    requestUrl.pathname.startsWith(assetsPathname) &&
    requestUrl.pathname.length > assetsPathname.length
  ) {
    event.respondWith(handleAssetRequest(requestUrl));
    return;
  }

  const metaPathnames = new Set(
    SHELL_META_PATHS.map((path) => new URL(path, scopeUrl).pathname),
  );
  if (metaPathnames.has(requestUrl.pathname)) {
    event.respondWith(handleMetaRequest(requestUrl, scopeUrl));
  }
});
