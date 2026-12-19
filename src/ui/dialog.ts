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

const openDialogStack: DialogInstance[] = [];
let keydownAttached = false;

function pruneClosedDialogs(): void {
  for (let i = openDialogStack.length - 1; i >= 0; i -= 1) {
    const entry = openDialogStack[i];
    if (!entry.element.open || !entry.element.isConnected) {
      openDialogStack.splice(i, 1);
    }
  }
  if (openDialogStack.length === 0 && keydownAttached) {
    document.removeEventListener('keydown', handleDocumentKeyDown);
    keydownAttached = false;
  }
}

function handleDocumentKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || event.defaultPrevented) {
    return;
  }
  pruneClosedDialogs();
  const top = openDialogStack[openDialogStack.length - 1];
  if (!top) {
    return;
  }
  event.preventDefault();
  top.close();
}

function registerOpenDialog(instance: DialogInstance): void {
  pruneClosedDialogs();
  const existingIndex = openDialogStack.indexOf(instance);
  if (existingIndex !== -1) {
    openDialogStack.splice(existingIndex, 1);
  }
  openDialogStack.push(instance);
  if (!keydownAttached) {
    document.addEventListener('keydown', handleDocumentKeyDown);
    keydownAttached = true;
  }
}

function unregisterOpenDialog(instance: DialogInstance): void {
  const existingIndex = openDialogStack.indexOf(instance);
  if (existingIndex !== -1) {
    openDialogStack.splice(existingIndex, 1);
  }
  pruneClosedDialogs();
}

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
    unregisterOpenDialog(instance);
  };

  const open = (): void => {
    pressedOnBackdrop = false;
    releasedOnBackdrop = false;
    if (!element.open) {
      element.showModal();
      registerOpenDialog(instance);
    } else if (!openDialogStack.includes(instance)) {
      registerOpenDialog(instance);
    }
    if (options.initialFocus) {
      body.querySelector<HTMLElement>(options.initialFocus)?.focus();
    }
  };

  const instance: DialogInstance = {
    element,
    body,
    open,
    close,
  };

  const isTopOpenDialog = (): boolean => {
    pruneClosedDialogs();
    return (
      openDialogStack.length > 0 &&
      openDialogStack[openDialogStack.length - 1] === instance
    );
  };

  closeButton.addEventListener('click', close);

  const handlePressStart = (event: Event): void => {
    pressedOnBackdrop = event.target === element && isTopOpenDialog();
    releasedOnBackdrop = pressedOnBackdrop;
  };

  const handlePressEnd = (event: Event): void => {
    releasedOnBackdrop = event.target === element && isTopOpenDialog();
  };

  element.addEventListener('pointerdown', handlePressStart);
  element.addEventListener('mousedown', handlePressStart);
  element.addEventListener('pointerup', handlePressEnd);
  element.addEventListener('mouseup', handlePressEnd);

  element.addEventListener('click', (event) => {
    const shouldClose =
      event.target === element &&
      pressedOnBackdrop &&
      releasedOnBackdrop &&
      isTopOpenDialog();
    pressedOnBackdrop = false;
    releasedOnBackdrop = false;
    if (shouldClose) {
      close();
    }
  });

  element.addEventListener('close', () => {
    if (element.open) {
      return;
    }
    pressedOnBackdrop = false;
    releasedOnBackdrop = false;
    unregisterOpenDialog(instance);
  });

  return instance;
}
