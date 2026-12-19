export const SERVICE_WORKER_URL = './sw.js';

export interface RegisterServiceWorkerOptions {
  isProd?: boolean;
  win?: Pick<Window, 'addEventListener'>;
  doc?: Pick<Document, 'readyState'>;
  nav?: Partial<Pick<Navigator, 'serviceWorker'>>;
}

export function registerServiceWorker(
  options: RegisterServiceWorkerOptions = {},
): void {
  const isProd = options.isProd ?? import.meta.env.PROD;
  if (!isProd) {
    return;
  }

  const nav =
    options.nav ?? (typeof navigator !== 'undefined' ? navigator : undefined);
  const serviceWorker = nav?.serviceWorker;
  if (!serviceWorker || typeof serviceWorker.register !== 'function') {
    return;
  }

  const register = () => {
    try {
      void Promise.resolve(serviceWorker.register(SERVICE_WORKER_URL)).catch(
        () => undefined,
      );
    } catch {
      // Ignore registration failure so the app keeps working normally
    }
  };

  const doc =
    options.doc ?? (typeof document !== 'undefined' ? document : undefined);
  if (doc?.readyState === 'complete') {
    register();
    return;
  }

  const win = options.win ?? (typeof window !== 'undefined' ? window : undefined);
  win?.addEventListener('load', register, { once: true });
}
