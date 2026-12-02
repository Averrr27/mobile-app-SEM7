# Laboratorium 3 - sprawozdanie projektowe

**Przedmiot:** Budowa aplikacji mobilnych z użyciem technologii frontendowych  
**Student / identyfikator:** 149905  
**Projekt biznesowy:** MOB-027 - ChorePlanner  
**Framework:** React Native (Expo SDK 58)  
**Data zajęć:** 19-11-2026 
**Repozytorium:** https://github.com/Averrr27/mobile-app-SEM7  
**Commit / tag odpowiadający oddaniu:** tag `lab-03`

## T1. Analiza zmian w architekturze interfejsu

1. Wybierz jeden problem z własnej aplikacji (np. odświeżenie listy po zapisie, aktualizacja szczegółów, synchronizacja formularza).
2. Opisz, jak ten problem można byłoby rozwiązać przez ręczną manipulację widokiem, a jak jest rozwiązany w wybranym frameworku.
3. Wskaż **konkretny plik i funkcję/komponent** oraz uzasadnij korzyści i koszty przyjętego podejścia.

**Odpowiedź:**

Problem: po dodaniu, edycji albo usunięciu wykonania zmieniają się trzy miejsca: lista wykonań, historia w szczegółach obowiązku i termin kolejnego wykonania (BR-02) na liście obowiązków.

Ręcznie trzeba by po każdym zapisie znaleźć te elementy i poprawić je osobno: wstawić wiersz we właściwe miejsce listy (z uwzględnieniem filtra i sortowania), dopisać go do historii, przeliczyć termin. Dodanie, edycja i usunięcie potrzebowałyby osobnych wersji tego kodu, a pominięte miejsce pokazałoby stary termin.

W projekcie ekrany niczego nie poprawiają po zapisie, tylko czytają dane z bazy i renderują się z nich:

- `useFocusQuery` w [src/lib/useFocusQuery.ts](../src/lib/useFocusQuery.ts) pobiera dane przy każdym wejściu na ekran i przy zmianie filtra, a React przerysowuje widok;
- `nextDueDate` w [src/features/chores/rules.ts](../src/features/chores/rules.ts) liczy termin z ostatniego wykonania przy odczycie, więc nie trzymam go w bazie;
- `ChoreDetailsScreen` w [src/app/chores/[id].tsx](../src/app/chores/[id].tsx) pobiera obowiązek z wykonaniami i wylicza termin w trakcie renderowania.

Korzyści: jedno źródło prawdy, jedna ścieżka dla dodawania, edycji i usuwania, a zmiana interwału od razu zmienia termin. Koszty: zapytanie do bazy przy każdym wejściu na ekran (przy kilkudziesięciu rekordach pomijalne) i konieczność pilnowania zależności `useCallback`; bez `id` w zależnościach ekran pokazałby poprzedni rekord.

**Dowód w repozytorium:** [src/lib/useFocusQuery.ts](../src/lib/useFocusQuery.ts), [src/features/chores/rules.ts](../src/features/chores/rules.ts), [src/features/completions/useCompletions.ts](../src/features/completions/useCompletions.ts);

## T2. Implementacja Create i Read oraz przepływ danych

> Operacje C/R powstały w laboratorium 2, zweryfikuj je i wskaż ich aktualną implementację; nie przepisuj rozwiązania tylko na potrzeby sprawozdania.

- Encja główna: **Wykonanie (`Completion`), pełny CRUD. Obowiązek (`Chore`) ma dodawanie, odczyt, edycję i usuwanie z blokadą.**
- Model danych i identyfikator rekordu: **`Completion { id, choreId, startAt, endAt, notes? }`, daty jako ISO 8601 w UTC, `chore_id REFERENCES chores (id) ON DELETE RESTRICT`. UUID z `randomUUID()` nadaje logika przy tworzeniu, nie formularz.**
- Ścieżka operacji Create (ekran, walidacja, logika, zapis): **ekran [completions/form.tsx](../src/app/completions/form.tsx) wywołuje `saveCompletion` ([saveCompletion.ts](../src/features/completions/saveCompletion.ts)). Ta funkcja kolejno: sprawdza pola (`validateCompletionInput`), sprawdza, czy obowiązek istnieje (BR-04), szuka konfliktów (`findIntersecting`, `findCompletionConflicts`, BR-01) i zapisuje rekord (`completionRepository.insert`). Baza dodatkowo pilnuje `CHECK` i klucza obcego.**
- Ścieżka operacji Read (źródło, lista, szczegóły): **`completionRepository.list` czyta wykonania z SQLite (filtr i sortowanie w SQL), `useCompletions` przekazuje je do [listy wykonań](../src/app/completions/index.tsx). Po stuknięciu do szczegółów ([completions/[id].tsx](../src/app/completions/[id].tsx)) trafia tylko `id`, a `getById` pobiera rekord razem z nazwą obowiązku (`JOIN`).**
- Jak odróżniasz pustą listę od błędu odczytu? **`useFocusQuery` ma osobne stany `error` i `ready`. Błąd daje „Nie udało się wczytać wykonań.” z „Spróbuj ponownie”. Pusta lista ma dwa komunikaty: „Nie masz jeszcze żadnych wykonań.” albo, przy aktywnym filtrze, „Brak wykonań dla wybranych filtrów.” z „Wyczyść filtry”.**

Zmiana względem lab 2: ekran `chores/new.tsx` obsługiwał tylko dodawanie. Zastąpiłem go wspólnym [chores/form.tsx](../src/app/chores/form.tsx) dla dodawania i edycji, a parametr `created=1` komunikatem `setFlash`, który działa też po `router.back()`.

**Dowody:** [src/features/completions/saveCompletion.ts](../src/features/completions/saveCompletion.ts), [src/lib/completionRepository.ts](../src/lib/completionRepository.ts), [src/app/completions/index.tsx](../src/app/completions/index.tsx);

## T3. Implementacja Update i Delete

1. Opisz sposób identyfikacji edytowanego rekordu i zabezpieczenie przed przypadkowym utworzeniem duplikatu.
2. Opisz, co dzieje się po zatwierdzeniu edycji i jak aktualizowane są lista oraz szczegóły.
3. Opisz sposób usuwania rekordu, ewentualne potwierdzenie i wpływ na encję powiązaną.
4. Wyjaśnij, dlaczego wybrana polityka usuwania jest właściwa dla domeny projektu.

**Odpowiedź:**

1. Edycja to ten sam ekran co dodawanie (`/completions/form?id=...`). `id` pochodzi z trasy, nie z formularza, i trafia do `saveCompletion(db, input, id)`. Z `id` logika wykonuje `UPDATE ... WHERE id = ?`, więc nie powstaje drugi rekord. Gdy zmieniono 0 wierszy (rekord usunięty w międzyczasie), użytkownik widzi „To wykonanie już nie istnieje.”. Przy sprawdzaniu konfliktów edytowany rekord jest pomijany, inaczej kolidowałby sam ze sobą.
2. Edycja przechodzi tę samą walidację i reguły co dodawanie. Po zapisie ekran ustawia „Zapisano zmiany.” i wraca do szczegółów, które przy wejściu czytają rekord z bazy. Lista, historia obowiązku i termin odświeżają się tak samo.
3. „Usuń wykonanie” otwiera okno potwierdzenia (`Alert.alert`) z nazwą obowiązku i czasem; dopiero „Usuń” wywołuje `deleteCompletion`. Jeśli było to ostatnie wykonanie, termin obowiązku cofa się do poprzedniego albo pokazuje „Brak wykonań”. Przy usuwaniu obowiązku `deleteChore` najpierw liczy wykonania; jeśli są, zwraca „Nie można usunąć obowiązku, bo ma 3 wykonania. Usuń najpierw wykonania.” i nic nie usuwa (BR-04). Drugim zabezpieczeniem jest `ON DELETE RESTRICT`.
4. Historia wykonań to główne dane aplikacji i z niej liczony jest termin. Kaskada usunęłaby ją jednym stuknięciem bez możliwości cofnięcia. Blokada pokazuje liczbę wykonań i zostawia decyzję użytkownikowi; tego wymaga też karta.

**Dowody:** [src/features/chores/saveChore.ts](../src/features/chores/saveChore.ts) (`deleteChore`), [src/features/completions/saveCompletion.ts](../src/features/completions/saveCompletion.ts) (`deleteCompletion`), [src/app/chores/[id].tsx](../src/app/chores/[id].tsx), [src/app/completions/form.tsx](../src/app/completions/form.tsx);

## T4. Walidacja i reguła biznesowa

Wybierz **co najmniej trzy** przypadki walidacji, w tym **minimum jedną regułę biznesową z indywidualnej specyfikacji**.

| Pole / operacja | Warunek poprawności | Zachowanie przy błędzie | Lokalizacja implementacji |
| --------------- | ------------------- | ----------------------- | ------------------------- |
| Nazwa i interwał obowiązku (BR-03, BR-01) | Nazwa niepusta, maks. 100 znaków; interwał to liczba całkowita > 0 wpisana cyframi | „Podaj nazwę obowiązku.” / „Interwał musi być liczbą całkowitą większą od 0.” pod polem, brak zapisu | `validateChoreInput` w [chores/validation.ts](../src/features/chores/validation.ts); `CHECK` w [db.ts](../src/lib/db.ts) |
| Godziny wykonania | Koniec po początku i nie w przyszłości | „Koniec musi być później niż początek.” / „Wykonanie nie może kończyć się w przyszłości.” | `validateCompletionInput` w [completions/rules.ts](../src/features/completions/rules.ts); `CHECK (end_at > start_at)` |
| Wybór obowiązku (BR-04) | Obowiązek istnieje w chwili zapisu | „Wybierz obowiązek.” / „Wybrany obowiązek już nie istnieje.” | `saveCompletion`; klucz obcy |
| MOB-027-BR-01: jedno wykonanie obowiązku na dzień | Brak innego wykonania tego obowiązku w tym samym dniu lokalnym | „„Odkurzanie” ma już wykonanie w tym dniu (...)” z datą i godzinami tamtego wykonania, pod polem „Data” | `findCompletionConflicts` w [completions/rules.ts](../src/features/completions/rules.ts) |
| Rozszerzenie BR-01: brak nakładania się | Przedziały `[startAt, endAt)` się nie przecinają; koniec jednego może być początkiem drugiego | „To wykonanie nakłada się na: Odkurzanie (...)” z czasem kolidującego wykonania | `intervalsOverlap`, `findCompletionConflicts` |
| Uwagi | Maks. 500 znaków; same spacje = brak uwag | Komunikat pod polem | `validateCompletionInput` |

**Dlaczego sama blokada przycisku w UI nie wystarcza?** Przycisk nie wie, czy obowiązek jeszcze istnieje ani czy tego dnia jest już inne wykonanie; to widać dopiero w bazie w chwili zapisu. Reguła w przycisku jednego ekranu nie chroniłaby drugiego (dodawanie i edycja), a nieaktywny przycisk nie mówi, co jest źle. Dlatego reguły są w logice, a `CHECK` i klucz obcy w bazie łapią błędy w kodzie. Przycisk blokuję tylko na czas zapisu, żeby podwójne stuknięcie nie wysłało dwóch zapisów.

## T5. Stan aplikacji, trwałość i obsługa błędów

- Wskaż przykład stanu tymczasowego i stanu trwałego: **Tymczasowy: pola i błędy w `CompletionForm`, fraza wyszukiwania, sortowanie i filtry list, komunikat `setFlash`; znika po zamknięciu ekranu. Trwały: tabele `chores` i `completions` w `chore-planner.db`. Termin kolejnego wykonania jest wyliczany z danych trwałych.**
- Jak dane są odczytywane po ponownym uruchomieniu aplikacji? **`SQLiteProvider` w [_layout.tsx](../src/app/_layout.tsx) otwiera plik bazy i wywołuje `migrateDbIfNeeded` (klucze obce; schemat w wersji 1 już istnieje). Lista obowiązków przy wejściu wykonuje `getAllWithLastCompletion` i liczy terminy.**
- Jak obsługujesz stany: pusto, ładowanie (jeśli operacja asynchroniczna), błąd, sukces? **Ładowanie: `LoadingView` z etykietą „Wczytywanie”. Błąd odczytu i pusta lista: `StateMessage` z akcją („Spróbuj ponownie”, dodawanie, czyszczenie filtrów). Sukces: zielony `Notice` na ekranie docelowym. Błąd operacji: czerwony `Notice` nad przyciskiem.**
- Co stanie się, gdy zapis do magazynu danych się nie powiedzie? **`saveCompletion` łapie wyjątek, loguje go w konsoli i zwraca „Nie udało się zapisać wykonania. Spróbuj ponownie.”. Formularz zostaje z wpisanymi danymi, przycisk znów jest aktywny, nie ma komunikatu o sukcesie. Przy usuwaniu rekord zostaje, a komunikat pojawia się nad przyciskiem „Usuń”.**

**Dowody:** [src/lib/useFocusQuery.ts](../src/lib/useFocusQuery.ts), [src/components/StateMessage.tsx](../src/components/StateMessage.tsx) (`StateMessage`, `LoadingView`, `Notice`);

## T6. Weryfikacja manualna i refleksja

Przeprowadź testy **na uruchomionej aplikacji**; w tabeli wpisz rzeczywisty wynik.

Urządzenie: [iPhone 15 Pro, iOS 26.2.1, Expo Go]. Dane: „Odkurzanie” (co 7 dni), „Zmywanie” (co 1 dzień).

Czyste funkcje reguł (`nextDueDate`, `findCompletionConflicts`, `validateCompletionInput`, `filterAndSortChores`) sprawdziłem dodatkowo skryptem w Node.js w strefie `Europe/Warsaw`, także dla terminu wypadającego przy zmianie czasu (25.10.2026). Testy Jest to zakres lab 4.

**Najtrudniejszy problem i sposób jego rozwiązania (3-6 zdań):** BR-01 mówi o „tej samej dacie”, a daty w bazie są w UTC. Wykonanie o 00:30 czasu polskiego ma w bazie datę poprzedniego dnia, więc `date(start_at)` w SQL ani indeks `UNIQUE` nie dałyby poprawnego wyniku. Dlatego dzień liczę w aplikacji: `localDayRange` zamienia lokalną dobę na przedział UTC, repozytorium zwraca wykonania z tego przedziału, a o konflikcie decyduje czysta funkcja `findCompletionConflicts`. Termin dodaje dni kalendarzowe (`new Date(r, m, d + n)`), a nie 24 godziny, żeby zmiana czasu go nie przesuwała.

## Podsumowanie i samoocena

- Zaimplementowane funkcjonalności: **CRUD wykonań z potwierdzeniem usunięcia; obowiązki: dodawanie, lista, szczegóły z historią, edycja, usuwanie z blokadą; BR-01 (jeden dzień + brak nakładania się), BR-02, BR-03, BR-04; wyszukiwanie i sortowanie obowiązków, filtr i sortowanie wykonań; stany ładowania, pustej listy, braku wyników, błędu i sukcesu. Wymagania MOB-027-FR-01..FR-11, FUNC-01..FUNC-10.**
- Znane ograniczenia / błędy: **wykonanie mieści się w jednym dniu; „dzień” zależy od strefy czasowej telefonu; interpretacja BR-01 (`startAt`/`endAt` zamiast `data`) czeka na potwierdzenie prowadzącego; brak testów automatycznych i CI; testy tylko na iOS (picker na Androidzie działa inaczej); `expo-doctor` zgłasza 7 pakietów z nowszą wersją poprawkową; README nieuzupełniony.**
- Co pozostaje do laboratorium 4: **Jest i min. 5 testów (walidacja, BR-01 pozytywny i negatywny, BR-02, CRUD na atrapie repozytorium); CI dla PR do `main`; `docs/testing.md`, `docs/security.md`, `docs/ai-usage.md`; README; test na Androidzie; tag `v1.0.0`.**

### Kryteria zaliczenia

- Pełny CRUD głównej encji i zapis trwały; aplikacja uruchamia się i działa.
- Co najmniej jedna reguła biznesowa zgodna z przydzieloną specyfikacją.
- Obsługa błędów i czytelne stany interfejsu.
- Uzupełnione odpowiedzi oraz dowody możliwe do zweryfikowania w repozytorium.
- Wyniki testów odzwierciedlają rzeczywiste działanie; wykryte błędy nie są ukrywane.

## Materiały dowodowe i historia pracy

- Issues
- PR's

## Użycie narzędzi AI (jeżeli dotyczy)

**Narzędzie i zakres wsparcia:** Claude Code (Anthropic) w VS Code: przegląd projektu względem `requirements.md`, `contributing.md` i karty MOB-027.
