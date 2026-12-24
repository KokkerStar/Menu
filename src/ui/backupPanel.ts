const READ_ERROR_MESSAGE = 'Nie udało się odczytać pliku.';

export type BackupPanelHandlers = {
  onExport: () => void;
  onImport: (text: string) => string | null;
};

export type BackupPanelHandle = {
  clearStatus: () => void;
};

function readFileText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
        return;
      }
      reject(new Error('Invalid file reader result'));
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error('File read error'));
    };
    reader.readAsText(file);
  });
}

export function renderBackupPanel(
  container: HTMLElement,
  handlers: BackupPanelHandlers,
): BackupPanelHandle {
  const heading = document.createElement('h3');
  heading.className = 'backup-heading';
  heading.textContent = 'Kopia zapasowa';

  const description = document.createElement('p');
  description.className = 'backup-description';
  description.textContent =
    'Kopia obejmuje dania, „Mam w domu”, listę zakupów, plan tygodnia i słownik produktów.';

  const actions = document.createElement('div');
  actions.className = 'backup-actions';

  const exportButton = document.createElement('button');
  exportButton.className = 'backup-button backup-export';
  exportButton.type = 'button';
  exportButton.textContent = 'Pobierz kopię';

  const importButton = document.createElement('button');
  importButton.className = 'backup-button';
  importButton.type = 'button';
  importButton.textContent = 'Wczytaj kopię';

  const fileInput = document.createElement('input');
  fileInput.className = 'backup-file-input';
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.hidden = true;

  actions.append(exportButton, importButton, fileInput);

  const status = document.createElement('p');
  status.className = 'backup-status';
  status.setAttribute('role', 'status');
  status.hidden = true;

  const setStatus = (message: string | null) => {
    if (message === null) {
      status.textContent = '';
      status.hidden = true;
      return;
    }

    status.textContent = message;
    status.hidden = false;
  };

  const clearStatus = (): void => {
    setStatus(null);
  };

  exportButton.addEventListener('click', () => {
    handlers.onExport();
  });

  importButton.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) {
      fileInput.value = '';
      return;
    }

    void (async () => {
      let text: string;
      try {
        text = await readFileText(file);
      } catch {
        setStatus(READ_ERROR_MESSAGE);
        return;
      } finally {
        fileInput.value = '';
      }

      const message = handlers.onImport(text);
      setStatus(message);
    })();
  });

  container.replaceChildren(heading, description, actions, status);

  return { clearStatus };
}
