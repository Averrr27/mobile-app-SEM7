# Laboratorium 4 – Sprawozdanie teoretyczne

**Imię i nazwisko:** Tomasz Sawoszczuk  
**Grupa:** 41_Inf_FD_ST_7  
**Data:** 03.12.2026

Projekt: **MOB-027 ChorePlanner**, ewidencja obowiązków domowych i ich wykonań. React Native + Expo SDK 58, Expo Router, `expo-sqlite`, testy w Jest (`jest-expo`), CI w GitHub Actions.

## T1. Strategie testowania

1. Wyjaśnij różnicę między testem jednostkowym, integracyjnym i testem interfejsu, posługując się **trzema różnymi przykładami** z własnego projektu.
2. Wybierz dwie reguły biznesowe ze swojej specyfikacji. Dla każdej zaproponuj test pozytywny, negatywny i brzegowy; określ oczekiwany rezultat.
3. Które zachowanie Twojej aplikacji byłoby najtrudniejsze do automatycznego przetestowania i dlaczego?

| Reguła / funkcja | Poziom testu | Dane wejściowe i warunki | Oczekiwany wynik | Uzasadnienie |
| ---------------- | ------------ | ------------------------ | ---------------- | ------------ |
| BR-01, brak nakładania się (pozytywny) | Jednostkowy (`saveCompletion` z repozytorium w pamięci) | Jest wykonanie „Odkurzanie” 8:00-8:45; nowe „Pranie” 9:00-9:30 | Zapis przyjęty, rekord w bazie | Zwykły przypadek, reguła nie może blokować poprawnych danych |
| BR-01 (negatywny) | Jednostkowy | To samo „Odkurzanie”; nowe „Pranie” 8:30-9:00 | Zapis odrzucony, komunikat „nakłada się na: Odkurzanie”, brak nowego rekordu | Reguła działa między różnymi obowiązkami, nie tylko w obrębie jednego |
| BR-01 (brzegowy) | Jednostkowy | Nowe „Pranie” 8:45-9:30, start dokładnie w chwili końca poprzedniego | Zapis przyjęty | Przedziały są półotwarte `[start, koniec)`; pomyłka `<` na `<=` blokowałaby ten przypadek |
| BR-02, termin kolejnego wykonania (pozytywny) | Jednostkowy (`nextDueDate`) | Ostatni start 02.12 8:15, interwał 7 | 09.12 8:15 | Podstawowe obliczenie z karty |
| BR-02 (negatywny) | Jednostkowy | Brak wykonań | Brak daty, status „Do wykonania” | Brak danych nie może dawać przypadkowej daty (np. 1970) |
| BR-02 (brzegowy) | Jednostkowy | Ostatni start 20.10.2026 8:15, interwał 7 (25.10 zmiana na czas zimowy) | 27.10 8:15, ta sama godzina lokalna | Dodanie 7 x 24 h dałoby 7:15; test wykrywa liczenie w milisekundach |

**Odpowiedź i źródła:**

Test jednostkowy sprawdza jedną funkcję bez jej otoczenia. W projekcie `validateChoreInput` dostaje `{ name: '   ', intervalDays: '0' }` i ma zwrócić dwa komunikaty błędów; nie ma bazy, ekranu ani nawigacji.

Test integracyjny sprawdza współpracę kilku warstw. Przykład: `saveCompletion` razem z prawdziwym `completionRepository` i bazą SQLite, gdzie sprawdzam, że wykonanie zapisuje się w UTC, a `ON DELETE RESTRICT` blokuje usunięcie obowiązku. W obecnych testach repozytorium jest podmienione na wersję w pamięci, więc sprawdzam logikę z kontraktem repozytorium, a samą bazę pokrywają scenariusze manualne (`docs/testing.md`).

Test interfejsu sprawdza to, co widzi użytkownik: otwieram formularz obowiązku, zostawiam pustą nazwę, stukam „Zapisz” i oczekuję komunikatu „Podaj nazwę obowiązku.” pod polem oraz tego, że modal się nie zamknie. Można go napisać w React Native Testing Library albo wykonać ręcznie.

Najtrudniejsze do automatyzacji jest dodawanie wykonania przez natywny wybór daty i godziny. `DateTimePicker` działa inaczej na iOS (kompaktowy picker w formularzu) i na Androidzie (okno systemowe), a w Jest jest tylko atrapą, więc test jednostkowy nie sprawdzi, czy użytkownik w ogóle ustawi godzinę 8:45. Do tego wynik zależy od bieżącej chwili („nie w przyszłości”) i strefy czasowej. Dlatego logikę dat wydzieliłem do funkcji z parametrem `now`, a sam picker sprawdzam ręcznie.

Źródła: [1], [2].

## T2. Automatyzacja jakości i CI/CD

1. Porównaj CI, Continuous Delivery i Continuous Deployment. Wskaż, które z tych podejść jest uzasadnione dla Twojego projektu semestralnego.
2. Zaprojektuj pipeline od przesłania Pull Requesta do informacji zwrotnej o jakości kodu. Zapisz etapy i warunki niepowodzenia.
3. Przeanalizuj dwa możliwe problemy z uruchamianiem testów w CI, które nie występują lokalnie. Zaproponuj sposób diagnozy.

**Schemat procesu (tekst lub diagram Mermaid):**

```mermaid
flowchart TD
    A["Push na gałąź lub Pull Request do main"] --> B["Checkout kodu"]
    B --> C["Node 24 + cache npm"]
    C --> D["npm ci"]
    D -->|"lockfile niezgodny z package.json"| X["Przebieg czerwony"]
    D --> E["npx tsc --noEmit"]
    E -->|"błąd typów"| X
    E --> F["npm run lint"]
    F -->|"błąd ESLint"| X
    F --> G["npm test -- --ci"]
    G -->|"nieudany test"| X
    G --> H["Przebieg zielony, status przy PR"]
    X --> I["Log kroku w zakładce Actions, poprawka, ponowny push"]
```

**Analiza i źródła:**

Continuous Integration to częste łączenie zmian z gałęzią główną, przy czym każde połączenie sprawdza automatyczny build z testami [3]. Continuous Delivery idzie dalej: każda wersja, która przeszła pipeline, nadaje się do wydania w dowolnej chwili, ale o wydaniu decyduje człowiek. Continuous Deployment usuwa tę decyzję i każda zmiana po przejściu pipeline'u automatycznie trafia na produkcję [4].

W moim projekcie uzasadnione jest samo CI. Aplikacja nie ma backendu ani publikacji w sklepie, a wymagania kursu wprost wyłączają podpisywanie, budowanie APK/IPA i CD. Produkcją jest Expo Go na moim telefonie, więc automatyczne wydawanie nie ma gdzie trafić. CI za to łapie błędy, zanim wejdą do `main`: typy, lint i 11 testów reguł BR-01..BR-04.

Pipeline (`.github/workflows/ci.yml`) uruchamia się przy pushu i przy PR do `main`. Każdy krok jest warunkiem następnego: niezerowy kod wyjścia `npm ci`, `tsc`, ESLint albo Jest kończy zadanie na czerwono, a wynik widać przy PR [5].

Problem 1: strefa czasowa. Runner GitHuba działa w UTC, a mój komputer w Europe/Warsaw. Test BR-02 przy zmianie czasu przechodziłby lokalnie, a w CI liczyłby inną godzinę (albo odwrotnie). Diagnoza: porównać w logu CI wartość `new Date().getTimezoneOffset()` albo `process.env.TZ` z lokalną i uruchomić lokalnie z `TZ=UTC`. W projekcie rozwiązałem to od razu: `jest.global-setup.js` ustawia Europe/Warsaw dla wszystkich testów.

Problem 2: różnice systemu plików i instalacji. Windows nie rozróżnia wielkości liter w ścieżkach, a Linux na runnerze tak. Import `./Controls` przy pliku `controls.tsx` działa lokalnie, a w CI kończy się błędem „Cannot find module”. W repozytorium miałem już folder `_robocze`, który obok `_Robocze` na Windowsie jest tym samym folderem. Podobnie `npm ci` w CI wymaga zgodności `package-lock.json` z `package.json`, a lokalne `npm install` po cichu poprawia lockfile. Diagnoza: przeczytać log kroku, w którym przebieg padł, i powtórzyć dokładnie te polecenia lokalnie (`npm ci`, potem `npm test -- --ci`), w razie potrzeby w kontenerze z Linuksem.

Źródła: [3], [4], [5].

## T3. Bezpieczeństwo i prywatność

1. Zidentyfikuj minimum trzy rodzaje danych przetwarzanych przez Twoją aplikację. Określ, czy są niezbędne i jakie zagrożenia wiążą się z ich przechowywaniem.
2. Przedstaw dwa realistyczne scenariusze nadużycia lub utraty danych oraz zaproponuj środki ograniczające ryzyko.
3. Wyjaśnij, dlaczego lokalne przechowywanie danych nie jest równoznaczne z ich pełnym bezpieczeństwem.

| Dane / zasób | Cel przetwarzania | Zagrożenie | Ograniczenie ryzyka |
| ------------ | ----------------- | ---------- | ------------------- |
| Nazwy obowiązków i interwały (niezbędne) | Lista, termin kolejnego wykonania (BR-02) | Ujawnienie zwyczajów domowych; w nazwie użytkownik może wpisać imię domownika | Brak sieci i konta, dane tylko w piaskownicy aplikacji; limit 100 znaków |
| Daty i godziny wykonań (niezbędne do BR-01 i BR-02) | Historia, brak nakładania się, termin | Odtworzenie rytmu dnia, np. kiedy nikogo nie ma w domu | Zapis tylko lokalnie; aplikacja nie zbiera lokalizacji ani danych o domownikach |
| Uwagi do wykonania (opcjonalne) | Notatka użytkownika | Dowolny tekst, czyli potencjalnie dane osobowe lub wrażliwe | Pole opcjonalne, limit 500 znaków, puste nie jest zapisywane |
| Plik bazy `chore-planner.db` | Trwałość danych | Brak szyfrowania; kopia w Google Drive (`allowBackup` domyślnie `true`) | Świadomie zostawiona kopia (chroni przed utratą); przy danych wrażliwych SQLCipher i `allowBackup: false` |

**Wnioski i źródła:**

Scenariusz 1, utrata danych: użytkownik usuwa Expo Go albo czyści jego dane, żeby zwolnić miejsce, i traci całą historię wykonań, a z nią terminy. Ograniczenie: potwierdzenie przy usuwaniu w aplikacji nie pomaga, bo usunięcie dzieje się poza nią. Pomogłyby eksport do pliku (JSON/CSV) i kopia zapasowa systemu, którą zostawiłem włączoną. W wersji z własnym buildem dodałbym eksport jako pierwsze rozszerzenie.

Scenariusz 2, odczyt przez osobę trzecią: telefon jest współdzielony z domownikiem albo trafia do kopii zapasowej na koncie Google, do którego ktoś ma dostęp. Uwagi typu „klucz u sąsiadki, wracamy w niedzielę” zdradzają więcej niż lista obowiązków. Ograniczenia: minimalizacja danych (uwagi opcjonalne, brak pól na dane osobowe), szyfrowanie bazy (SQLCipher w `expo-sqlite` wymaga własnego buildu, nie działa w Expo Go [6]) i ewentualnie blokada aplikacji biometrią.

Lokalne przechowywanie usuwa ryzyka po stronie serwera (wyciek z bazy w chmurze, przechwycenie ruchu), ale nie chroni samego pliku. Baza SQLite w Expo Go nie jest szyfrowana, więc ktoś z fizycznym dostępem do odblokowanego lub zrootowanego telefonu może ją odczytać. Domyślna kopia zapasowa Androida wynosi dane do Google Drive [7], czyli dane wcale nie są tylko lokalne. Do tego lokalnie znaczy też bez kopii: awaria telefonu to utrata danych. MASVS wydziela przechowywanie danych jako osobną grupę kontroli (MASVS-STORAGE) właśnie dlatego, że miejsce zapisu nie gwarantuje bezpieczeństwa [8].

Źródła: [6], [7], [8].

## T4. Dostępność i odpowiedzialne projektowanie

1. Wybierz trzy problemy dostępności możliwe w Twojej aplikacji. Opisz, jak można je wykryć i naprawić.
2. Zaproponuj sposób zabezpieczenia użytkownika przed nieodwracalną operacją usuwania danych, uzasadniając decyzję.
3. Podaj przykład nieetycznego wzorca projektowego, którego należy unikać w Twoim przypadku biznesowym.

**Analiza i źródła:**

Problem 1, za niski kontrast. Niebieski tekst na jasnoniebieskim tle (aktywny filtr, „Wyczyść”, znacznik „Do wykonania”) miał 4.12:1, a WCAG 1.4.3 wymaga 4.5:1 dla zwykłego tekstu [9]. Obramowanie pól formularza miało 1.29:1 przy wymaganych 3:1 dla granic kontrolek (WCAG 1.4.11). Wykrycie: policzenie kontrastu dla każdej pary kolorów z `theme.ts` wzorem luminancji z WCAG. Naprawa: ciemniejszy `primary` (4.91:1) i osobny kolor obramowania pól (3.53:1).

Problem 2, za małe obszary dotyku. „Wyczyść” w pasku filtrów, czyszczenie wyszukiwania i zamykanie arkusza miały około 34-40 punktów, mniej niż 44 x 44 z WCAG 2.5.5 [9]. Osoba z drżeniem rąk trafi obok albo w sąsiedni element. Wykrycie: inspektor elementów w trybie deweloperskim albo pomiar stylów i `hitSlop`. Naprawa: minimalna wysokość 44 lub powiększony `hitSlop`.

Problem 3, niejasne etykiety dla czytnika ekranu. Przyciski steppera były czytane jako „Zmniejsz” i „Zwiększ”, bez informacji, czego dotyczą, a „Wyczyść” w pasku nie mówiło, co czyści. Wykrycie: przejście formularza z VoiceOver (iOS) lub TalkBack (Android). Naprawa: etykiety „Zmniejsz: Powtarzaj co” i „Wyczyść filtry”.

Zabezpieczenie przed usuwaniem: każde usunięcie wymaga potwierdzenia w oknie systemowym z przyciskiem „Usuń” oznaczonym jako destrukcyjny i z nazwą rekordu w treści. Usunięcia obowiązku z wykonaniami w ogóle nie da się wykonać (BR-04): logika zwraca komunikat z liczbą wykonań, a baza ma `ON DELETE RESTRICT`. Wybrałem blokadę zamiast kaskady, bo jedno stuknięcie nie powinno kasować miesięcy historii. Lepszą wygodę dałoby cofnięcie („Usunięto. Cofnij” przez kilka sekund) z miękkim usuwaniem, ale to wymaga zmiany modelu danych, więc zostawiłem je jako rozszerzenie.

Wzorzec nieetyczny: confirmshaming i nagging [10]. W aplikacji do obowiązków kusi, żeby wysyłać powiadomienia w stylu „Znowu nie odkurzyłeś? Twoja seria przepadnie!” albo przy wyłączaniu przypomnień pytać „Na pewno wolisz bałagan?”. To zawstydza użytkownika i zwiększa liczbę otwarć aplikacji kosztem jego samopoczucia. ChorePlanner oznacza zaległość tekstem („zaległe 2 dni”) i kolorem, bez liczników serii, powiadomień i oceniania użytkownika.

Źródła: [9], [10].

## T5. Audyt i decyzje inżynierskie

1. Zidentyfikuj trzy ryzyka jakościowe w projekcie i oceń każde w skali 1–3 według prawdopodobieństwa i wpływu.
2. Ustal kolejność działań naprawczych. Wyjaśnij, dlaczego wybrałeś właśnie taką kolejność.
3. Opisz kompromis między terminem realizacji a jakością, który mógłby wystąpić w Twoim projekcie. Jakiej jakości nie wolno poświęcić?

| Ryzyko      | Prawdopodobieństwo (1–3) | Wpływ (1–3) | Priorytet i uzasadnienie | Działanie |
| ----------- | -----------------------: | ----------: | ------------------------ | --------- |
| Zapytania SQL i ograniczenia bazy nie są testowane automatycznie (testy używają repozytorium w pamięci) | 2 | 3 | 6, pierwszy: błąd w `findIntersecting` przepuściłby nakładające się wykonania mimo zielonych testów BR-01 | Scenariusze manualne M-05, M-06, M-08 w `docs/testing.md`; docelowo test integracyjny z SQLite w Node |
| Aktualizacje Expo (np. oczekujący `expo-router` 58.1) zmienią zachowanie nawigacji lub zakładek | 3 | 2 | 6, drugi: aktualizacje wychodzą co kilka dni, ale ich skutek jest widoczny od razu na telefonie | Aktualizacje osobnym PR, po nich `expo-doctor`, CI i przejście scenariuszy manualnych |
| Błędy dat na granicach (zmiana czasu, północ, strefa czasowa CI) | 2 | 2 | 4, trzeci: już częściowo zabezpieczone testem BR-02 i stałą strefą w testach | Funkcje dat z parametrem `now`, test przy zmianie czasu, `jest.global-setup.js` |

**Wnioski i źródła:**

Kolejność wynika z iloczynu prawdopodobieństwa i wpływu, a przy remisie decyduje to, który błąd trudniej zauważyć. Brak testu SQL jest pierwszy: zielone CI daje fałszywe poczucie, że BR-01 działa, a błąd w zapytaniu psuje dane, czego nie widać od razu. Ryzyko aktualizacji ma ten sam wynik, ale jego skutki widać po pierwszym uruchomieniu aplikacji, więc łatwiej je wyłapać. Daty są ostatnie, bo najgroźniejszy przypadek (zmiana czasu) ma już test.

Kompromis, który miałem w tym projekcie: przed terminem lab 4 zdecydowałem, że nie dodam drugiej biblioteki do testów z prawdziwym SQLite, tylko podmienię repozytoria na wersję w pamięci. Zyskałem szybkie, proste testy bez nowej zależności, a straciłem pewność co do zapytań SQL, którą uzupełniam testami manualnymi. Nie wolno poświęcić integralności danych: reguły BR-01 i BR-04 muszą działać w logice i w bazie (`CHECK`, `ON DELETE RESTRICT`), a zapis nie może po cichu gubić ani psuć rekordów. Wygląd, wygoda i zakres testów mogą poczekać, popsuta historia wykonań już nie.

## Bibliografia

1. Expo, „Unit testing with Jest”, https://docs.expo.dev/develop/unit-testing/, dostęp 14.12.2026: konfiguracja `jest-expo`, zakres testów jednostkowych (T1).
2. Jest, „The Jest Object”, https://jestjs.io/docs/jest-object, dostęp 14.12.2026: `jest.mock` z fabryką modułu, podmiana repozytoriów w testach (T1).
3. M. Fowler, „Continuous Integration”, https://martinfowler.com/articles/continuousIntegration.html, dostęp 14.12.2026: definicja CI (T2).
4. M. Fowler, „Continuous Delivery”, https://martinfowler.com/bliki/ContinuousDelivery.html, dostęp 14.12.2026: różnica między Continuous Delivery i Continuous Deployment (T2).
5. GitHub, „Workflow syntax for GitHub Actions”, https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax, dostęp 14.12.2026: wyzwalacze `push` i `pull_request`, kroki zadania (T2).
6. Expo, „SQLite” (SDK 58), https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/, dostęp 14.12.2026: SQLCipher i jego brak w Expo Go (T3).
7. Expo, „App config” (SDK 58), https://docs.expo.dev/versions/v58.0.0/config/app/, dostęp 14.12.2026: `android.allowBackup`, domyślnie `true`, kopia w Google Drive (T3).
8. OWASP, „Mobile Application Security Verification Standard (MASVS)”, https://mas.owasp.org/MASVS/, dostęp 14.12.2026: grupa kontroli MASVS-STORAGE (T3).
9. W3C, „Web Content Accessibility Guidelines (WCAG) 2.1”, https://www.w3.org/TR/WCAG21/, dostęp 14.12.2026: kryteria 1.4.3, 1.4.11 i 2.5.5 (T4).
10. H. Brignull, „Types of deceptive pattern”, https://www.deceptive.design/types, dostęp 14.12.2026: confirmshaming i nagging (T4).

## Oświadczenie o sposobie wykonania

**Źródła i narzędzia wykorzystane przy przygotowaniu opracowania (w tym AI, jeśli użyto):** Źródła z bibliografii oraz własny projekt (kod, testy, workflow CI, `docs/testing.md`, `docs/security.md`). Korzystałem z Claude Code (Anthropic) przy szkicu odpowiedzi, wyszukaniu dokumentacji i obliczeniu kontrastu kolorów. Fakty sprawdziłem w podanych źródłach, przykłady pochodzą z mojego projektu, a wyniki testów i kontrastu uruchomiłem i przeliczyłem lokalnie.
