## Gemini OCR (Vercel)

Цей проєкт використовує **Gemini API** для OCR/витягування структурованих даних з:

- **Документів працівника** (паспорт/віза/страхування тощо)
- **Табелів / “Pracovní list zaměstnance” / docházka** (для формування зарплатних відомостей)

### Чому це server-side

API ключ **не можна** викликати напряму з браузера — він буде витягнутий з bundle. Тому OCR робиться через Vercel serverless endpoint.

### Налаштування змінних середовища (Vercel)

- `GEMINI_API_KEY` (обов’язково)
- `GEMINI_MODEL` (опційно, за замовчуванням `gemini-1.5-flash`)

### Endpoint

- `POST /api/gemini-ocr`

Payload (JSON):

- `mode`: `document` або `timesheet`
- `dataUrl`: base64 Data URL файлу (PDF/PNG/JPG)
- `prompt`: правила витягування (ті, що залежать від заводу/типу документу)
- `runId`: технічний ідентифікатор для трасування

Відповідь:

- `{ ok: true, mode, runId, result: <JSON> }`

### Frontend інтеграція

- `utils/ocrClient.ts` містить `geminiOcr()` та `fileToDataUrl()`
- `pages/DocumentsPage.tsx` викликає OCR при завантаженні документу і записує `number/expiryDate/extractedFieldsJson`
- `pages/finance/PayrollContent.tsx` викликає OCR для timesheet-файлу і формує `PayrollBatch` без симуляцій

### Важливо

- OCR повертає **null + missingFields**, якщо даних немає (не вигадує).
- Будь-які “бонуси”/правила мають бути в `prompt` для конкретного заводу (щоб не змішувати заводи).

