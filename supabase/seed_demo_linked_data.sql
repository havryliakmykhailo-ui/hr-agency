-- Демо-дані: мінімум 5 зв’язаних рядків у ключових таблицях.
-- ВАЖЛИВО: id у public.users МАЮТЬ збігатися з id у auth.users (Supabase Auth), інакше вхід не знайде профіль.
-- Див. docs/SUPABASE_REAL_DATA.md — як створити паролі в Authentication і вирівняти UUID.

-- Фіксовані UUID (для посилань між таблицями)

-- --- Користувачі (5): власник, 2 координатори, 2 працівники
INSERT INTO public.users (
  id, name, email, role, status, "accessStatus", "hasPassword", theme, language,
  "factoryId", "coordinatorId"
) VALUES
  ('a1111111-1111-4111-8111-111111111101', 'Demo Owner', 'demo.owner@agency.test', 'OWNER', 'ACTIVE', 'ACTIVE', true, 'light', 'uk', NULL, NULL),
  ('a2222222-2222-4222-8222-222222222202', 'Demo Coord Alpha', 'demo.coord.alpha@agency.test', 'COORDINATOR', 'ACTIVE', 'ACTIVE', true, 'light', 'uk', NULL, NULL),
  ('a3333333-3333-4333-8333-333333333303', 'Demo Coord Beta', 'demo.coord.beta@agency.test', 'COORDINATOR', 'ACTIVE', 'ACTIVE', true, 'light', 'uk', NULL, NULL),
  ('a4444444-4444-4444-8444-444444444404', 'Demo Worker One', 'demo.worker1@agency.test', 'WORKER', 'ACTIVE', 'ACTIVE', true, 'light', 'uk',
   'f1111111-1111-4111-8111-111111111111', 'a2222222-2222-4222-8222-222222222202'),
  ('a5555555-5555-4555-8555-555555555505', 'Demo Worker Two', 'demo.worker2@agency.test', 'WORKER', 'ACTIVE', 'ACTIVE', true, 'light', 'uk',
   'f2222222-2222-4222-8222-222222222222', 'a2222222-2222-4222-8222-222222222202')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  email = EXCLUDED.email,
  role = EXCLUDED.role,
  status = EXCLUDED.status,
  "factoryId" = EXCLUDED."factoryId",
  "coordinatorId" = EXCLUDED."coordinatorId";

-- --- Заводи (5)
INSERT INTO public.factories (id, name, location, status, "coordinatorId", "coordinatorIds", contacts, positions)
VALUES
  ('f1111111-1111-4111-8111-111111111111', 'Skoda Line A', 'Mladá Boleslav', 'ACTIVE',
   'a2222222-2222-4222-8222-222222222202', ARRAY['a2222222-2222-4222-8222-222222222202']::uuid[], '[]'::jsonb, '[]'::jsonb),
  ('f2222222-2222-4222-8222-222222222222', 'Conti Hall B', 'Ostrava', 'ACTIVE',
   'a2222222-2222-4222-8222-222222222202', ARRAY['a2222222-2222-4222-8222-222222222202']::uuid[], '[]'::jsonb, '[]'::jsonb),
  ('f3333333-3333-4333-8333-333333333333', 'Bosch Site C', 'České Budějovice', 'DRAFT',
   'a3333333-3333-4333-8333-333333333303', ARRAY['a3333333-3333-4333-8333-333333333303']::uuid[], '[]'::jsonb, '[]'::jsonb),
  ('f4444444-4444-4444-8444-444444444444', 'Foxconn Line D', 'Pardubice', 'ACTIVE',
   'a3333333-3333-4333-8333-333333333303', ARRAY['a3333333-3333-4333-8333-333333333303','a2222222-2222-4222-8222-222222222202']::uuid[], '[]'::jsonb, '[]'::jsonb),
  ('f5555555-5555-4555-8555-555555555555', 'Hyundai Pack E', 'Nošovice', 'ACTIVE',
   'a2222222-2222-4222-8222-222222222202', ARRAY['a2222222-2222-4222-8222-222222222202']::uuid[], '[]'::jsonb, '[]'::jsonb)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  location = EXCLUDED.location,
  status = EXCLUDED.status,
  "coordinatorId" = EXCLUDED."coordinatorId",
  "coordinatorIds" = EXCLUDED."coordinatorIds";

-- --- Житло (5)
INSERT INTO public.housing (id, address, capacity, occupied, status, type, "pricePerMonth", "coordinatorId", amenities)
VALUES
  ('h1111111-1111-4111-8111-111111111111', 'Praha 9 — Hostivar dorm A', 40, 12, 'ACTIVE', 'Гуртожиток', 4500, 'a2222222-2222-4222-8222-222222222202', '[]'::jsonb),
  ('h2222222-2222-4222-8222-222222222222', 'Ostrava — Poruba flat B', 20, 8, 'ACTIVE', 'Квартира', 8000, 'a2222222-2222-4222-8222-222222222202', '[]'::jsonb),
  ('h3333333-3333-4333-8333-333333333333', 'Brno — Židenice house C', 15, 5, 'DRAFT', 'Будинок', 12000, 'a3333333-3333-4333-8333-333333333303', '[]'::jsonb),
  ('h4444444-4444-4444-8444-444444444444', 'Plzeň — Bory dorm D', 30, 10, 'ACTIVE', 'Гуртожиток', 4200, 'a3333333-3333-4333-8333-333333333303', '[]'::jsonb),
  ('h5555555-5555-4555-8555-555555555555', 'Liberec — centrum E', 25, 7, 'ACTIVE', 'Квартира', 9500, 'a2222222-2222-4222-8222-222222222202', '[]'::jsonb)
ON CONFLICT (id) DO UPDATE SET address = EXCLUDED.address, capacity = EXCLUDED.capacity;

-- --- Кімнати (5)
INSERT INTO public.rooms (id, "housingId", number, capacity, gender, amenities)
VALUES
  ('r1111111-1111-4111-8111-111111111111', 'h1111111-1111-4111-8111-111111111111', '101', 4, 'MALE', '[]'::jsonb),
  ('r2222222-2222-4222-8222-222222222222', 'h2222222-2222-4222-8222-222222222222', '2A', 3, 'FEMALE', '[]'::jsonb),
  ('r3333333-3333-4333-8333-333333333333', 'h3333333-3333-4333-8333-333333333333', 'Ground', 6, 'MIXED', '[]'::jsonb),
  ('r4444444-4444-4444-8444-444444444444', 'h4444444-4444-4444-8444-444444444444', '301', 4, 'MALE', '[]'::jsonb),
  ('r5555555-5555-4555-8555-555555555555', 'h5555555-5555-4555-8555-555555555555', '5', 2, 'FEMALE', '[]'::jsonb)
ON CONFLICT (id) DO UPDATE SET number = EXCLUDED.number;

-- --- Ліжка (5)
INSERT INTO public.beds (id, "roomId", number, status, price, "workerId")
VALUES
  ('bd111111-1111-4111-8111-111111111101', 'r1111111-1111-4111-8111-111111111111', 'A1', 'OCCUPIED', 3500, 'a4444444-4444-4444-8444-444444444404'),
  ('bd222222-2222-4222-8222-222222222202', 'r1111111-1111-4111-8111-111111111111', 'A2', 'FREE', 3500, NULL),
  ('bd333333-3333-4333-8333-333333333303', 'r2222222-2222-4222-8222-222222222222', 'B1', 'FREE', 4000, NULL),
  ('bd444444-4444-4444-8444-444444444404', 'r3333333-3333-4333-8333-333333333333', 'G1', 'FREE', 3200, NULL),
  ('bd555555-5555-4555-8555-555555555505', 'r4444444-4444-4444-8444-444444444444', 'C1', 'OCCUPIED', 3600, 'a5555555-5555-4555-8555-555555555505')
ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, "workerId" = EXCLUDED."workerId";

-- --- Чат-повідомлення (5)
INSERT INTO public.chat_messages (id, "senderId", "receiverId", text, "messageType", "readBy")
VALUES
  ('m1111111-1111-4111-8111-111111111111', 'a2222222-2222-4222-8222-222222222202', 'a1111111-1111-4111-8111-111111111101', 'Координатор → власник: звіт за тиждень', 'text', '{}'::uuid[]),
  ('m2222222-2222-4222-8222-222222222222', 'a1111111-1111-4111-8111-111111111101', 'a2222222-2222-4222-8222-222222222202', 'Власник: прийнято', 'text', '{}'::uuid[]),
  ('m3333333-3333-4333-8333-333333333333', 'a4444444-4444-4444-8444-444444444404', 'a2222222-2222-4222-8222-222222222202', 'Працівник → координатор: зміна графіку', 'text', '{}'::uuid[]),
  ('m4444444-4444-4444-8444-444444444444', 'a3333333-3333-4333-8333-333333333303', 'a1111111-1111-4111-8111-111111111101', 'Coord Beta → Owner: новий об’єкт', 'text', '{}'::uuid[]),
  ('m5555555-5555-4555-8555-555555555555', 'a5555555-5555-4555-8555-555555555505', 'a2222222-2222-4222-8222-222222222202', 'Worker Two: документи оновлено', 'text', '{}'::uuid[])
ON CONFLICT (id) DO UPDATE SET text = EXCLUDED.text;

-- --- Групи чатів (5)
INSERT INTO public.chat_groups (id, name, type, "participantIds", "createdBy")
VALUES
  ('g1111111-1111-4111-8111-111111111111', 'Skoda — зміни', 'INTERNAL', ARRAY['a2222222-2222-4222-8222-222222222202','a4444444-4444-4444-8444-444444444404']::uuid[], 'a2222222-2222-4222-8222-222222222202'),
  ('g2222222-2222-4222-8222-222222222222', 'Conti — HR', 'INTERNAL', ARRAY['a2222222-2222-4222-8222-222222222202','a5555555-5555-4555-8555-555555555505']::uuid[], 'a2222222-2222-4222-8222-222222222202'),
  ('g3333333-3333-4333-8333-333333333333', 'Bosch — нічна зміна', 'INTERNAL', ARRAY['a3333333-3333-4333-8333-333333333303']::uuid[], 'a3333333-3333-4333-8333-333333333303'),
  ('g4444444-4444-4444-8444-444444444444', 'Координація Praha', 'INTERNAL', ARRAY['a1111111-1111-4111-8111-111111111101','a2222222-2222-4222-8222-222222222202']::uuid[], 'a1111111-1111-4111-8111-111111111101'),
  ('g5555555-5555-4555-8555-555555555555', 'Liberec — житло', 'INTERNAL', ARRAY['a2222222-2222-4222-8222-222222222202','a5555555-5555-4555-8555-555555555505']::uuid[], 'a2222222-2222-4222-8222-222222222202')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- --- Посилання реєстрації (5)
INSERT INTO public.registration_links (id, token, "factoryId", "housingId", "maxUses", "currentUses", "createdBy", status, role, "isGlobal")
VALUES
  ('l1111111-1111-4111-8111-111111111111', 'tok-skoda-001', 'f1111111-1111-4111-8111-111111111111', NULL, 50, 2, 'a2222222-2222-4222-8222-222222222202', 'ACTIVE', 'WORKER', false),
  ('l2222222-2222-4222-8222-222222222222', 'tok-conti-002', 'f2222222-2222-4222-8222-222222222222', NULL, 30, 0, 'a2222222-2222-4222-8222-222222222202', 'ACTIVE', 'WORKER', false),
  ('l3333333-3333-4333-8333-333333333333', 'tok-bosch-003', 'f3333333-3333-4333-8333-333333333333', NULL, 20, 1, 'a3333333-3333-4333-8333-333333333303', 'ACTIVE', 'WORKER', false),
  ('l4444444-4444-4444-8444-444444444444', 'tok-fox-004', 'f4444444-4444-4444-8444-444444444444', NULL, 40, 0, 'a3333333-3333-4333-8333-333333333303', 'ACTIVE', 'WORKER', false),
  ('l5555555-5555-4555-8555-555555555555', 'tok-hyu-005', 'f5555555-5555-4555-8555-555555555555', NULL, 25, 0, 'a2222222-2222-4222-8222-222222222202', 'ACTIVE', 'WORKER', false)
ON CONFLICT (id) DO UPDATE SET "currentUses" = EXCLUDED."currentUses";

-- --- Задачі (5)
INSERT INTO public.tasks (id, "coordinatorId", title, description, priority, status, "workerId")
VALUES
  ('t1111111-1111-4111-8111-111111111111', 'a2222222-2222-4222-8222-222222222202', 'Перевірити графік Skoda', 'Щотижневий аудит', 'HIGH', 'OPEN', 'a4444444-4444-4444-8444-444444444404'),
  ('t2222222-2222-4222-8222-222222222222', 'a2222222-2222-4222-8222-222222222202', 'Оновити контакти Conti', NULL, 'MEDIUM', 'OPEN', NULL),
  ('t3333333-3333-4333-8333-333333333333', 'a3333333-3333-4333-8333-333333333303', 'Bosch: документи', NULL, 'LOW', 'OPEN', NULL),
  ('t4444444-4444-4444-8444-444444444444', 'a3333333-3333-4333-8333-333333333303', 'Foxconn: інвентаризація', NULL, 'MEDIUM', 'OPEN', 'a5555555-5555-4555-8555-555555555505'),
  ('t5555555-5555-4555-8555-555555555555', 'a2222222-2222-4222-8222-222222222202', 'Hyundai: зустріч', NULL, 'HIGH', 'OPEN', NULL)
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title;
