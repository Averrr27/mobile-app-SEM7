# Testowanie: MOB-027 ChorePlanner

## 1. Testy automatyczne

Uruchomienie:

```
npm test
```

Szczegóły każdego testu: `npx jest --verbose`. Ten sam zestaw uruchamia CI (`.github/workflows/ci.yml`) przy każdym pushu i Pull Requeście do `main`.

Narzędzia: Jest z presetem `jest-expo`. Testy leżą obok testowanego kodu (`*.test.ts` w `src/features`). Repozytoria SQLite są w testach podmienione przez `jest.mock` na implementację w pamięci (`src/test/fakeRepositories.ts`), więc testy nie potrzebują urządzenia ani prawdziwych danych. `jest.global-setup.js` ustawia strefę czasową Europe/Warsaw, dzięki czemu testy dat dają ten sam wynik lokalnie i w CI.

| Plik | Test | Reguła |
| --- | --- | --- |
| `src/features/chores/validation.test.ts` | poprawny obowiązek jest przyjęty, nazwa przycięta | BR-03 |
| | pusta nazwa i interwał 0 są odrzucone z komunikatami | BR-01, BR-03 |
| `src/features/completions/rules.test.ts` | koniec równy początkowi jest odrzucony | BR-01 |
| `src/features/chores/rules.test.ts` | bez wykonań: brak daty i status „Do wykonania” | BR-02 |
| | termin = start ostatniego wykonania + interwał, ta sama godzina przy zmianie czasu | BR-02 |
| `src/features/chores/saveChore.test.ts` | utworzenie obowiązku z wygenerowanym `id` | Create |
| | usunięcie obowiązku z wykonaniami jest zablokowane, obowiązek zostaje | BR-04, Delete |
| `src/features/completions/saveCompletion.test.ts` | wykonanie od 8:45 po 8:00-8:45 jest zapisane, daty w UTC | BR-01, Create |
| | wykonanie nakładające się na inny obowiązek jest odrzucone i niezapisane | BR-01 |
| | edycja wykonania nie koliduje z nim samym | BR-01, Update |
| | usunięcie wykonania | Delete |

Wynik lokalny: `Test Suites: 5 passed, Tests: 11 passed`.

Sprawdzenie, że testy wykrywają błędy: po zamianie `<` na `<=` w `intervalsOverlap` (`src/features/completions/rules.ts`) test „creates a completion that starts exactly when the previous one ends” kończy się błędem (1 failed, 10 passed). Po przywróceniu kodu wszystkie testy przechodzą.

Czego testy nie obejmują: zapytań SQL i ograniczeń bazy (`CHECK`, `ON DELETE RESTRICT`), nawigacji i wyglądu ekranów. Te elementy sprawdzają scenariusze manualne poniżej.

## 2. Scenariusze manualne

Środowisko: Expo Go, !!!!! urządzenie i wersja systemu !!!!!. Kolumnę „Wynik” wypełnia się po wykonaniu scenariusza na urządzeniu (OK / błąd z opisem).

| ID | Obszar | Kroki i dane | Oczekiwany wynik | Wynik |
| --- | --- | --- | --- | --- |
| M-01 | Pusty stan | Świeża instalacja (wyczyszczone dane Expo Go), otwarcie aplikacji | Lista obowiązków: „Nie masz jeszcze żadnych obowiązków.” z przyciskiem „Dodaj obowiązek”; zakładka Wykonania: prośba o dodanie obowiązku | !!!!! |
| M-02 | Create obowiązku | „+” na liście obowiązków, nazwa „Odkurzanie”, stepper do 7, Zapisz | Modal się zamyka, komunikat „Dodano obowiązek „Odkurzanie”.”, obowiązek w sekcji „Bez wykonań” | !!!!! |
| M-03 | Walidacja | W formularzu obowiązku pusta nazwa, wpisany interwał 0, Zapisz | Zapis zablokowany, komunikaty „Podaj nazwę obowiązku.” i „Interwał musi być liczbą całkowitą większą od 0.” | !!!!! |
| M-04 | Create wykonania | Szczegóły „Odkurzanie”, Dodaj wykonanie, dziś 8:00-8:45, uwaga „salon”, Zapisz | Komunikat „Dodano wykonanie.”, wykonanie w historii, termin za 7 dni o 8:00 | !!!!! |
| M-05 | Reguła BR-01 | Drugi obowiązek „Zmywanie”, wykonanie dziś 8:30-9:00 | Zapis zablokowany, komunikat o nakładaniu się na „Odkurzanie” | !!!!! |
| M-06 | Reguła BR-01, styk | Wykonanie „Zmywanie” dziś 8:45-9:00 | Zapis przyjęty | !!!!! |
| M-07 | Update | Edycja wykonania „Odkurzanie”: koniec 9:00 zamiast 8:45 | Zapis przyjęty mimo pokrywania się z poprzednią wersją tego samego wykonania | !!!!! |
| M-08 | Delete, BR-04 | Szczegóły „Odkurzanie”, Usuń, potwierdzenie | Komunikat „Nie można usunąć obowiązku, bo ma 1 wykonanie. Usuń najpierw wykonania.”, obowiązek zostaje | !!!!! |
| M-09 | Delete wykonania | Szczegóły wykonania, Usuń, Anuluj, potem Usuń, Usuń | Po Anuluj nic się nie zmienia; po potwierdzeniu powrót na listę z komunikatem „Usunięto wykonanie.” | !!!!! |
| M-10 | Wyszukiwanie i sortowanie | Lupa w nagłówku, wpisanie „odk”, sortowanie „Nazwa Z-A”, zamknięcie panelu | Widoczne tylko „Odkurzanie”; po zamknięciu panelu pasek z podsumowaniem i „Wyczyść” | !!!!! |
| M-11 | Filtrowanie | Wykonania, ikona filtrów, Obowiązek: „Zmywanie”, Okres: „Ostatnie 7 dni” | Tylko wykonania „Zmywania” z 7 dni; przy braku wyników „Brak wykonań dla wybranych filtrów.” z „Wyczyść filtry” | !!!!! |
| M-12 | Trwałość | Zamknięcie Expo Go z listy aplikacji i ponowne otwarcie projektu | Obowiązki, wykonania, uwagi i terminy bez zmian | !!!!! |
| M-13 | Obsługa błędu | Nowe wykonanie z dzisiejszą datą i końcem godzinę po bieżącej godzinie, Zapisz | Zapis zablokowany, komunikat „Wykonanie nie może kończyć się w przyszłości.”, modal zostaje otwarty z wpisanymi danymi | !!!!! |
