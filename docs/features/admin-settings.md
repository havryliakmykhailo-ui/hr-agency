# Налаштування / адміністрування (Control)

## Навіщо

Центральний екран для системних налаштувань, QnA, аудиту, реєстраційних посилань тощо (залежно від наповнення `AdminPage`).

## Як працює

- `pages/admin/AdminPage.tsx` (реекспорт `pages/AdminPage.tsx`) відкривається з пункту **«Налаштування»** (`CONTROL`) у бічному меню для OWNER/COORDINATOR.
- Частина дій може змінювати `registrationLinks`, логи `auditLogs`, базу питань `qna`.

## Файли

- `pages/admin/AdminPage.tsx`, модулі: `BlacklistModule`, `AuditModule`, `AITemplatesModule`, `SettingsModule` (реекспорт: `pages/AdminPage.tsx`)
