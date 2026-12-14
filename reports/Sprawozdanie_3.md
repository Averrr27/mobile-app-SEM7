# Laboratorium 3 - sprawozdanie teoretyczne

**Imię i nazwisko:**  Tomasz Sawoszczuk
**Grupa:**  41_Inf_FD_ST_7
**Data:**  19-11-2026

Projekt: **MOB-027 ChorePlanner**, ewidencja obowiązków domowych i ich wykonań. React Native + Expo SDK 58, Expo Router, `expo-sqlite`, stan na hookach React.

## T1. Ewolucja technologii frontendowych

1. Wybierz **trzy istotne zmiany** w rozwoju interfejsów: od klasycznych stron WWW do współczesnych aplikacji mobilnych.
2. Dla każdej wskaż: problem wcześniejszego podejścia, nowe rozwiązanie oraz nowy koszt/ograniczenie.
3. Wskaż jedną zmianę, która Twoim zdaniem miała największy wpływ na sposób projektowania aplikacji CRUD. Uzasadnij wybór.

| Zmiana / okres | Problem wcześniejszego podejścia | Co się poprawiło? | Jaki nowy problem powstał? |
| -------------- | -------------------------------- | ----------------- | -------------------------- |
| Od stron generowanych na serwerze do częściowych aktualizacji przez `XMLHttpRequest` / AJAX | Każda operacja CRUD przeładowywała stronę; ginęło przewinięcie i wpisane dane | Strona wysyła same dane i zmienia fragment widoku, np. błąd przy polu | Kod (np. jQuery) ręcznie zmienia DOM; stan rozproszony w DOM łatwo się rozjeżdża |
| Od imperatywnego DOM do deklaratywnych komponentów (React 2013, potem Vue, Angular 2+) | Przy wielu ekranach nie wiadomo, który kod zmienia który element; ten sam stan w kilku kopiach | Widok jest funkcją stanu, biblioteka sama wylicza, co przerysować; komponenty wielokrotnego użytku | Trzeba zaprojektować, gdzie żyje stan; doszły bundlery, transpilacja i koszt zbędnych przerysowań |
| Od natywnych aplikacji w dwóch językach i WebView (PhoneGap 2009) do wieloplatformowych z natywnymi widokami (React Native 2015, Flutter 2017) | Dwie bazy kodu albo strona w kontenerze, wolna przy długich listach | Jeden kod dla Androida i iOS, komponenty z weba na natywnych widokach | Zgodność wersji bibliotek, różnice między platformami (np. picker daty w ChorePlannerze), kod natywny dla funkcji spoza ekosystemu |

**Uzasadnienie:**

Największy wpływ miały komponenty deklaratywne. Aplikacja CRUD pokazuje te same dane w kilku miejscach (lista, szczegóły, formularz). Imperatywnie każda operacja musi znać wszystkie te miejsca; deklaratywnie zmienia tylko dane, a widoki się do nich dostosowują. W ChorePlannerze nie ma kodu „zaktualizuj termin na liście”: lista czyta dane z bazy, a termin liczy się przy renderowaniu. AJAX umożliwił częściowe aktualizacje, frameworki wieloplatformowe przeniosły model na telefon, ale sposób projektowania zmienił dopiero model „UI = f(stan)”.

## T2. Imperatywne i deklaratywne budowanie UI

1. Wyjaśnij różnicę między tymi podejściami, **nie ograniczając się do definicji**.
2. Wymyśl przykład zmiany listy po dodaniu elementu i opisz przebieg w obu podejściach (możesz użyć pseudokodu).
3. Zidentyfikuj **dwie potencjalne trudności** deklaratywnego podejścia.

**Odpowiedź i przykład:**

Imperatywnie opisuję kroki przejścia między stanami: „znajdź listę, utwórz wiersz, wstaw na trzecie miejsce, zmień licznik”, więc muszę znać aktualny wygląd ekranu. Deklaratywnie opisuję, jak ekran ma wyglądać dla danego stanu („wykonania malejąco po dacie”), a przejście wylicza React, porównując stare i nowe drzewo elementów. Różnica rośnie z liczbą zmian: imperatywnie przybywa przypadków z każdą operacją i każdym miejscem na ekranie, deklaratywnie każdy widok ma jedną funkcję renderującą.

Przykład: użytkownik dodaje wykonanie „Odkurzanie” przy filtrze „Odkurzanie” i sortowaniu „Najnowsze”. Zmieniają się lista wykonań, historia obowiązku i termin.

Imperatywnie (pseudokod):

```text
po zapisie(nowe):
  jeśli filtr pasuje do nowe.choreId:
    listaWykonań.wstaw(utwórzWiersz(nowe), pozycjaWgDaty(nowe.startAt, sortowanie))
    ukryj komunikat pustej listy
  historia(nowe.choreId)?.wstawNaPoczątek(utwórzWiersz(nowe))
  wierszObowiązku(nowe.choreId).termin = formatuj(nowe.startAt + interwał)
  jeśli lista obowiązków sortowana po terminie: przenieś wiersz
```

To samo trzeba osobno napisać dla edycji (wiersz zmienia pozycję albo wypada z filtra) i usunięcia (termin wraca do poprzedniego wykonania).

Deklaratywnie (jak w projekcie):

```tsx

const completions = useCompletions(choreId, period, sort); // odczyt z bazy przy wejściu na ekran
return completions.length === 0
  ? <StateMessage message="Nie masz jeszcze żadnych wykonań." />
  : <FlatList data={completions} keyExtractor={(c) => c.id} renderItem={...} />;

```

Dodawanie, edycja i usuwanie idą jedną drogą: zapis w bazie, odczyt, render.

**Dwie trudności:**

1. **Tożsamość elementów listy.** React musi wiedzieć, który wiersz odpowiada któremu. Używam `keyExtractor={(c) => c.id}`; z indeksem tablicy po usunięciu pierwszego wykonania każdy wiersz dostałby klucz poprzedniego, a stan wewnętrzny mógłby trafić do złego rekordu. Imperatywnie programista sam wskazuje element, więc tego problemu nie ma.
2. **Zależności hooków.** Zapytanie w `useChore(id)` jest w `useCallback(..., [id])`. Bez `id` w zależnościach hook używałby funkcji z pierwszym `id` i szczegóły innego obowiązku pokazałyby stary rekord, choć kod wygląda poprawnie. Pilnuje tego reguła `react-hooks/exhaustive-deps` z `eslint-config-expo`.

## T3. Stan, komponenty i przepływ danych

1. Wybierz dwie funkcjonalności z przydzielonego projektu, w których pojawia się stan.
2. Określ, które informacje są tymczasowe, współdzielone między ekranami i trwałe.
3. Zaproponuj podział odpowiedzialności na komponenty / warstwy. Uzasadnij, gdzie powinny znajdować się reguły biznesowe.
4. Opisz sytuację, w której nieprawidłowe zarządzanie stanem powoduje niespójność UI.

| Funkcjonalność | Rodzaj stanu | Kto nim zarządza? | Ryzyko niespójności |
| -------------- | ------------ | ----------------- | ------------------- |
| Formularz wykonania | Tymczasowy: obowiązek, dzień, godziny, uwagi, błędy, flaga zapisu | `CompletionForm` (`useState`) | Błąd konfliktu BR-01 zostaje po zmianie daty, która go usuwa; dlatego zmiana daty lub godzin czyści błędy |
| Formularz wykonania | Trwały: inne wykonania i obowiązki do sprawdzenia konfliktu | SQLite przez `saveCompletion` | Sprawdzenie na liście wczytanej wcześniej przepuściłoby nowsze wykonanie; logika pyta bazę w chwili zapisu |
| Lista obowiązków z terminem | Tymczasowy: fraza wyszukiwania, sortowanie | Ekran listy (`useState`) + `filterAndSortChores` | Wynik trzymany jako osobna kopia rozjechałby się z danymi; lista jest wyliczana (`useMemo`) przy renderze |
| Lista obowiązków z terminem | Współdzielony: obowiązki z ostatnimi wykonaniami (lista, szczegóły, formularz) | Baza, odczyt przez `useFocusQuery` w każdym ekranie | Ekran z danymi z pierwszego wejścia pokazałby stary termin |

**Uzasadnienie:**

Ekrany (`src/app`) składają widok i nawigują; komponenty i formularze wyświetlają dane i zbierają wejście (`CompletionForm` zna pola, nie reguły); logika (`src/features`) ma walidację, reguły i obliczenia; repozytoria (`src/lib`) mają SQL. Reguły są w logice, bo BR-01 obowiązuje na dwóch ekranach (dodawanie i edycja), potrzebuje danych z bazy, a karta wymaga jej testu, który na czystej funkcji `findCompletionConflicts` nie potrzebuje renderowania. Termin (BR-02) to wartość pochodna, więc go nie przechowuję.

**Sytuacja niespójności:** lista obowiązków wczytuje dane raz i trzyma je w `useState`. Użytkownik dodaje wykonanie „Odkurzania” i wraca: lista dalej pokazuje „Brak wykonań: zrób pierwsze”, a szczegóły termin za 7 dni, bo każdy ekran ma własną kopię. Unikam tego trzema decyzjami: odczyt przy każdym wejściu na ekran, w trasie tylko `id` zamiast obiektu, termin liczony przy odczycie.

## T4. CRUD, walidacja i reguły biznesowe

1. Dla głównej encji własnego projektu opisz po jednym **nietrywialnym** scenariuszu Create, Read, Update i Delete.
2. Zaproponuj **dwie walidacje techniczne** oraz **jedną regułę biznesową**; wyjaśnij różnicę.
3. Zidentyfikuj problem, jaki może wystąpić przy usunięciu rekordu powiązanego z inną encją. Zaproponuj politykę postępowania.

Encja główna: Wykonanie (`Completion`), powiązane z Obowiązkiem.

| Operacja | Scenariusz i warunki | Możliwy błąd | Jak powinien zareagować system? |
| -------- | -------------------- | ------------ | ------------------------------- |
| Create   | Formularz wykonania „Odkurzania” jest otwarty, a obowiązek zostaje w tym czasie usunięty; użytkownik naciska „Zapisz” | Osierocone wykonanie albo niezrozumiałe `FOREIGN KEY constraint failed` | Logika sprawdza obowiązek przed `INSERT` i pokazuje „Wybrany obowiązek już nie istnieje.”; dane w formularzu zostają; klucz obcy jako drugie zabezpieczenie |
| Read     | Filtr „Odkurzanie” + „Ostatnie 7 dni”; wykonanie o 00:30 | Złe przypisanie do dnia przy porównaniu w UTC (00:30 w zimie to 23:30 UTC poprzedniego dnia); pusta lista mylona z błędem | Granice okresu od lokalnej północy przeliczone na UTC; osobne komunikaty dla błędu, braku danych i braku wyników filtra |
| Update   | Zmiana samych uwag w wykonaniu 08:00-08:45 | Reguła „jeden dzień” blokuje zapis przez samo edytowane wykonanie; albo powstaje drugi rekord | Konflikty bez edytowanego `id`; `UPDATE ... WHERE id = ?` z `id` z trasy; przy 0 zmienionych wierszy „To wykonanie już nie istnieje.” |
| Delete   | Usunięcie najnowszego wykonania „Odkurzania” | Termin dalej liczony od usuniętej daty, gdyby był zapisany | Potwierdzenie usunięcia; termin liczony przy odczycie z pozostałych wykonań |

**Walidacje i reguła biznesowa:**

- Techniczna 1: koniec wykonania po początku (`validateCompletionInput` i `CHECK (end_at > start_at)`).
- Techniczna 2: interwał to liczba całkowita większa od 0 wpisana cyframi (odrzuca `0`, `-3`, `2,5`, `abc`).
- Biznesowa: MOB-027-BR-01, dwa wykonania tego samego obowiązku nie mogą przypadać na ten sam dzień (w projekcie dodatkowo nie mogą się nakładać w czasie).

Walidacja techniczna sprawdza pojedynczą wartość (typ, zakres, format) na samym formularzu. Reguła biznesowa wynika z dziedziny i zależy od innych danych: wykonanie 08:00-08:45 jest poprawne technicznie, a i tak może łamać BR-01, co widać dopiero po porównaniu z bazą.

**Polityka usuwania:**

Usunięcie obowiązku z wykonaniami zostawiłoby wykonania bez obowiązku: bez nazwy na liście i bez sensu dla terminu.

| Polityka | Skutek w ChorePlannerze |
| --- | --- |
| Blokada (`RESTRICT`) | Obowiązek zostaje; komunikat podaje liczbę wykonań |
| Kaskada (`CASCADE`) | Jedno stuknięcie usuwa obowiązek z całą historią, bez cofnięcia |
| `SET NULL` | Wykonania bez obowiązku; sprzeczne z BR-04 |
| Archiwizacja | Obowiązek ukryty, historia zostaje; filtrowanie archiwalnych w każdym zapytaniu |

Wybrałem blokadę: wymaga jej karta (BR-04) i chroni historię. Logika zwraca „Nie można usunąć obowiązku, bo ma 3 wykonania. Usuń najpierw wykonania.”, a `ON DELETE RESTRICT` blokuje usunięcie nawet przy błędzie w kodzie. Archiwizacja byłaby wygodniejsza i nadaje się na rozszerzenie.

## T5. Trwałość, błędy i jakość rozwiązania

1. Porównaj dwa możliwe sposoby przechowywania danych dla niewielkiej aplikacji CRUD (np. magazyn klucz-wartość i relacyjna baza lokalna). Nie zakładaj, że oba są równie dobre dla wszystkich danych.
2. Zaprojektuj test manualny, który **udowodni trwałość** danych po zamknięciu i ponownym uruchomieniu aplikacji.
3. Opisz zachowanie aplikacji przy nieudanym zapisie oraz przy próbie wprowadzenia danych niepoprawnych.
4. Wskaż, co byłoby trudne do przetestowania, gdyby logika biznesowa znajdowała się wyłącznie w kodzie widoku.

| Kryterium                   | Rozwiązanie A: AsyncStorage (klucz-wartość, JSON) | Rozwiązanie B: SQLite (`expo-sqlite`) |
| --------------------------- | ---------------------- | ---------------------- |
| Obsługa relacji             | Tylko w kodzie (`choreId` w JSON); nic nie blokuje osieroconego wykonania | Klucz obcy z `ON DELETE RESTRICT` i `CHECK`; baza odrzuca niespójne dane |
| Złożoność implementacji     | Mała: `setItem` / `getItem` + `JSON.stringify`, bez schematu | Większa: schemat, migracje (`PRAGMA user_version`), mapowanie kolumn, `PRAGMA foreign_keys = ON` |
| Aktualizacja i wyszukiwanie | Edycja jednego rekordu = odczyt i zapis całej tablicy; filtr w JS | `UPDATE ... WHERE id = ?`; filtr i sortowanie w zapytaniu z indeksami |
| Ograniczenia                | Brak transakcji między kluczami; same teksty | Daty muszą mieć jeden format (ISO UTC); „dzień” użytkownika nie da się wyrazić przez `UNIQUE` |

AsyncStorage wystarcza na drobne ustawienia (np. ostatnie sortowanie). Relacja 1:N, blokada usuwania i filtrowanie wykonań przemawiają za SQLite.

**Test trwałości (kroki, dane, oczekiwany wynik):**

1. Na czystej instalacji dodaj „Odkurzanie” (interwał `7`) i „Zmywanie” (`1`).
2. Dodaj wykonania: „Odkurzanie” dziś 08:00-08:45 z uwagą „salon”, „Zmywanie” dziś 09:00-09:15.
3. Zmień interwał „Zmywania” na `2` i zanotuj terminy (Odkurzanie dziś + 7, Zmywanie dziś + 2).
4. Zamknij Expo Go z listy ostatnich aplikacji i otwórz projekt ponownie.
5. Oczekiwane: interwały 7 i 2, te same terminy, dwa wykonania z nazwami obowiązków, uwaga „salon” w szczegółach, usunięcie „Odkurzania” nadal zablokowane.

**Obsługa błędów i testowalność:**

Niepoprawne dane nie trafiają do bazy: formularz pokazuje błędy pod polami i zachowuje wpisane wartości. Gdy zapis się nie uda, logika łapie wyjątek i zwraca „Nie udało się zapisać wykonania. Spróbuj ponownie.”; formularz zostaje otwarty, przycisk znów działa, nie ma komunikatu o sukcesie.

Gdyby logika siedziała w widoku, trudno byłoby przetestować:

- BR-01: test musiałby renderować formularz, ustawiać daty natywnym pickerem i mieć bazę; teraz to wywołanie `findCompletionConflicts` na zwykłych obiektach;
- BR-02 na granicach (zmiana czasu, koniec miesiąca): wynik byłby tekstem na ekranie zamiast wartości `Date`;
- edycję bez konfliktu z samą sobą: wymagałaby przejścia całej nawigacji;
- błąd zapisu: trzeba by zepsuć prawdziwą bazę, a tak wystarczy atrapa repozytorium rzucająca wyjątek.

## Źródła i samodzielność opracowania

Podaj **co najmniej trzy źródła**, w tym **minimum dwa fragmenty oficjalnej dokumentacji** (tytuł, adres, data dostępu). Wskaż, do którego zadania każde źródło zostało wykorzystane (w tym AI, jeśli użyto).

1. React, „Reacting to Input with State”, https://react.dev/learn/reacting-to-input-with-state: UI imperatywne i deklaratywne (T2).
2. React, „Choosing the State Structure”, https://react.dev/learn/choosing-the-state-structure: unikanie stanu zduplikowanego i wyliczalnego, czyli nieprzechowywanie terminu (T3, T4).
3. React, „Preserving and Resetting State”, https://react.dev/learn/preserving-and-resetting-state, oraz React Native, „FlatList”, https://reactnative.dev/docs/flatlist: klucze elementów listy (T2).
4. Expo, „SQLite” (SDK 58), https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/: trwałość, `SQLiteProvider`, migracje (T5).
5. SQLite, „SQLite Foreign Key Support”, https://www.sqlite.org/foreignkeys.html: włączanie kluczy obcych, `RESTRICT` / `CASCADE` / `SET NULL` (T4).


**Które stwierdzenie z materiałów źródłowych zweryfikowano w innym źródle i dlaczego?**

Dokumentacja Expo SQLite podaje, że klucze obce trzeba włączyć poleceniem `PRAGMA foreign_keys = ON`. Sprawdziłem to w dokumentacji SQLite („Foreign Key Support”): obsługa jest domyślnie wyłączona dla zgodności wstecznej, włącza się ją osobno dla każdego połączenia i nie da się jej zmienić wewnątrz transakcji. Od tego zależy BR-04: bez tego `ON DELETE RESTRICT` niczego by nie blokował, a blokada usuwania opierałaby się tylko na kodzie aplikacji.
