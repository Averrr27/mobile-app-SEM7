# Architektura: MOB-027 ChorePlanner

Stan na laboratorium 3: pełny CRUD wykonań (encja główna karty), tworzenie, odczyt, edycja i usuwanie obowiązków z blokadą usuwania przy istniejących wykonaniach, reguły BR-01..BR-04, wyszukiwanie, filtrowanie i sortowanie. Testy automatyczne i CI powstaną w laboratorium 4.

## 1. Struktura projektu

```text
src/
├── app/                          ekrany i routing (Expo Router, routing oparty na plikach)
│   ├── _layout.tsx               główny stos, podłączenie bazy (SQLiteProvider), formularze jako modale
│   ├── (tabs)/
│   │   ├── _layout.tsx           dolne zakładki (NativeTabs): Obowiązki, Wykonania
│   │   ├── (home)/
│   │   │   ├── _layout.tsx       stos z nagłówkiem zakładki
│   │   │   └── index.tsx         lista obowiązków w sekcjach wg terminu, ukrywane wyszukiwanie i sortowanie
│   │   └── history/
│   │       ├── _layout.tsx       stos z nagłówkiem zakładki
│   │       └── index.tsx         lista wykonań w sekcjach wg dnia, ukrywane filtry i sortowanie (/history)
│   ├── chores/
│   │   ├── form.tsx              modal: dodawanie i edycja obowiązku (?id=...)
│   │   └── [id].tsx              szczegóły, karta terminu, historia wykonań, edycja i usuwanie
│   └── completions/
│       ├── form.tsx              modal: dodawanie (?choreId=...) i edycja (?id=...) wykonania
│       └── [id].tsx              szczegóły wykonania, edycja i usuwanie
├── components/                   komponenty UI wielokrotnego użytku
│   ├── ChoreListItem.tsx         wiersze list: ChoreListItem, CompletionListItem
│   ├── Controls.tsx              SelectButton, SelectField, SearchField, ActiveFiltersBar, SectionHeader
│   ├── DueInfo.tsx               StatusBadge (znacznik terminu), DueCard (karta terminu)
│   ├── HeaderIconButton.tsx      przyciski nagłówka: ikona, tekst, grupa przycisków
│   ├── OptionSheet.tsx           arkusz wyboru opcji wysuwany od dołu
│   ├── PrimaryButton.tsx         przycisk, warianty: primary, secondary, danger
│   ├── StateMessage.tsx          stany ekranu: StateMessage, LoadingView, Notice, DetailRow
│   ├── Stepper.tsx               pole liczbowe z przyciskami minus i plus
│   ├── TextField.tsx             pola formularzy: TextField, DateTimeField
│   ├── headerOptions.ts          wspólne opcje nagłówka stosu
│   └── theme.ts                  kolory, odstępy, rozmiary tekstu
├── features/                     logika domenowa, bez UI i bez SQL
│   ├── dates.ts                  dzień lokalny, dodawanie dni, formatowanie dat, godzin i czasu trwania
│   ├── chores/
│   │   ├── types.ts              Chore, ChoreSummary
│   │   ├── validation.ts         walidacja formularza obowiązku
│   │   ├── rules.ts              termin kolejnego wykonania (BR-02), status terminu, sekcje listy, wyszukiwanie i sortowanie
│   │   ├── saveChore.ts          saveChore (dodawanie/edycja), deleteChore (blokada BR-04)
│   │   ├── useChores.ts          hooki odczytu
│   │   └── format.ts             formatowanie interwału
│   └── completions/
│       ├── types.ts              Completion, CompletionWithChore, zapytanie listy
│       ├── rules.ts              walidacja, konflikty BR-01, wartości startowe formularza, sekcje wg dnia
│       ├── saveCompletion.ts     saveCompletion (dodawanie/edycja), deleteCompletion
│       └── useCompletions.ts     hooki odczytu, opcje filtrów
├── lib/                          dostęp do danych i infrastruktura
    ├── db.ts                     nazwa bazy, migracja schematu
    ├── choreRepository.ts        SQL na tabeli chores
    ├── completionRepository.ts   SQL na tabeli completions
│   └── useFocusQuery.ts          odczyt z bazy przy wejściu na ekran, komunikat po operacji (setFlash)
└── test/
    └── fakeRepositories.ts       repozytoria w pamięci podstawiane w testach zamiast SQLite
```

Testy jednostkowe (Jest, preset `jest-expo`) leżą obok testowanego kodu jako `*.test.ts` w `src/features`. Konfiguracja jest w `package.json` (klucz `jest`), a `jest.global-setup.js` ustawia strefę czasową Europe/Warsaw, żeby testy dat dawały ten sam wynik lokalnie i w CI. Workflow CI: `.github/workflows/ci.yml`.

Liczbę plików ograniczyłem świadomie: formularz dodawania i edycji to jeden ekran z parametrem `id`, a drobne komponenty i funkcje są zgrupowane według roli (pola formularzy, stany ekranu, reguły jednej encji).

## 2. Warstwy i kierunek zależności

```mermaid
flowchart TD
    UI["Ekrany i komponenty<br/>src/app, src/components"]
    Logic["Logika domenowa<br/>src/features"]
    Repo["Repozytoria<br/>choreRepository, completionRepository"]
    DB[("SQLite<br/>chore-planner.db")]

    UI -->|"saveChore, deleteChore, saveCompletion,<br/>deleteCompletion, hooki odczytu"| Logic
    Logic -->|"insert, update, remove, list,<br/>findIntersecting, countByChore"| Repo
    Repo -->|"zapytania SQL z parametrami"| DB
    DB -.->|"wiersze"| Repo
    Repo -.->|"obiekty Chore / Completion"| Logic
    Logic -.->|"wynik, błędy walidacji, komunikat"| UI
```

| Warstwa | Odpowiedzialność | Czego nie robi |
| --- | --- | --- |
| UI (`src/app`, `src/components`) | Wyświetla dane i stany (wczytywanie, pusta lista, błąd, sukces), zbiera dane, pyta o potwierdzenie usunięcia, nawiguje | Nie sprawdza reguł biznesowych, nie wykonuje SQL |
| Logika (`src/features`) | Walidacja, reguły BR-01..BR-04, termin kolejnego wykonania, wyszukiwanie i sortowanie obowiązków, nadanie UUID, zamiana błędu technicznego na komunikat | Nie zna wyglądu ekranu ani składni SQL |
| Dostęp do danych (`src/lib`) | Schemat i migracje, zapytania, filtr i sortowanie wykonań w SQL, mapowanie `snake_case` na `camelCase` | Nie decyduje, czy dane są poprawne biznesowo |

Reguły, które nie potrzebują bazy, są czystymi funkcjami: `validateChoreInput`, `validateCompletionInput`, `findCompletionConflicts`, `nextDueDate`, `filterAndSortChores`, `groupChoresByStatus`, `groupCompletionsByDay`. Dzięki temu w laboratorium 4 można je testować w Jest bez emulatora.

## 3. Model danych

```mermaid
erDiagram
    CHORE ||--o{ COMPLETION : "ma wykonania"
    CHORE {
        uuid id PK
        string name "wymagane, niepuste, max 100 znaków"
        int intervalDays "wymagane, całkowite, > 0"
    }
    COMPLETION {
        uuid id PK
        uuid choreId FK "istniejący obowiązek"
        datetime startAt "wymagane, ISO 8601 UTC"
        datetime endAt "wymagane, > startAt, nie w przyszłości"
        string notes "opcjonalne, max 500 znaków"
    }
```

| Encja | Pole | Typ w kodzie | Kolumna SQLite | Wymagane | Znaczenie |
| --- | --- | --- | --- | --- | --- |
| Chore | `id` | `string` (UUID) | `id TEXT PRIMARY KEY` | Tak | Lokalny identyfikator z `randomUUID()` |
| Chore | `name` | `string` | `name TEXT` | Tak | Nazwa obowiązku, np. „Odkurzanie” |
| Chore | `intervalDays` | `number` | `interval_days INTEGER` | Tak | Co ile dni powtarzać obowiązek |
| Completion | `id` | `string` (UUID) | `id TEXT PRIMARY KEY` | Tak | Lokalny identyfikator |
| Completion | `choreId` | `string` (UUID) | `chore_id TEXT` | Tak | Klucz obcy do `chores.id` |
| Completion | `startAt` | `string` (ISO UTC) | `start_at TEXT` | Tak | Początek wykonania; jego lokalny dzień to „data” z karty |
| Completion | `endAt` | `string` (ISO UTC) | `end_at TEXT` | Tak | Koniec wykonania |
| Completion | `notes` | `string \| undefined` | `notes TEXT` | Nie | Uwagi |

Pola wyliczane (nie są zapisywane w bazie): termin kolejnego wykonania obowiązku = `startAt` najpóźniejszego wykonania + `intervalDays` dni kalendarzowych, z tą samą godziną lokalną; obowiązek bez wykonań ma status „Do wykonania” bez daty (BR-02).

**Relacja:** Chore (1) do (N) Completion.

**Spójność danych** jest pilnowana na dwóch poziomach:

1. Logika aplikacji sprawdza dane przed zapisem i zwraca czytelny komunikat dla użytkownika.
2. Baza odrzuca dane, które ominęłyby logikę:
   - `CHECK (length(trim(name)) > 0)`: nazwa niepusta;
   - `CHECK (typeof(interval_days) = 'integer' AND interval_days > 0)`: interwał całkowity i dodatni;
   - `REFERENCES chores (id) ON DELETE RESTRICT`: wykonanie musi wskazywać istniejący obowiązek, a obowiązku z wykonaniami nie da się usunąć (BR-04);
   - `CHECK (end_at > start_at)`: koniec wykonania po początku.

Reguła „jedno wykonanie obowiązku na dzień” i reguła nienakładania się są sprawdzane tylko w logice: „dzień” zależy od strefy czasowej urządzenia, a daty w bazie są w UTC, więc nie da się ich wyrazić prostym `UNIQUE` ani `CHECK`.

Klucze obce SQLite są domyślnie wyłączone i działają dla jednego połączenia, dlatego `PRAGMA foreign_keys = ON` jest wykonywane przy każdym otwarciu bazy.

### Interpretacja karty MOB-027 (BR-01)

Karta definiuje wykonanie z polem `data: date` i regułą „nie można dodać dwóch wykonań w tej samej dacie”. Projekt przechowuje `startAt` i `endAt`, a regułę BR-01 realizuje dwuczęściowo:

| Reguła | Zakres | Komunikat |
| --- | --- | --- |
| BR-01 z karty | Dwa wykonania **tego samego obowiązku** nie mogą zaczynać się w tym samym dniu lokalnym | „„Odkurzanie” ma już wykonanie w tym dniu (02.12.2026, 08:00–08:45).” |
| Rozszerzenie projektu | Żadne dwa wykonania nie mogą się nakładać w czasie, przedziały półotwarte `[startAt, endAt)` | „To wykonanie nakłada się na: Odkurzanie (02.12.2026, 08:00–08:45).” |

Przy edycji edytowany rekord jest pomijany przy sprawdzaniu konfliktów. Interpretację należy potwierdzić z prowadzącym.

## 4. Przechowywanie danych

- Biblioteka `expo-sqlite`: jeden plik bazy `chore-planner.db` w katalogu aplikacji. Dane zostają po zamknięciu i ponownym uruchomieniu aplikacji.
- `SQLiteProvider` w `_layout.tsx` otwiera bazę i przed wyświetleniem ekranów wywołuje `migrateDbIfNeeded`.
- Wersja schematu jest zapisana w `PRAGMA user_version`. Schemat z laboratorium 2 (wersja 1) obejmował już obie tabele, więc laboratorium 3 nie wymagało migracji.
- Daty są zapisywane jako tekst ISO 8601 w UTC wyłącznie przez `Date.toISOString()`. W tym formacie porównanie tekstów odpowiada porównaniu czasu, więc baza może sortować i filtrować po dacie. W UI daty są pokazywane w czasie lokalnym (`src/features/dates.ts`).
- Wartości trafiają do zapytań wyłącznie przez parametry `?`. Kierunek sortowania (`ASC`/`DESC`) jest wybierany z zamkniętego zbioru wartości w kodzie, nigdy z tekstu użytkownika.

## 5. Nawigacja

Expo Router. Główny stos zawiera dolne zakładki (`NativeTabs` z `expo-router/native-tabs`), ekrany szczegółów i formularze. Każda zakładka ma własny stos, bo natywne zakładki nie rysują nagłówka. Szczegóły otwierają się nad zakładkami, a formularze jako modale (`presentation: "modal"`).

```mermaid
flowchart LR
    subgraph Tabs["Dolne zakładki"]
        CL["/<br/>Obowiązki"]
        PL["/history<br/>Wykonania"]
    end
    CF["/chores/form<br/>modal: dodawanie / edycja (?id)"]
    CD["/chores/[id]<br/>szczegóły"]
    PF["/completions/form<br/>modal: dodawanie (?choreId) / edycja (?id)"]
    PD["/completions/[id]<br/>szczegóły"]

    CL -->|"+ w nagłówku"| CF
    CL -->|"stuknięcie"| CD
    CD -->|"Edytuj"| CF
    CD -->|"Dodaj wykonanie"| PF
    CD -->|"historia"| PD
    CD -->|"Usuń (dismissTo /)"| CL
    PL -->|"+ w nagłówku"| PF
    PL -->|"stuknięcie"| PD
    PD -->|"Edytuj"| PF
    PD -->|"nazwa obowiązku"| CD
    PD -->|"Usuń (back)"| PL
```

- Do szczegółów i edycji przekazywany jest tylko `id`; ekran sam odczytuje rekord z bazy, więc nie pokaże nieaktualnej kopii danych.
- Formularz ma w nagłówku „Anuluj” i „Zapisz”. Po zapisie (dodanie lub edycja) modal się zamyka (`router.back`), a ekran pod spodem odświeża dane i pokazuje komunikat (`setFlash`).
- Wyszukiwanie, sortowanie i filtry list są domyślnie ukryte i pokazują się po stuknięciu ikony w nagłówku. Gdy panel jest schowany, a filtr jest aktywny, nad listą widać pasek z podsumowaniem i przyciskiem „Wyczyść”.

## 6. Zarządzanie stanem i przepływ danych

Bez biblioteki globalnego stanu. Rodzaje stanu:

| Rodzaj | Gdzie | Przykład |
| --- | --- | --- |
| Stan formularza | `useState` w `ChoreForm` (`chores/form.tsx`), `CompletionForm` (`completions/form.tsx`) | wpisana nazwa, wybrany dzień i godziny, błędy pól, trwający zapis |
| Stan widoku listy | `useState` w ekranach list | fraza wyszukiwania, wybrany filtr i sortowanie |
| Stan odczytu | `useFocusQuery` | `loading`, `ready` z danymi, `error` |
| Komunikat po operacji | `setFlash` / `useFlashMessage` w `lib/useFocusQuery.ts` | „Zapisano wykonanie.”, „Usunięto obowiązek …” |
| Dane trwałe | SQLite | obowiązki i wykonania |

Jedynym źródłem prawdy jest baza. `useFocusQuery` pobiera dane przy każdym wejściu na ekran (`useFocusEffect`) oraz przy zmianie filtra, więc po powrocie z formularza lista i szczegóły pokazują aktualne dane bez przekazywania ich między ekranami. Termin kolejnego wykonania jest liczony przy odczycie, więc zmiana interwału albo usunięcie wykonania od razu zmienia termin.

`setFlash` przechowuje jeden komunikat w pamięci: ekran po udanej operacji ustawia go przed nawigacją, a ekran docelowy odbiera go przy wejściu i chowa po wyjściu.

## 7. Obsługa błędów

| Sytuacja | Zachowanie |
| --- | --- |
| Błędne dane w formularzu | Komunikat pod polem, czerwona ramka; zapis nie jest wykonywany |
| Naruszenie BR-01 (ten sam dzień, nakładanie się) | Komunikat pod polem daty lub godziny z nazwą i czasem kolidującego wykonania |
| Obowiązek usunięty w trakcie wypełniania formularza wykonania | „Wybrany obowiązek już nie istnieje.” pod wyborem obowiązku |
| Błąd zapisu w bazie | Komunikat nad przyciskiem, wpisane dane zostają, szczegóły techniczne w konsoli |
| Usunięcie obowiązku z wykonaniami | Po potwierdzeniu: „Nie można usunąć obowiązku, bo ma 3 wykonania. Usuń najpierw wykonania.”; obowiązek zostaje |
| Błąd odczytu listy lub szczegółów | Komunikat i przycisk „Spróbuj ponownie” |
| Pusta lista | Komunikat i przycisk dodawania; osobny komunikat, gdy brak wyników wyszukiwania lub filtra |
| Nieistniejący rekord | „Nie znaleziono …” i przycisk „Wróć do listy” |

## 8. Decyzje projektowe

| Decyzja | Wybrane rozwiązanie | Alternatywa | Uzasadnienie |
| --- | --- | --- | --- |
| Zarządzanie stanem | Hooki React + odczyt z bazy przy fokusie ekranu | Zustand, React Context | Jeden użytkownik i kilka ekranów; baza jako jedyne źródło prawdy eliminuje synchronizację kopii danych; brak dodatkowej zależności |
| Przechowywanie danych | `expo-sqlite` | AsyncStorage (klucz-wartość) | Relacja 1:N z kluczem obcym, warunki `CHECK`, filtrowanie i sortowanie w zapytaniu; moduł Expo SDK działa w Expo Go |
| Nawigacja | Expo Router: jeden stos, lista wykonań otwierana z listy obowiązków | Dolne zakładki Obowiązki / Wykonania | Mniej plików i konfiguracji (brak grupy `(tabs)` i ikon); kosztem jest jedno stuknięcie więcej do listy wykonań |
| Separacja logiki od UI | Warstwy: `app` / `features` / `lib` | Logika i SQL w komponentach ekranów | Reguły testowalne bez UI, jedna implementacja reguły dla dodawania i edycji |
| Wspólne formularze | Jeden ekran `form.tsx` na encję; edycję wyróżnia parametr `id` | Osobne trasy `new` i `[id]/edit` | Jedna walidacja, jeden wygląd i mniej plików; logika dostaje `id` albo `null` |
| Wyszukiwanie i sortowanie obowiązków | W logice (`filterAndSortChores`) | `LIKE` i `ORDER BY` w SQL | Termin jest wyliczany w aplikacji; `LIKE` w SQLite nie ignoruje wielkości polskich liter |
| Filtrowanie wykonań | W SQL (`WHERE`, `ORDER BY start_at`) | W logice | Wykonań będzie najwięcej; filtr po kluczu obcym i dacie korzysta z indeksów |
| Wybór daty i godziny | `@react-native-community/datetimepicker` | Pola tekstowe `RRRR-MM-DD`, `GG:MM` | Natywny picker bez błędów formatu; biblioteka w Expo SDK, działa w Expo Go |
| Komunikaty po operacji | `setFlash` (komunikat w pamięci) | Parametr trasy `created=1` (lab 2), biblioteka toastów | Działa także przy `router.back()`, bez dodatkowej zależności |
| Identyfikatory | `randomUUID()` z `expo-crypto` | Autoinkrementacja SQLite | Karta wymaga lokalnych UUID |
| Format dat | Tekst ISO 8601 w UTC | Liczba milisekund (epoch) | Czytelny podgląd bazy, poprawne porównania tekstowe |

**Ograniczenia decyzji:**

- Odczyt przy każdym wejściu na ekran wykonuje zapytanie nawet wtedy, gdy dane się nie zmieniły. Dla kilkudziesięciu rekordów jednego użytkownika koszt jest pomijalny.
- Wykonanie mieści się w jednym dniu: formularz ma jedną datę i dwie godziny, więc nie da się zapisać wykonania przechodzącego przez północ.
- Reguła „jeden dzień” zależy od strefy czasowej urządzenia. Po zmianie strefy wykonania mogą „przesunąć się” na inny dzień.
- Sprawdzenie konfliktów i zapis to dwa osobne zapytania. Przy jednym użytkowniku i jednym ekranie naraz nie prowadzi to do konfliktu, ale przy synchronizacji wielu urządzeń wymagałoby transakcji.
- Brak biblioteki UI: komponenty są pisane od zera, co wymaga samodzielnego pilnowania dostępności i spójności wyglądu (`theme.ts`).
