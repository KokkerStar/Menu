// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  registerServiceWorker,
  SERVICE_WORKER_URL,
} from './registerServiceWorker';

describe('registerServiceWorker', () => {
  it('registers ./sw.js on window load in production when supported', () => {
    const register = vi.fn().mockResolvedValue(undefined);
    const win = new EventTarget();

    registerServiceWorker({
      isProd: true,
      win: win as unknown as Window,
      doc: { readyState: 'interactive' },
      nav: {
        serviceWorker: {
          register,
        } as unknown as ServiceWorkerContainer,
      },
    });

    expect(register).not.toHaveBeenCalled();

    win.dispatchEvent(new Event('load'));
    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith(SERVICE_WORKER_URL);

    // Registered with { once: true } so a second load event does not re-register
    win.dispatchEvent(new Event('load'));
    expect(register).toHaveBeenCalledTimes(1);
  });

  it('registers ./sw.js immediately when document is already loaded', () => {
    const register = vi.fn().mockResolvedValue(undefined);
    const addEventListener = vi.fn();

    registerServiceWorker({
      isProd: true,
      win: { addEventListener },
      doc: { readyState: 'complete' },
      nav: {
        serviceWorker: {
          register,
        } as unknown as ServiceWorkerContainer,
      },
    });

    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith('./sw.js');
    expect(addEventListener).not.toHaveBeenCalled();
  });

  it('does nothing when browser does not support serviceWorker', () => {
    const addEventListener = vi.fn();

    expect(() =>
      registerServiceWorker({
        isProd: true,
        win: { addEventListener },
        doc: { readyState: 'complete' },
        nav: {},
      }),
    ).not.toThrow();

    expect(addEventListener).not.toHaveBeenCalled();
  });

  it('ignores asynchronous and synchronous registration errors', async () => {
    const rejectedRegister = vi
      .fn()
      .mockRejectedValue(new Error('Registration failed'));

    expect(() =>
      registerServiceWorker({
        isProd: true,
        doc: { readyState: 'complete' },
        nav: {
          serviceWorker: {
            register: rejectedRegister,
          } as unknown as ServiceWorkerContainer,
        },
      }),
    ).not.toThrow();

    await Promise.resolve();
    expect(rejectedRegister).toHaveBeenCalledTimes(1);

    const throwingRegister = vi.fn(() => {
      throw new Error('Sync failure');
    });

    expect(() =>
      registerServiceWorker({
        isProd: true,
        doc: { readyState: 'complete' },
        nav: {
          serviceWorker: {
            register: throwingRegister,
          } as unknown as ServiceWorkerContainer,
        },
      }),
    ).not.toThrow();
    expect(throwingRegister).toHaveBeenCalledTimes(1);
  });

  it('does not register outside production builds', () => {
    const register = vi.fn().mockResolvedValue(undefined);
    const addEventListener = vi.fn();

    registerServiceWorker({
      isProd: false,
      win: { addEventListener },
      doc: { readyState: 'complete' },
      nav: {
        serviceWorker: {
          register,
        } as unknown as ServiceWorkerContainer,
      },
    });

    expect(register).not.toHaveBeenCalled();
    expect(addEventListener).not.toHaveBeenCalled();

    // Default call in test environment (import.meta.env.PROD === false) also skips registration
    registerServiceWorker({
      win: { addEventListener },
      doc: { readyState: 'complete' },
      nav: {
        serviceWorker: {
          register,
        } as unknown as ServiceWorkerContainer,
      },
    });

    expect(register).not.toHaveBeenCalled();
    expect(addEventListener).not.toHaveBeenCalled();
  });
});
