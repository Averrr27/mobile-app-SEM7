# Laboratorium 4 – Sprawozdanie projektowe

**Przedmiot:** Budowa aplikacji mobilnych z użyciem technologii frontendowych  
**Student / identyfikator:** 149905  
**Projekt biznesowy:** MOB-027 - ChorePlanner  
**Framework:** React Native (Expo SDK 58)  
**Data zajęć:** 03.12.2026  
**Repozytorium:** https://github.com/Averrr27/mobile-app-SEM7  

> Wypełnij na podstawie własnych działań. Odpowiedzi powinny zawierać dowody (pliki, commity, PR, wyniki uruchomienia), nie same deklaracje.

## Zasady opracowania

1. Odpowiedz samodzielnie, korzystając z materiałów udostępnionych na Moodle oraz dodatkowych źródeł technicznych (np. oficjalnej dokumentacji).
2. Nie ograniczaj odpowiedzi do definicji. Wyjaśniaj własnymi słowami, uzasadniaj wnioski i podawaj przykłady.
3. W zadaniach odnoszących się do projektu użyj **własnego, przydzielonego tematu aplikacji**.
4. Podaj źródła wykorzystane do opracowania odpowiedzi. Sam link bez wskazania, do czego został wykorzystany, nie wystarcza

## T1. Audyt jakości i plan testów

1. Wskaż minimum trzy krytyczne funkcje lub reguły biznesowe projektu.
2. Zidentyfikuj co najmniej trzy potencjalne defekty i określ ich skutki.
3. Przygotuj plan testów obejmujący CRUD, walidację i co najmniej jedną regułę indywidualną.

Krytyczne funkcje i reguły:

- **BR-01:** wykonania nie mogą się nakładać w całej aplikacji (przedziały `[start, koniec)`), a koniec musi być po początku. To reguła indywidualna karty, rozszerzona o godziny.
- **BR-02:** termin kolejnego wykonania = start ostatniego wykonania + interwał, z tą samą godziną; bez wykonań status „Do wykonania”.
- **BR-04:** wykonanie musi wskazywać istniejący obowiązek, a obowiązku z wykonaniami nie można usunąć.
- **CRUD wykonań** (encja główna) i walidacja formularzy (BR-03).

Potencjalne defekty i ich skutki:

| Defekt | Skutek |
| --- | --- |
| Porównanie `<=` zamiast `<` przy sprawdzaniu nakładania się | Nie da się zapisać wykonania zaczynającego się dokładnie po poprzednim (8:45 po 8:00-8:45) |
| Termin liczony jako start + interwał x 24 h | Po zmianie czasu termin przesuwa się o godzinę (8:15 zamiast 9:15 albo odwrotnie) |
| Edytowane wykonanie porównywane z samym sobą | Nie da się zmienić nawet samej uwagi, bo wykonanie „nakłada się” na swoją starą wersję |
| Brak sprawdzenia wykonań przed usunięciem obowiązku | Osierocone wykonania albo niezrozumiały błąd bazy `FOREIGN KEY constraint failed` |

| ID      | Funkcja / ryzyko | Rodzaj testu | Warunki / dane | Oczekiwany rezultat | Priorytet |
| ------- | ---------------- | ------------ | -------------- | ------------------- | --------- |
| TEST-01 | Walidacja obowiązku (BR-03) | Automatyczny, jednostkowy | `{ name: '  Odkurzanie  ', intervalDays: '7' }` oraz `{ name: '   ', intervalDays: '0' }` | Pierwszy przyjęty z przyciętą nazwą; drugi odrzucony z komunikatami dla nazwy i interwału | Wysoki |
| TEST-02 | BR-01, brak nakładania się | Automatyczny, jednostkowy | Istnieje „Odkurzanie” 8:00-8:45; nowe „Pranie” 8:45-9:30 oraz 8:30-9:00 | 8:45 zapisane; 8:30 odrzucone z komunikatem o nakładaniu się, rekord niezapisany | Krytyczny |
| TEST-03 | BR-02, termin | Automatyczny, jednostkowy | Brak wykonań; start 20.10.2026 8:15 + 7 dni (zmiana czasu 25.10) | „Do wykonania”; 27.10 8:15 | Wysoki |
| TEST-04 | CRUD wykonania | Automatyczny, logika z repozytorium w pamięci | Utworzenie, edycja tego samego wykonania (koniec 9:00), usunięcie | Zapis w UTC; edycja bez konfliktu z samym sobą; usunięcie rekordu | Krytyczny |
| TEST-05 | BR-04, usuwanie obowiązku | Automatyczny + manualny (M-08) | Obowiązek z 2 wykonaniami | Komunikat „...bo ma 2 wykonania. Usuń najpierw wykonania.”, obowiązek zostaje | Wysoki |
| TEST-06 | Trwałość i zapytania SQL | Manualny (M-12, M-05) | Zamknięcie i ponowne uruchomienie Expo Go; nakładające się wykonanie na urządzeniu | Dane bez zmian; nakładanie zablokowane także przez prawdziwe zapytanie | Wysoki |

**Uzasadnienie wyboru testów:** Testy automatyczne obejmują logikę, w której błąd psuje dane albo blokuje użytkownika bez widocznej przyczyny: reguły BR-01, BR-02, BR-04 i ścieżkę zapisu. Każdy test odpowiada jednemu z defektów z tabeli wyżej. Nie testuję automatycznie wyglądu ekranów ani natywnego wyboru daty, bo w Jest byłyby atrapami i test sprawdzałby atrapę. Zapytania SQL sprawdzam ręcznie (`docs/testing.md`, M-01..M-13), bo `expo-sqlite` nie działa w Node, a dodawanie osobnej biblioteki SQLite tylko do testów uznałem za zbyt duży koszt na tym etapie.

## T2. Testy automatyczne

1. Zaimplementuj **co najmniej pięć** sensownych testów automatycznych. Powinny obejmować walidację i operacje CRUD (bezpośrednio lub przez logikę biznesową), w tym przynajmniej jedną regułę indywidualną.
2. Testy muszą zawierać rzeczywiste asercje, być powtarzalne i możliwe do uruchomienia poleceniem z dokumentacji.
3. Przedstaw dowód uruchomienia testów lokalnie i opisz jeden przypadek, w którym test pomógł wykryć błąd; jeśli żaden błąd nie wystąpił, opisz celowo wprowadzoną, a następnie cofniętą zmianę, którą test powinien wykryć.

**Polecenie uruchomienia testów:** `npm test`

| Test | Ścieżka do pliku / nazwa | Sprawdzana reguła | Wynik |
| ---- | ------------------------ | ----------------- | ----- |
| 1    | [validation.test.ts](../src/features/chores/validation.test.ts): „accepts a valid chore and trims the name” | Walidacja obowiązku, dane poprawne (BR-03) | PASS |
| 2    | [validation.test.ts](../src/features/chores/validation.test.ts): „rejects an empty name and an interval of 0” | Walidacja obowiązku, dane błędne (BR-01, BR-03) | PASS |
| 3    | [completions/rules.test.ts](../src/features/completions/rules.test.ts): „rejects a completion whose end is not later than its start” | `endAt > startAt` (BR-01) | PASS |
| 4    | [chores/rules.test.ts](../src/features/chores/rules.test.ts): „returns no date and the "Do wykonania" status...” | BR-02 bez wykonań | PASS |
| 5    | [chores/rules.test.ts](../src/features/chores/rules.test.ts): „adds the interval to the latest start and keeps the local hour across the time change” | BR-02, zmiana czasu | PASS |
| 6    | [saveChore.test.ts](../src/features/chores/saveChore.test.ts): „creates a chore with a generated id and normalized values” | Create obowiązku | PASS |
| 7    | [saveChore.test.ts](../src/features/chores/saveChore.test.ts): „blocks deleting a chore that has completions and keeps it” | BR-04, Delete | PASS |
| 8    | [saveCompletion.test.ts](../src/features/completions/saveCompletion.test.ts): „creates a completion that starts exactly when the previous one ends, stored in UTC” | BR-01 pozytywny, Create | PASS |
| 9    | [saveCompletion.test.ts](../src/features/completions/saveCompletion.test.ts): „rejects a completion overlapping another chore and does not save it” | BR-01 negatywny | PASS |
| 10   | [saveCompletion.test.ts](../src/features/completions/saveCompletion.test.ts): „updates a completion without conflicting with itself” | Update, BR-01 przy edycji | PASS |
| 11   | [saveCompletion.test.ts](../src/features/completions/saveCompletion.test.ts): „deletes a completion” | Delete | PASS |

Testy logiki zapisu (6-11) podmieniają repozytoria SQLite przez `jest.mock` na implementację w pamięci ([fakeRepositories.ts](../src/test/fakeRepositories.ts)), a `expo-crypto` na stały identyfikator. Dzięki temu nie potrzebują urządzenia ani prawdziwych danych. [jest.global-setup.js](../jest.global-setup.js) ustawia strefę czasową Europe/Warsaw, więc test zmiany czasu daje ten sam wynik lokalnie i w CI. Konfiguracja: `package.json` (klucz `jest`, preset `jest-expo`), opis w [docs/testing.md](../docs/testing.md).

**Dowód wykonania (log lub zrzut w repozytorium):**

```text
> chore-planner@1.0.0 test
> jest

Test Suites: 5 passed, 5 total
Tests:       11 passed, 11 total
Snapshots:   0 total
```

Commit z testami: [612900f](https://github.com/Averrr27/mobile-app-SEM7/commit/612900f). 

**Wykryty / symulowany defekt i poprawka:** W `intervalsOverlap` ([completions/rules.ts](../src/features/completions/rules.ts)) zamieniłem oba porównania `<` na `<=`. Taki błąd łatwo popełnić, bo „nakładanie się” intuicyjnie obejmuje też styk. `npm test` zwrócił `1 failed, 10 passed`: test 8 („creates a completion that starts exactly when the previous one ends”) oczekiwał zapisu wykonania 8:45-9:30 po 8:00-8:45, a dostał odrzucenie z komunikatem o nakładaniu się. Zmianę cofnąłem (`git restore`), wszystkie testy znowu przechodzą. Test chroni więc granicę przedziału półotwartego z BR-01, której nie widać przy zwykłym klikaniu.

## T3. Continuous Integration

1. Dodaj workflow GitHub Actions w `.github/workflows/`, uruchamiany dla `push` i `pull_request`.
2. Workflow powinien instalować zależności, wykonywać dostępne kontrole statyczne i uruchamiać testy automatyczne.
3. Pokaż poprawne wykonanie workflow. Zademonstruj również niepowodzenie pipeline po celowo błędnej zmianie, a następnie przywrócenie stanu poprawnego.

**Ścieżka workflow:** [.github/workflows/ci.yml](../.github/workflows/ci.yml): wyzwalacze `push` (każda gałąź) i `pull_request` do `main`; kroki: checkout, Node 24 z cache npm, `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm test -- --ci`. Uprawnienia ograniczone do `contents: read`, starsze przebiegi tej samej gałęzi są anulowane (`concurrency`).

**Link do poprawnego uruchomienia:** https://github.com/Averrr27/mobile-app-SEM7/actions/runs/49394864837 (push na `main`, commit `1d09afb`, wszystkie kroki zielone).

**Link do nieudanego uruchomienia:** Nie wykonano. Niepowodzenie pokazałem lokalnie na tym samym zestawie poleceń, które uruchamia CI (opis w T2: `1 failed, 10 passed` po celowej zmianie w `intervalsOverlap`).

**Opis diagnostyki i naprawy:** Każdy krok workflow kończy się niezerowym kodem wyjścia, gdy wykryje błąd, a GitHub Actions oznacza wtedy zadanie jako nieudane i pokazuje to przy PR. Diagnoza polega na otwarciu przebiegu w zakładce Actions, rozwinięciu czerwonego kroku i odczytaniu logu. Przy nieudanym teście Jest pokazuje nazwę testu oraz wartość oczekiwaną i otrzymaną, tak jak lokalnie. Naprawę sprawdzam lokalnie tymi samymi poleceniami (`npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm test -- --ci`) i wypycham poprawkę, co uruchamia nowy przebieg.

Problem, który rozwiązałem przed pierwszym uruchomieniem: runner działa w UTC, a test BR-02 przy zmianie czasu zależy od strefy czasowej. Bez `jest.global-setup.js` (strefa Europe/Warsaw) test mógłby przechodzić lokalnie i nie przechodzić w CI.

**Ograniczenia środowiska / runnera (jeśli występują):** Runner `ubuntu-latest` nie buduje aplikacji Android/iOS ani nie uruchamia Expo Go, więc CI sprawdza tylko logikę, typy i lint; działanie na urządzeniu weryfikują scenariusze manualne. Pliki `expo-sqlite` nie działają w Node, dlatego testy używają repozytoriów w pamięci.

## T4. Bezpieczeństwo, prywatność i dostępność

1. Zidentyfikuj dane przechowywane przez aplikację i uzasadnij ich niezbędność.
2. Sprawdź, czy repozytorium nie zawiera sekretów, danych osobowych, plików tymczasowych ani niepotrzebnych uprawnień.
3. Przeprowadź minimum trzy kontrole dostępności (np. etykiety, rozmiar tekstu, kontrast, komunikaty błędów, potwierdzenie usunięcia).
4. Wprowadź co najmniej jedną konkretną poprawkę wynikającą z audytu.

Pełny opis: [docs/security.md](../docs/security.md).

| Obszar                | Stan przed kontrolą | Wykryte ryzyko | Zmiana / uzasadnienie | Dowód |
| --------------------- | ------------------- | -------------- | --------------------- | ----- |
| Dane i prywatność     | Lokalna baza SQLite: nazwy i interwały obowiązków, daty i godziny wykonań, opcjonalne uwagi; brak konta i sieci | Baza nieszyfrowana; uwagi mogą zawierać dane osobowe; kopia w Google Drive (`allowBackup` domyślnie `true`) | Bez zmian w kodzie: wszystkie pola są potrzebne do BR-01/BR-02, uwagi opcjonalne z limitem 500 znaków. SQLCipher nie działa w Expo Go; kopię zostawiłem, bo utrata historii jest większym ryzykiem niż ujawnienie listy obowiązków. Opisane jako ograniczenie | [docs/security.md](../docs/security.md), p. 1-3 |
| Dostępność 1: kontrast | Niebieski tekst na jasnoniebieskim tle (aktywny filtr, „Wyczyść”, „Do wykonania”): 4.12:1; obramowanie pól: 1.29:1 | Poniżej WCAG 1.4.3 (4.5:1) i 1.4.11 (3:1); słabo widoczne pola i stan filtrów | `primary` `#2f6fde` na `#2a63c9` (4.91:1, na białym 5.64:1); nowy `inputBorder` `#868892` (3.53:1) dla pól, steppera i przycisków wyboru | [theme.ts](../src/components/theme.ts), [b7e87ed](https://github.com/Averrr27/mobile-app-SEM7/commit/b7e87ed) |
| Dostępność 2: obszary dotyku | „Wyczyść” w pasku filtrów, czyszczenie wyszukiwania, zamykanie arkusza: około 34-40 punktów | Mniej niż 44 x 44 (WCAG 2.5.5); trudne trafienie przy drżeniu rąk | Minimalna wysokość 44 lub `hitSlop` dający 44 | [Controls.tsx](../src/components/Controls.tsx), [OptionSheet.tsx](../src/components/OptionSheet.tsx), [b7e87ed](https://github.com/Averrr27/mobile-app-SEM7/commit/b7e87ed) |
| Dostępność 3: etykiety i potwierdzenia | Przyciski steppera czytane jako „Zmniejsz” / „Zwiększ”; „Wyczyść” bez kontekstu. Potwierdzenie usunięcia i komunikaty błędów pod polami już były | Użytkownik czytnika ekranu nie wie, co zmienia | Etykiety „Zmniejsz: Powtarzaj co”, „Zwiększ: Powtarzaj co”, „Wyczyść filtry”; potwierdzenie usunięcia (`Alert` z „Usuń” jako akcją destrukcyjną) bez zmian | [Stepper.tsx](../src/components/Stepper.tsx), [b7e87ed](https://github.com/Averrr27/mobile-app-SEM7/commit/b7e87ed) |

Kontrast policzyłem wzorem luminancji względnej z WCAG 2.1 dla każdej pary kolorów tekstu i tła z `theme.ts`. Pozostałe pary (np. szary opis na tle wiersza 5.74:1, czerwony znacznik zaległości 4.92:1) spełniały wymagania.

## T5. Podsumowanie i demonstracja

1. Podaj commit lub Pull Request zawierający zmiany z laboratorium.
2. Wskaż jedną decyzję techniczną, którą zmieniłbyś po przeprowadzonym audycie, i uzasadnij ją.
3. Przygotuj demonstrację: test lokalny → workflow CI → poprawka jakościowa w aplikacji.

**Commit / PR:**

- testy: [612900f](https://github.com/Averrr27/mobile-app-SEM7/commit/612900f) `test: add jest-expo tests for validation, business rules and crud`
- CI: [1d61d5c](https://github.com/Averrr27/mobile-app-SEM7/commit/1d61d5c) `ci: add github actions workflow`
- dokumentacja testów: [1d09afb](https://github.com/Averrr27/mobile-app-SEM7/commit/1d09afb) `docs: doc test setup and tabs navigation`
- audyt i poprawki dostępności: [b7e87ed](https://github.com/Averrr27/mobile-app-SEM7/commit/b7e87ed) `fix: improve contrast, color palette`
- `docs/testing.md`, `docs/security.md`, README: [8aff0e5](https://github.com/Averrr27/mobile-app-SEM7/commit/8aff0e5) `docs: update for final version with ai-usage in readme`

**Wnioski:**

Po audycie zmieniłbym sposób, w jaki logika dostaje repozytoria. Teraz `saveCompletion` importuje `completionRepository` bezpośrednio, więc w testach muszę podmieniać cały moduł przez `jest.mock`. Gdyby repozytorium było parametrem funkcji, test mógłby przekazać repozytorium w pamięci albo prawdziwe SQLite w Node bez mockowania modułów, a ten sam kod dałoby się sprawdzić testem integracyjnym. Dziś zapytania SQL testuję tylko ręcznie i to uważam za największą lukę.

Najwięcej dał mi test na styku przedziałów w BR-01. Przy klikaniu w aplikacji błąd `<=` zamiast `<` łatwo przeoczyć, bo rzadko wpisuje się wykonanie co do minuty po poprzednim, a test wyłapuje go od razu. Audyt dostępności pokazał, że kolory dobrane „na oko” nie spełniały kontrastu, choć na moim ekranie wyglądały dobrze.

Demonstracja:

1. `npm test`: 11 testów zielonych; celowa zmiana `<` na `<=` w `intervalsOverlap` daje `1 failed`, `git restore` przywraca zielony wynik.
2. Zakładka Actions: przebieg CI z krokami `npm ci`, typy, lint, testy; zielony przebieg dla ostatniego commita na `main`.
3. Aplikacja w Expo Go: aktywny filtr z czytelnym „Wyczyść”, wyraźne obramowanie pól formularza, stepper z etykietami czytnika ekranu.

## Problemy i decyzje

- Testy, CI, poprawki z audytu i dokumentacja trafiły na `main` bezpośrednim pushem po lokalnym scaleniu gałęzi, a nie przez PR. Historii `main` nie przepisywałem (zasada projektu). CI sprawdziło każdy z tych commitów po pushu.
- Zrezygnowałem z demonstracji nieudanego przebiegu CI na GitHubie; niepowodzenie pokazałem lokalnie tymi samymi poleceniami.
- Framework testów: Jest z presetem `jest-expo`, zalecany w dokumentacji Expo. Wymaga Jest 30 w SDK 58. Przy TypeScript 6 trzeba było dopisać `"types": ["jest"]` w `tsconfig.json`, bo bez tego `tsc` nie widział `describe` i `expect`.
- Liczba testów: 11 najważniejszych (walidacja, CRUD, BR-01, BR-02, BR-04), żeby każdy test odpowiadał konkretnemu ryzyku.

## Lista kontrolna przed oddaniem

- [x] Minimum 5 sensownych testów automatycznych, z asercjami.
- [x] Testy obejmują walidację, CRUD i indywidualną regułę biznesową.
- [x] Testy uruchamiają się lokalnie.
- [x] CI uruchamia się dla `push` i `pull_request`.
- [ ] Udokumentowano poprawny i niepoprawny przebieg CI.
- [x] Wykonano audyt prywatności, bezpieczeństwa i dostępności.
- [x] Wprowadzono przynajmniej jedną poprawkę jakościową.
- [x] W repozytorium są dowody wykonania i odnośniki do zmian.
- [x] Sprawozdanie zapisano jako `reports/lab-04.md`.

## Użycie narzędzi AI (jeżeli dotyczy)

**Narzędzie i zakres wsparcia:** Claude Code (Anthropic): propozycja zestawu testów Jest, obliczenie kontrastu kolorów, szkic `docs/testing.md`, `docs/security.md` i sprawozdania.  
**Jak zweryfikowano wynik:** uruchomienie `npm test`, `npx tsc --noEmit`, `npx expo lint` lokalnie i w CI; celowe wprowadzenie błędu, który test musiał wykryć; konfiguracja sprawdzona z dokumentacją Expo, Jest i GitHub Actions; poprawki dostępności sprawdzone w aplikacji w Expo Go.  
**Elementy wykonane samodzielnie:** kod, wybór frameworka testów i sposobu testowania CRUD (bez prawdziwego SQLite), zaplanowanie ilości testów, przegląd i scalenie zmian, testy manualne na urządzeniu, decyzje opisane w sekcji „Problemy i decyzje”.

**Warunki formalne:** sprawozdanie w Markdown, czytelne odnośniki do działającego kodu i diagramów, zrzuty ekranu renderujące się w repozytorium, identyfikacja autora i projektu. Oceniana jest zarówno implementacja, jak i zdolność wyjaśnienia własnych decyzji. Brak dowodów wykonania może ograniczyć liczbę punktów.
