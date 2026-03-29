# Житло (Housing)

## Навіщо

Облік об’єктів житла, кімнат і ліжок, прив’язка працівників до місць проживання.

## Як працює

- `pages/HousingPage.tsx` використовує `housing`, `rooms`, `beds` зі store.
- Операції призначення ліжка тощо — через `useHousingActions` та пов’язані методи (`assignBed` тощо).

## Файли

- `pages/HousingPage.tsx`
- `contexts/store/useHousingActions.ts`
- `types.ts` — `Housing`, `HousingRoom`, `HousingBed`
