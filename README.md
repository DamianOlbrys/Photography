# Atlas aparatów

Projekt publicznego katalogu sześciu historycznych aparatów. React + TypeScript + Vite; wdrożony jako Cloudflare Worker obsługujący wyłącznie zasoby statyczne, z fallbackiem SPA.

Strona: [Atlas aparatów](https://atlas-aparatow.damianolbrys5.workers.dev).

Publiczny frontend korzysta ze statycznej kolekcji i asynchronicznej warstwy repozytorium. Model danych został zaproponowany po zgodzie właściciela projektu. Nie jest jeszcze schematem D1; przy późniejszym imporcie należy zachować UUID, nazwy pól i enumy z `src/data/types.ts`.

## Praca lokalna i publikacja

Wymagany Node.js 22.12+ lub 24 LTS.

```sh
npm ci
npm run dev
npm run typecheck
npm run build
npm run preview
```

Po zalogowaniu na właściwe konto Cloudflare:

```sh
npx wrangler login
npx wrangler whoami
npm run deploy
```

Konfiguracja `wrangler.jsonc` wskazuje `dist` i `single-page-application`. Nie ma skryptu Workera, powiązań D1/R2, migracji, Hono ani `/api/*`. Te elementy należą do późniejszego etapu.

Jeżeli środowisko Windows korzysta z systemowego urzędu certyfikacji, można uruchomić Node.js z `NODE_OPTIONS=--use-system-ca`. Nie należy wyłączać weryfikacji TLS.

## Dodawanie i edycja aparatów

Rekordy edytuje się w `src/data/cameras.ts`: osobno w tablicach `cameras`, `specifications` i `sources`. Dla nowego aparatu utwórz stały UUID oraz unikatowy slug; `camera_id` specyfikacji i źródeł musi wskazywać `camera.id`. Nazwy pól i enumy są zadeklarowane w `src/data/types.ts`. Nieznane parametry wpisuj jako `null` i opisz w `CONTENT_NOTES.md`.

Zdjęcia dodaj do `public/images/cameras/{slug}/` lokalnym skryptem poniżej. Następnie uzupełnij `research/media-manifest.json` o wymiary, kolor, autora, licencję i URL strony Commons. Uruchom `node scripts/sync-media.mjs`, aby odtworzyć typowany `src/data/photos.ts`. Każde zdjęcie ma stabilny identyfikator wyliczony z pozycji; nie zmieniaj pozycji opublikowanego zdjęcia bez planu migracji. Wpisy `kind: sample` dodawaj tylko po potwierdzeniu modelu w źródle. Komponenty powinny korzystać wyłącznie z `src/data/repository.ts`.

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

Po każdym z trzech etapów uruchom `npm run typecheck` i `npm run build`. Przed publikacją sprawdź sześć modeli w katalogu, osi czasu i szczegółach, oba motywy na telefonie i komputerze oraz Lighthouse mobile na stronie szczegółowej (performance ≥90, accessibility ≥95). Worker publikuje wyłącznie zasoby statyczne z fallbackiem SPA.
