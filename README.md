# Atlas aparatów

Projekt publicznego katalogu sześciu historycznych aparatów. React + TypeScript + Vite; docelowe wdrożenie to Cloudflare Worker obsługujący wyłącznie zasoby statyczne, z fallbackiem SPA.

**Stan: przygotowanie projektu, nieukończona aplikacja.** Przed implementacją rekordów potrzebna jest sekcja „Data model” przywołana w zamówieniu. Nie zadeklarowano zastępczych nazw pól ani enumów. Nie wykonano publikacji ani utworzenia zdalnego repozytorium.

## Praca lokalna i publikacja

Wymagany Node.js 22.12+ lub 24 LTS.

```sh
npm ci
npm run dev
npm run typecheck
npm run build
npm run preview
```

Po ukończeniu implementacji i zalogowaniu na właściwe konto Cloudflare:

```sh
npx wrangler login
npx wrangler whoami
npm run deploy
```

Konfiguracja `wrangler.jsonc` wskazuje `dist` i `single-page-application`. Nie ma skryptu Workera, powiązań D1/R2, migracji, Hono ani `/api/*`. Te elementy należą do późniejszego etapu.

Jeżeli środowisko Windows korzysta z systemowego urzędu certyfikacji, można uruchomić Node.js z `NODE_OPTIONS=--use-system-ca`. Nie należy wyłączać weryfikacji TLS.

## Dodawanie i edycja aparatów

Ten rozdział zostanie uzupełniony po otrzymaniu modelu. Rekordy będą typowane, z niezmiennymi UUID i slugami. Komponenty będą korzystać z asynchronicznego repozytorium, a nie importować surowe dane. Nieznane wartości pozostaną `null`, a niepewności zostaną zapisane w `CONTENT_NOTES.md`.

## Zdjęcia i licencje

- Wyłącznie zdjęcia z Wikimedia Commons: domena publiczna, CC0, CC BY albo CC BY-SA. Niedozwolone NC/ND, zdjęcia prasowe i materiały produktowe producentów.
- Dla każdego zdjęcia należy zachować autora, dokładną wersję licencji, link do strony pliku Commons i informację o modyfikacji. Podpis musi być widoczny przy zdjęciu i w lightboksie; dotyczy to także miniaturek w katalogu i osi czasu.
- CC BY-SA wymaga zachowania odpowiedniej licencji dla przetworzonego zdjęcia. Licencja zdjęcia nie stanowi licencji kodu całej aplikacji.
- Zdjęcie musi przedstawiać właściwy model, nie tylko podobny aparat. Zdjęcie `sample` można dodać tylko przy jednoznacznym potwierdzeniu dokładnego modelu na stronie Commons.
- Oryginały do przetwarzania należy trzymać poza `public`. Wyniki: `public/images/cameras/{slug}/`.

```sh
node scripts/process-photo.mjs /sciezka/do/zdjecia.jpg nikon-f widok-przod
```

Narzędzie zapisuje WebP o szerokościach 2400 i 600 px, usuwa metadane EXIF oraz wypisuje rzeczywiste wymiary i kolor dominujący. Słabsze źródła są powiększane do wskazanej szerokości; należy opisać takie przypadki w notatkach, ponieważ nie zwiększa to szczegółowości zdjęcia. Jest to lokalne narzędzie, nie pipeline uploadu przyszłego panelu administracyjnego.

## Weryfikacja przed odbiorem

Po każdym z trzech etapów należy uruchomić typecheck i build. Odbiór wymaga sześciu modeli w katalogu, osi czasu i szczegółach, testu obu motywów na telefonie i komputerze oraz pomiaru Lighthouse mobile na stronie szczegółowej (performance ≥90, accessibility ≥95). Nie wykonano jeszcze tych pomiarów i nie ma deklaracji ich zaliczenia.
