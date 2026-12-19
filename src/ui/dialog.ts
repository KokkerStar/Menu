export type DialogOptions = {
  id: string;
  title: string;
  initialFocus?: string;
};

export type DialogInstance = {
  element: HTMLDialogElement;
  body: HTMLElement;
  open: () => void;
  close: () => void;
};

export function createDialog(options: DialogOptions): DialogInstance {
  const element = document.createElement('dialog');
  element.id = options.id;
  element.className = 'app-dialog';

  const surface = document.createElement('div');
  surface.className = 'app-dialog-surface';

  const header = document.createElement('div');
  header.className = 'app-dialog-header';

  const titleId = `${options.id}-title`;
  const heading = document.createElement('h2');
  heading.id = titleId;
  heading.className = 'app-dialog-title';
  heading.textContent = options.title;

  element.setAttribute('aria-labelledby', titleId);

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'app-dialog-close';
  closeButton.setAttribute('aria-label', 'Zamknij');
  closeButton.textContent = '✕';

  const body = document.createElement('div');
  body.className = 'app-dialog-body';

  header.append(heading, closeButton);
  surface.append(header, body);
  element.append(surface);

  let pressedOnBackdrop = false;
  let releasedOnBackdrop = false;

  const close = (): void => {
    pressedOnBackdrop = false;
    releasedOnBackdrop = false;
    if (element.open) {
      element.close();
    }
  };

  const open = (): void => {
    pressedOnBackdrop = false;
    releasedOnBackdrop = false;
    if (!element.open) {
      element.showModal();
    }
    if (options.initialFocus) {
      body.querySelector<HTMLElement>(options.initialFocus)?.focus();
    }
  };

  closeButton.addEventListener('click', close);

  const handlePressStart = (event: Event): void => {
    pressedOnBackdrop = event.target === element;
    releasedOnBackdrop = pressedOnBackdrop;
  };

  const handlePressEnd = (event: Event): void => {
    releasedOnBackdrop = event.target === element;
  };

  element.addEventListener('pointerdown', handlePressStart);
  element.addEventListener('mousedown', handlePressStart);
  element.addEventListener('pointerup', handlePressEnd);
  element.addEventListener('mouseup', handlePressEnd);

  element.addEventListener('click', (event) => {
    const shouldClose =
      event.target === element && pressedOnBackdrop && releasedOnBackdrop;
    pressedOnBackdrop = false;
    releasedOnBackdrop = false;
    if (shouldClose) {
      close();
    }
  });

  element.addEventListener('close', () => {
    pressedOnBackdrop = false;
    releasedOnBackdrop = false;
  });

  return {
    element,
    body,
    open,
    close,
  };
}
