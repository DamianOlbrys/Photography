# Atlas aparatów

[Strona publiczna](https://atlas-aparatow.damianolbrys5.workers.dev) · [Panel administratora](https://atlas-aparatow.damianolbrys5.workers.dev/admin)

## Publikacja i edycja

W prawym górnym rogu wybierz **Admin** (na małym ekranie ikona kłódki). Wklej prywatny klucz dostępu. Sesja trwa do 12 godzin. Po zakończeniu pracy na wspólnym komputerze wybierz **Wyloguj się**.

1. Kliknij **Dodaj aparat** lub ołówek obok istniejącego modelu.
2. Uzupełnij markę, model, kraj i historię. Nazwa aparatu na stronie powstaje z marki i modelu. Akapity rozdziel pustą linią. Jeśli nie znasz roku, pozostaw pole puste.
3. Adres powstaje automatycznie z marki i modelu przy publikacji. Przy edycji pozostaje stały, żeby wcześniejsze linki działały.
4. Wybierz do sześciu zdjęć. Pierwsze zdjęcie aparatu jest okładką. Możesz wybrać inne. Usunięcie zdjęcia zaczyna obowiązywać dopiero po zapisaniu całego wpisu.
5. Sprawdź podgląd i kliknij **Opublikuj aparat** lub **Zapisz zmiany**. Zapis od razu trafia do publicznego katalogu. Po zapisaniu kliknij **Zobacz wpis**. Formularz nie zapisuje automatycznie wersji roboczych.
6. Aby usunąć aparat, kliknij **Usuń** obok niego na liście i potwierdź. Wpis i zdjęcia dodane w panelu znikają od razu. Panel nie ma kosza.

## Opisy marek

W kolekcji zawsze jest wybrana jedna marka. Po zalogowaniu w panelu otwórz **Kolekcję**, wybierz markę i kliknij **Edytuj opis** obok jej nazwy. Akapity rozdziel pustą linią, a pusty opis usuwa tekst. Ten sam opis widać nad zdjęciem na stronie każdego aparatu tej marki. Opis jest przypisany do nazwy marki, więc wpisuj ją w aparatach zawsze tak samo.

## Link do Facebooka

Na liście aparatów w panelu wpisz adres w polu **Link do Facebooka w górnym menu** i kliknij **Zapisz link**. Puste pole ukrywa link.

## Zdjęcia i licencje

Dodawaj własne zdjęcia. Panel nie pyta o autora ani licencję, więc nowe zdjęcia są publikowane bez podpisu. Nie dodawaj w ten sposób cudzych zdjęć, które wymagają podania autora, np. CC BY lub CC BY-SA z Wikimedia Commons. Zdjęcia z początkowej kolekcji zachowują autora, licencję i link do źródła, także po edycji wpisu.

Przeglądarka przetwarza JPG, PNG i WebP do 25 MB na plik. Tworzy wersje WebP o szerokości 2400 i 600 px i usuwa metadane. Zachowaj oryginał u siebie. Uwagi do początkowej kolekcji są w [CONTENT_NOTES.md](CONTENT_NOTES.md).

## Uruchomienie lokalne

Wymagany Node.js 24 LTS. Poniższe polecenia uruchom w katalogu projektu. Wybierz nową nazwę pliku z kluczem poza repozytorium.

```sh
npm ci
npm run db:local
npm run admin:key -- --local ../atlas-local.key
npm run dev
```

Po zmianach we froncie ponów `npm run build`. Do testu przepływu użyj `node scripts/check-local.mjs ../atlas-local.key` przy lokalnym serwerze na porcie 8787. Test dodaje rekord do lokalnej bazy i sprawdza uwierzytelnienie, konflikty zmian, edycję i zapis zdjęć. Nie korzysta z produkcji.

## Cloudflare

Worker obsługuje statyczny frontend Vite + React, ścieżki /api/* oraz /media/* przez Hono. Dane przechodzą przez `src/data/repository.ts`. Kolekcję inicjalizują migracje 0001 i 0002, 0003 dodaje tabelę ustawień strony, a 0004 tabelę opisów marek. Migawka w 0002 powstała ze źródeł TypeScript za pomocą scripts/seed.mjs. Po imporcie źródłem danych jest baza. Zmiany w plikach początkowej kolekcji nie aktualizują opublikowanych wpisów.

W D1 tabela cameras przechowuje identyfikator, adres, wersję i dane CameraDetail w JSON. Krótki opis, typ aparatu, format filmu, parametry techniczne (specs), źródła historyczne i powiązania modeli pozostają w danych, ale strona i panel ich nie pokazują. Zdjęcia początkowe są częścią zasobów statycznych. Nowe pary WebP trafiają do tabeli media w tej samej transakcji co wpis. Przed rozbudową biblioteki monitoruj wielkość bazy i rozważ przeniesienie multimediów do R2. [Limity D1](https://developers.cloudflare.com/d1/platform/limits/). Kopia kodu w Git nie zawiera zdjęć ani wpisów opublikowanych z panelu. Kopie bazy można odzyskać przez [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/).

```sh
npx wrangler login
npx wrangler whoami
npm run typecheck
npm run build
npm run db:remote
npm run deploy
```

Wdrożenie dotyczy konta i bazy wskazanej w wrangler.jsonc. Przed pierwszym wdrożeniem na inne konto utwórz oddzielną bazę D1 i podmień jej identyfikator. Przy pierwszej konfiguracji lub celowej wymianie klucza po migracji wykonaj `npm run admin:key -- --remote ../nowy-klucz.txt`. Spowoduje to wylogowanie wszystkich sesji. Przechowuj klucz prywatnie, np. w menedżerze haseł. Serwer przechowuje wyłącznie skróty losowego klucza i identyfikatorów sesji. Logowanie ma limit 8 prób na minutę na adres IP w lokalizacji Cloudflare. Panel nie wymaga subskrypcji Cloudflare Access ani R2.
