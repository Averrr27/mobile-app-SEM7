# Bezpieczeństwo, prywatność i dostępność: MOB-027 ChorePlanner

## 1. Przetwarzane dane

Aplikacja działa dla jednego użytkownika, bez konta, backendu i połączeń sieciowych. Wszystkie dane są w lokalnej bazie SQLite (`chore-planner.db`, `expo-sqlite`).

| Dane | Cel | Czy niezbędne |
| --- | --- | --- |
| Nazwa obowiązku i interwał w dniach | Lista obowiązków, termin kolejnego wykonania (BR-02) | Tak, to treść karty MOB-027 |
| Data i godziny wykonania (`startAt`, `endAt`, ISO 8601 w UTC) | Historia, reguła braku nakładania się (BR-01), termin | Tak; godziny zamiast samej daty z karty są potrzebne do BR-01 |
| Uwagi do wykonania (opcjonalne, do 500 znaków) | Notatka użytkownika | Nie; pole opcjonalne, puste nie jest zapisywane |
| Identyfikatory UUID (`randomUUID()` z `expo-crypto`) | Klucze rekordów | Tak, technicznie |

Aplikacja nie zbiera danych osobowych, lokalizacji, kontaktów ani identyfikatorów urządzenia i nie prosi o uprawnienia systemowe: `app.json` nie deklaruje `android.permissions`, a użyte biblioteki (SQLite, wybór daty, ikony) nie wymagają uprawnień użytkownika. Mimo to treść nazw i uwag jest wpisywana dowolnie, więc może zawierać dane osobowe (np. imiona domowników) albo informacje o rytmie dnia (kiedy nikogo nie ma w domu).

## 2. Zagrożenia i zabezpieczenia

| Zagrożenie | Skutek | Zabezpieczenie w projekcie |
| --- | --- | --- |
| Utrata danych (usunięcie aplikacji, wyczyszczenie danych Expo Go, uszkodzenie telefonu) | Utrata całej historii wykonań | Brak eksportu; częściowo chroni kopia zapasowa systemu (`android.allowBackup` domyślnie `true`, kopia w Google Drive). Ograniczenie opisane w p. 3 |
| Przypadkowe usunięcie danych | Nieodwracalna utrata obowiązku lub wykonania | Potwierdzenie każdego usunięcia (`Alert` z „Anuluj” / „Usuń”); usunięcie obowiązku z wykonaniami zablokowane w logice (BR-04) i w bazie (`ON DELETE RESTRICT`) |
| Dostęp do danych przez osobę z dostępem do odblokowanego telefonu albo do kopii zapasowej | Odczyt nazw, uwag i godzin wykonań | Dane tylko w piaskownicy aplikacji, bez wysyłania na serwer; aplikacja nie zbiera danych, których nie potrzebuje |
| Niespójne lub złośliwe dane wejściowe (np. tekst zamiast liczby, bardzo długie uwagi, znaki specjalne w nazwie) | Błędne terminy, błąd zapytania, wstrzyknięcie SQL | Walidacja w logice (`validateChoreInput`, `validateCompletionInput`, limity długości), ograniczenia `CHECK` w bazie, wyłącznie zapytania z parametrami `?` |
| Sekrety lub dane w repozytorium | Wyciek kluczy lub danych | Projekt nie używa kluczy API ani usług zewnętrznych; `.gitignore` wyklucza `.env*.local`, klucze podpisu (`*.jks`, `*.p8`, `*.p12`, `*.key`, `*.pem`) i wygenerowane foldery natywne |

## 3. Ograniczenia

- Baza nie jest szyfrowana. `expo-sqlite` obsługuje SQLCipher (opcja `useSQLCipher` w pluginie), ale według dokumentacji nie działa on w Expo Go, a dane aplikacji nie są wrażliwe na tyle, żeby uzasadniać własny build.
- Kopia zapasowa systemu (`allowBackup`) chroni przed utratą danych, ale wynosi je poza urządzenie do konta Google użytkownika. Zostawiłem domyślne `true`, bo utrata historii jest dla użytkownika większym ryzykiem niż ujawnienie listy obowiązków. Przy danych wrażliwych należałoby ustawić `false`.
- Brak eksportu i importu danych.

## 4. Dostępność i aspekt etyczny

Audyt dostępności (laboratorium 4):

| Kontrola | Stan przed | Zmiana |
| --- | --- | --- |
| Kontrast tekstu (WCAG 1.4.3, min. 4.5:1) | Niebieski tekst na jasnoniebieskim tle (aktywny filtr, „Wyczyść”, znacznik „Do wykonania”): 4.12:1 | Kolor `primary` z `#2f6fde` na `#2a63c9`: 4.91:1 na jasnoniebieskim, 5.64:1 na białym |
| Kontrast granic kontrolek (WCAG 1.4.11, min. 3:1) | Obramowanie pól formularza, steppera i przycisków wyboru `#e1e2e6`: 1.29:1 | Nowy kolor `inputBorder` `#868892`: 3.53:1; jasny `border` został tylko dla separatorów |
| Wielkość obszarów dotyku (WCAG 2.5.5, 44 x 44, poziom AAA) | „Wyczyść” w pasku filtrów, czyszczenie wyszukiwania i zamykanie arkusza: ok. 34-40 pt | Minimalna wysokość 44 pt lub powiększony `hitSlop` |
| Etykiety dla czytnika ekranu | Przyciski steppera opisane tylko „Zmniejsz” / „Zwiększ”, „Wyczyść” bez wskazania, co czyści | „Zmniejsz: Powtarzaj co”, „Zwiększ: Powtarzaj co”, „Wyczyść filtry” |
| Potwierdzenie usunięcia | Jest dla obowiązku i wykonania | Bez zmian |
| Komunikaty błędów | Pod polem, w kolorze `danger`, z `accessibilityLiveRegion` | Bez zmian |

Po audycie aplikacja dostała nową paletę „Las i bursztyn” (leśna zieleń, rdza, bursztyn, wrzos). Każdy status ma własną parę kolorów i ponownie sprawdziłem kontrast:

| Para kolorów | Kontrast |
| --- | --- |
| `primary` `#2e5b3e` na tle `#f8f8f3` / na `primaryBackground` `#dfeadf` | 7.35:1 / 6.33:1 |
| Zaległe: `danger` `#8e3a1e` na `#f4e0d6` | 5.94:1 |
| Dziś: `#7c4f00` na `#fbe7b8` | 5.79:1 |
| Do wykonania: `#6b4a7a` na `#efe6f2` | 5.99:1 |
| Nadchodzące: `#4f5a50` na `#e6eae2` | 5.92:1 |
| `muted` `#5a6358` na `surface` `#eceee4` | 5.33:1 |
| `inputBorder` `#7f8576` na tle / na `surface` | 3.57:1 / 3.25:1 |

Kontrast policzono wzorem luminancji względnej z WCAG 2.1 dla par kolorów z `src/components/theme.ts`. Kryteria 1.4.3 i 1.4.11 są na poziomie AA, 2.5.5 na poziomie AAA (przyjąłem je jako cel, bo palec jest mniej precyzyjny niż kursor).

Aspekt etyczny: aplikacja ma pomagać w organizacji, a nie wywoływać presję. Zaległe obowiązki są oznaczone kolorem i tekstem („zaległe 2 dni”), bez powiadomień, liczników „serii” ani komunikatów zawstydzających. Status jest przekazany tekstem, a nie samym kolorem, więc jest czytelny także dla osób z zaburzeniami rozpoznawania barw.
