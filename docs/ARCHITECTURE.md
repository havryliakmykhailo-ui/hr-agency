# Архітектура Agency ERP

Короткий опис того, як зібраний клієнт, де живе стан і як він спілкується з Supabase.

## Діаграма: шари системи

```mermaid
flowchart TB
  subgraph Browser["Браузер (SPA, Vite + React)"]
    App["App.tsx\nмаршрутизація за роллю"]
    Store["StoreContext\nглобальний стан"]
    Pages["Сторінки / модулі\n(pages/*)"]
    SB["src/lib/supabase.ts\nклієнт Supabase"]
    App --> Store
    App --> Pages
    Store --> SB
    Pages --> Store
  end

  subgraph Supabase["Supabase"]
    Auth["Auth (GoTrue)"]
    PG["PostgreSQL\nтаблиці public.*"]
    RLS["RLS політики"]
    Trg["Тригери на auth.users\nнапр. invite → public.users"]
    RPC["RPC SECURITY DEFINER\nнапр. register_user_via_link"]
    Auth --> PG
    SB --> Auth
    SB --> PG
    PG --> RLS
    Trg --> PG
    RPC --> PG
  end
```

**Як це читати:** React малює UI. `StoreContext` тримає бізнес-дані (користувачі, заводи, чати тощо) і через `supabase` читає/пише таблиці. Авторизація йде через Auth; профіль користувача для додатку — у `public.users`. Тригери та RPC на бекенді гарантують узгодженість реєстрації та профілю.

## Діаграма: вхід (логін)

```mermaid
sequenceDiagram
  participant U as Користувач
  participant App as App.tsx / LoginForm
  participant A as Supabase Auth
  participant DB as public.users

  U->>App: email + пароль
  App->>A: signInWithPassword
  A-->>App: сесія JWT + auth.users.id
  App->>DB: SELECT * FROM users WHERE id = auth.uid()
  DB-->>App: профіль (роль, статуси)
  alt accessStatus = BLOCKED
    App-->>U: повідомлення про блок
  else OK
    App-->>U: головний екран за роллю
  end
```

**Важливо:** після успішного логіну додаток **обов’язково** завантажує рядок з `public.users` — без нього роль і бізнес-логіка невідомі.

## Діаграма: реєстрація за invite-посиланням

```mermaid
sequenceDiagram
  participant U as Користувач
  participant Reg as RegistrationScreen
  participant A as Supabase Auth
  participant RPC as register_user_via_link
  participant PG as public.users + registration_links

  U->>Reg: токен у URL, email, пароль
  Reg->>A: signUp (metadata: invite_token)
  Reg->>RPC: register_user_via_link(...)
  RPC->>PG: створити профіль, оновити лінк
  PG-->>Reg: OK / помилка
  Reg-->>U: успіх або текст помилки
```

Тригер на `INSERT` у `auth.users` може додатково створювати профіль, якщо в metadata є `invite_token`; RPC використовується як атомарний і зрозумілий для клієнта шлях.

## Діаграма: ініціалізація Store

```mermaid
flowchart LR
  Start([Монтування StoreProvider]) --> P["Promise.allSettled:\nusers, factories, housing,\nrooms, beds, chats,\napp_state, ..."]
  P --> M{DEMO mode?}
  M -->|VITE_DEMO_MODE=true\nі таблиці порожні| Seed["Підстановка SEED_* з constants"]
  M -->|інакше| Real["Лише дані з БД"]
  Seed --> UI[setState → UI]
  Real --> UI
```

Періодичний **debounced** upsert у `app_state` (для не-WORKER ролей) зберігає частину UI-стану в БД — деталі в `docs/features/global-state-store.md`.

## Де шукати код

| Що | Де |
|----|-----|
| Точка входу, логін, розкладка | `App.tsx` |
| Глобальний стан, завантаження таблиць | `contexts/StoreContext.tsx`, `contexts/store/*` |
| Типи сутностей | `types.ts` |
| Клієнт Supabase | `src/lib/supabase.ts` |
| Окремі екрани | `pages/*.tsx` |

Документація по кожному модулю — у каталозі `docs/features/`.
