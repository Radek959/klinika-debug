# Backend playbook

## Kiedy używać

Użyj tego playbooka przy każdej zmianie w `apps/api`, `packages/domain`, `packages/api-contracts`, Prisma, migracjach, seedach, integracji laboratorium, autoryzacji, logach lub OpenAPI.

## Zasady

- Stos technologiczny: NestJS, Fastify, Prisma i MySQL.
- Publiczne API użytkownika jest wersjonowane pod `/api/v1`.
- Workspace użytkownika pobieraj z sesji lub tokenu, nigdy z payloadu requestu.
- Każda operacja na danych użytkownika musi zawierać izolację `workspaceId`.
- Endpointy nie ujawniają, czy zasób istnieje w innym workspace.
- Błędy mają jednolity format i zawierają `correlationId`.
- Każdy request otrzymuje `correlationId`; poprawny `X-Correlation-ID` klienta może zostać zachowany.
- Opisy OpenAPI, przykłady i komunikaty dla użytkownika pisz po polsku.
- DTO walidują strukturę requestu, a warstwa domenowa egzekwuje reguły biznesowe.
- Złożone zapisy, importy i zmiany statusów realizuj transakcyjnie.
- Migracje muszą być bezpieczne dla MySQL i możliwe do uruchomienia w Hostingerze.
- Idempotencję stosuj w wysyłce do laboratorium i ponownym przetwarzaniu callbacków.
- Logi nie mogą zawierać pełnego PESEL-u, dokumentu, adresu, kontaktu, wartości wyników ani sekretów.
- Integracje i `/admin` mają osobne uwierzytelnienie techniczne.
- `/admin` nie jest częścią publicznego API produktu ani uprawnień `STAFF`.
- Implementacja musi być zgodna z deploymentem na Hostingerze i ograniczeniami MySQL.

## Testy zależności ESM

Wspólne narzędzia `jest` 30, `ts-jest` i `@types/jest` są deklarowane w głównym
`package.json`, ponieważ korzystają z nich zarówno API, jak i pakiet domenowy.
Główny manifest deklaruje też Fastify razem z `@fastify/static`, aby typy pluginu
i serwera rozwiązywały się względem tej samej wersji w workspace'ach.

`@fastify/static` korzysta z pakietu ESM `content-disposition`, a middleware
adaptera Nest/Fastify z zagnieżdżonego `path-to-regexp` 9. Konfiguracja
`apps/api/test/jest-e2e.json` przepuszcza te pakiety, także w zagnieżdżonych
`node_modules`, przez transformację JavaScript w `ts-jest`; pozostałe zależności
pozostają pomijane. Dzięki temu testy działają też na Node.js 22, gdzie Jest nie
obsługuje natywnie `require(esm)` tak jak na Node.js 24.9+.
Test `static-assets.e2e-spec.ts` sprawdza rzeczywiste serwowanie i pobieranie pliku
przez plugin, bez mockowania zależności i bez bazy danych. Można go uruchomić osobno:

```powershell
node node_modules/jest/bin/jest.js --config apps/api/test/jest-e2e.json --runInBand --runTestsByPath apps/api/test/static-assets.e2e-spec.ts
```

Test `fastify-adapter.e2e-spec.ts` sprawdza start adaptera oraz wykonanie middleware
przed kontrolerem bez bazy danych. Uruchom oba testy także na Node.js 22 używanym
w CI, gdy zmieniają się zależności ESM adaptera.

## Poprawki bezpieczeństwa zależności pośrednich

Główny manifest utrzymuje jawne override'y dla niepoprawionych zakresów zależności:

- `babel-plugin-istanbul` 8 i `test-exclude` 8 korzystają z nowego API `glob`;
  razem z Jestem 30 pozwalają usunąć `glob` 7 bez podmieniania jego starego API;
- `glob` 14 oraz `minimatch` 11 (wyłącznie dla gałęzi 7–10) usuwają podatne
  wersje obsługujące wzorce; gałąź `minimatch` 3 pozostaje na swoim API;
- `brace-expansion` 1 oraz `effect` 3 dostają poprawione wydania w tej samej
  głównej wersji, także gdy zależność nadrzędna przypina starsze wydanie.

Zmiany tych override'ów sprawdzaj przez `npm audit`, czyste `npm ci`,
`npm run verify:pr`, testy integracyjne i próbę uruchomienia pokrycia kodu Jesta.

## Checklista

- Czy `workspaceId` pochodzi z sesji i występuje we wszystkich zapytaniach do danych użytkownika?
- Czy przypadek obcego workspace'u zwraca bezpieczny błąd, zwykle `404`?
- Czy request i błąd mają `correlationId`?
- Czy DTO i reguły domenowe odróżniają błąd struktury od naruszenia reguły biznesowej?
- Czy operacja wymagająca atomowości używa transakcji?
- Czy migracja nie niszczy danych i działa na pustej bazie?
- Czy mechanizm jest idempotentny tam, gdzie wymaga tego dokumentacja?
- Czy logi są zamaskowane i nie zawierają sekretów?
- Czy OpenAPI jest po polsku i opisuje realny kontrakt?
- Czy testy jednostkowe pokrywają reguły domenowe?
- Czy testy integracyjne pokrywają endpointy, izolację workspace'u i najważniejsze błędy?
- Czy testowa baza jest zabezpieczona przed przypadkowym użyciem bazy developerskiej lub produkcyjnej?
