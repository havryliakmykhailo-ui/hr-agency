const INGEST_URL = 'http://127.0.0.1:7611/ingest/9d08462b-c6fb-479d-a646-413bd18c1de3';

export function devIngest(payload: unknown) {
  if (!import.meta.env.DEV) return;
  try {
    fetch(INGEST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'e03451' },
      body: JSON.stringify(payload),
    }).catch(() => {});
  } catch {
    // ignore
  }
}

