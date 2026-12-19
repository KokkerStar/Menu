const previouslyFocused = new WeakMap<HTMLDialogElement, HTMLElement | null>();

export function installDialogPolyfill(): () => void {
  const proto = HTMLDialogElement.prototype;
  const originalShowModal = Object.getOwnPropertyDescriptor(proto, 'showModal');
  const originalClose = Object.getOwnPropertyDescriptor(proto, 'close');
  const originalOpen = Object.getOwnPropertyDescriptor(proto, 'open');

  if (!originalOpen) {
    Object.defineProperty(proto, 'open', {
      configurable: true,
      get(this: HTMLDialogElement): boolean {
        return this.hasAttribute('open');
      },
      set(this: HTMLDialogElement, value: boolean): void {
        if (value) {
          this.setAttribute('open', '');
        } else {
          this.removeAttribute('open');
        }
      },
    });
  }

  Object.defineProperty(proto, 'showModal', {
    configurable: true,
    writable: true,
    value: function showModal(this: HTMLDialogElement): void {
      if (this.hasAttribute('open')) {
        throw new DOMException(
          "Failed to execute 'showModal' on 'HTMLDialogElement': The element already has an 'open' attribute, and therefore cannot be opened modally.",
          'InvalidStateError',
        );
      }
      const active = document.activeElement;
      previouslyFocused.set(
        this,
        active instanceof HTMLElement ? active : null,
      );
      this.setAttribute('open', '');
    },
  });

  Object.defineProperty(proto, 'close', {
    configurable: true,
    writable: true,
    value: function close(this: HTMLDialogElement, returnValue?: string): void {
      if (!this.hasAttribute('open')) {
        return;
      }
      if (returnValue !== undefined) {
        this.returnValue = returnValue;
      }
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
      const previous = previouslyFocused.get(this);
      previouslyFocused.delete(this);
      if (previous && previous.isConnected) {
        previous.focus();
      }
    },
  });

  return () => {
    if (originalShowModal) {
      Object.defineProperty(proto, 'showModal', originalShowModal);
    } else {
      Reflect.deleteProperty(proto, 'showModal');
    }

    if (originalClose) {
      Object.defineProperty(proto, 'close', originalClose);
    } else {
      Reflect.deleteProperty(proto, 'close');
    }

    if (originalOpen) {
      Object.defineProperty(proto, 'open', originalOpen);
    } else {
      Reflect.deleteProperty(proto, 'open');
    }
  };
}
