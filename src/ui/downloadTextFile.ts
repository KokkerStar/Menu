// Opóźnienie zwolnienia adresu, bo pobieranie startuje asynchronicznie i w Safari natychmiastowe revoke może je przerwać.
const REVOKE_URL_DELAY_MS = 60_000;

export function downloadTextFile(fileName: string, text: string): void {
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.append(link);

  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, REVOKE_URL_DELAY_MS);
  }
}
