# Uwagi do treści — materiał w przygotowaniu

## Blokada zgodności modelu

W przekazanej wiadomości nie ma przywołanej sekcji „Data model” ani pełnej wcześniejszej specyfikacji. Nie utworzono zastępczego schematu danych, ponieważ nie można potwierdzić zgodności nazw pól, enumów i relacji 1:1 z przyszłym D1. Poniższe ustalenia są materiałem do dalszego opracowania.

## Zweryfikowane źródła historyczne

- Leica I: https://leica-camera.com/en-US/press/100-years-leica-i — prezentacja w Lipsku w 1925 r., format 24 × 36 mm. Nie należy nazywać tego modelu pierwszym aparatem małoobrazkowym w ogóle.
- Nikon F: https://imaging.nikon.com/imaging/information/chronicle/history-f/index.html oraz https://www.nikon.com/company/news/2009/0303_f-mount50th_01/ — wprowadzenie w 1959 r.; bagnet F.
- Nikon F, migawka: https://imaging.nikon.com/imaging/information/chronicle/rhnc10shut-e/index.html — najwcześniejsze migawki miały kurtyny materiałowe; tytanowe wprowadzono później. Nie wolno przypisywać tytanu wszystkim egzemplarzom.
- Rolleiflex Original: https://digicam.cpf.dglab.gov.pt/rolleiflex-modelo-original/ oraz https://collection.sciencemuseumgroup.org.uk/objects/co8204206/rolleiflex-camera — oryginalny model z 1929 r., film 117, kadr 6 × 6 cm. Nie mylić z późniejszym Rolleiflex Standard ani automatami na film 120.
- Zenit-E: https://www.zenitcamera.com/archive/zenit-e/index.html oraz https://www.zenitcamera.com/mans/zenit-e/zenit-e-eng.html — 1965 r., format 24 × 36 mm, migawka 1/30–1/500 s i B, niesprzężony światłomierz selenowy.
- Polaroid SX-70: https://support.polaroid.com/hc/en-us/articles/115012463268-Polaroid-SX-70-series-cameras — rodzina od 1972 r., składana lustrzanka, oryginalny model z ręcznym ustawianiem ostrości. Sonar AF jest późniejszą wersją.
- Canon AE-1: https://global.canon/en/c-museum/product/film93.html — kwiecień 1976 r., bagnet FD, kadr 24 × 36 mm, preselekcja czasu, migawka 2–1/1000 s i B, masa korpusu 590 g.

## Fakty wymagające ostrożności / wartości do pozostawienia jako null

- Leica I: jeden obiektyw i zakres migawki dla całej rodziny nie zostały ustalone; występowały różne odmiany. Daty zakończenia produkcji, masa i wymiary niezweryfikowane.
- Rolleiflex Original: źródło muzealne opisuje egzemplarz z Tessarem 75 mm f/4,5, ale istniały inne odmiany. Nie przypisywać jednej jasności wszystkim egzemplarzom. Dokładna data zakończenia produkcji, masa i wymiary niezweryfikowane.
- Nikon F: zakres czasów, masa i wymiary konkretnej wersji korpusu wymagają dodatkowego źródła. Daty premiery różnią się w zależności od ogłoszenia i rynku; rok 1959 jest potwierdzony.
- Zenit-E: wczesne egzemplarze miały M39, po zmianie w 1967 r. M42. Nie przypisywać M42 całej produkcji bez zastrzeżenia. Daty produkcji BelOMO i sumaryczne liczby egzemplarzy są niejednoznaczne; globalną datę zakończenia produkcji pozostawić null. Obiektyw, masa i gabaryty zależą od zestawu.
- SX-70: zakres czasów, dokładny wariant obiektywu, masa i gabaryty nie zostały zweryfikowane dla oryginalnej wersji. Zakres 1972–1981 w źródle dotyczy rodziny, niekoniecznie pierwszej odmiany.
- Canon AE-1: data zakończenia produkcji niezweryfikowana. Nie mylić z AE-1 Program.
- Nie potwierdzono bezpośredniego następstwa konstrukcyjnego między sześcioma wybranymi modelami. Relacji lineage nie należy tworzyć jedynie na podstawie kolejności lat.
- Nie zweryfikowano zdjęć przykładowych, których strona Commons jednoznacznie potwierdza wykonanie dokładnie tym modelem. Sekcje sample powinny pozostać puste.

## Materiały Wikimedia Commons

Pełne źródła 12 wybranych fotografii (po dwie na model), autorów, licencje i uzasadnienie identyfikacji zawiera `research/commons-sources.json`. `research/media-manifest.json` opisuje tylko zdjęcia już pobrane i przetworzone; jest to manifest roboczy, nie deklaracja docelowego schematu D1.

- Pobrano i przetworzono sześć fotografii: po dwie dla Leica I, Rolleiflex Original i Nikon F. Każda ma pełną wersję WebP 2400 px i miniaturę 600 px. Rzeczywiste wymiary i kolory dominujące są w manifeście.
- Zdjęcie `Rolleiflex Original.jpg` ma źródłową szerokość 1496 px, a `Rolleiflex p1040349.jpg` tylko 436 px. Powiększenie do 2400 px spełnia rozmiar pliku, ale nie daje dodatkowych szczegółów. Drugie ujęcie nadaje się przede wszystkim do pomocniczego widoku; słabą jakość należy ujawnić przy publikacji.
- `Leica-I-1.jpg`: autorem jest Rama, obecna wersja na Commons ma korektę barwy od Wikipeder; trzeba zachować tę informację w podpisie modyfikacji.
- `TAG Nikon F.jpg`: wymagany podpis autora „Thomas Good / NLN”. Zdjęcie przedstawia egzemplarz z 1971 r., nie egzemplarz z roku premiery modelu.
- Drugie zdjęcie Nikona przedstawia dwa korpusy z wizjerami Photomic FTN, w tym wersję z niemiecką nazwą Nikkor F. Podpis powinien to wyjaśniać.
- Fotografie Canona, Polaroida i Zenita zostały wybrane, ale nie zostały pobrane. Serwer Wikimedia zwrócił HTTP 429 z `Retry-After: 600`; dalsze pobieranie przerwano, respektując limit.
- Docelowo trzeba wyświetlać autora, licencję z odnośnikiem, stronę Commons i informację „zmiana rozmiaru i konwersja do WebP” przy każdej fotografii, w tym w lightboksie.

## Status

To dokument roboczy. Brak modelu danych uniemożliwia zamknięcie etapu 1. Nie istnieją jeszcze rekordy, repozytorium dostępu do danych ani strony aplikacji. Nie wykonano typecheck/build kompletnej aplikacji ani Lighthouse. Nie opublikowano repozytorium ani Workera.
