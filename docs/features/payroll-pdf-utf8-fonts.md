## PDF виплатних відомостей: UTF-8 шрифт

### Проблема

Стандартний шрифт jsPDF (Helvetica) не підтримує чеські/українські літери з діакритикою — текст у PDF «ламається».

### Рішення

- У `public/fonts/` лежить **Noto Sans** (`NotoSans-Regular.ttf`), який покриває латиницю (у т.ч. č/ř/ě) і кирилицю.
- Перед генерацією PDF викликається `applyPdfUtf8Fonts(doc)` з `utils/jspdfUtf8Font.ts`: шрифт один раз завантажується з `BASE_URL`, додається в VFS jsPDF і підставляється в `doc.text` та `jspdf-autotable`.

### Де використовується

- `components/finance/PayrollCard.tsx` — «Výplatní páska»
- `utils/pdfUtils.ts` — `generatePayrollPDF` (україномовний варіант відомості)

### Примітка для деплою

Шлях до шрифту: ``${import.meta.env.BASE_URL}fonts/NotoSans-Regular.ttf`` — коректно працює і при кореневому хості, і при підшляху на Vite.
