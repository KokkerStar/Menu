# T01 — Szkielet aplikacji z testami i CI

Gałąź: `t01-szkielet`

## Cel

Pusta, działająca aplikacja Vite + TypeScript z testami (Vitest), lintem (ESLint) i CI w GitHub Actions. Na ekranie jest tylko nagłówek „Menu”. Na tym szkielecie oprzemy kolejne zadania.

## Zakres

1. Projekt Vite + TypeScript (vanilla, bez frameworka UI).
   - `index.html` z `<html lang="pl">`, meta viewport, tytułem „Menu” i `<div id="app">`.
   - `src/main.ts` renderuje w `#app` nagłówek `<h1>Menu</h1>`.
   - `src/style.css` z minimalnym, czytelnym stylem bazowym (font systemowy, marginesy, `max-width` treści).
   - `vite.config.ts` z `base: './'` (pod przyszły hosting na GitHub Pages).
2. TypeScript: `tsconfig.json` w trybie `strict`.
3. Testy: Vitest.
   - Przykładowa czysta funkcja `src/domain/appTitle.ts`, eksportująca `appTitle(): string`, która zwraca `"Menu"`.
   - Test `src/domain/appTitle.test.ts`.
   - `main.ts` korzysta z `appTitle()`.
4. Lint: ESLint (flat config `eslint.config.js`) z `typescript-eslint` (konfiguracja zalecana).
5. Skrypty w `package.json`:
   - `dev` → `vite`
   - `build` → `tsc --noEmit && vite build`
   - `preview` → `vite preview`
   - `test` → `vitest run`
   - `lint` → `eslint .`
   - `typecheck` → `tsc --noEmit`
6. CI: `.github/workflows/ci.yml`.
   - Uruchamia się przy `pull_request` i `push` na `main`.
   - Node 22, `actions/checkout`, `actions/setup-node` z cache npm.
   - Kroki: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
7. `.gitignore`: dopisz `node_modules/` i `dist/`. Zostaw istniejący wpis `.env`.
8. `package-lock.json` musi powstać (przez `npm install`), bo CI używa `npm ci`.

## Pliki, które wolno zmienić lub utworzyć

- `package.json`, `package-lock.json`
- `tsconfig.json`, `vite.config.ts`, `eslint.config.js`
- `index.html`
- `src/main.ts`, `src/style.css`, `src/vite-env.d.ts`
- `src/domain/appTitle.ts`, `src/domain/appTitle.test.ts`
- `.github/workflows/ci.yml`
- `.gitignore`

Nie zmieniaj innych plików, w szczególności `AGENTS.md`, `CLAUDE.md`, `PLAN.md`, `docs/` i `.claude/`.

## Kryteria akceptacji

- [ ] `npm ci` przechodzi na czystym klonie.
- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą bez błędów.
- [ ] `npm test` uruchamia co najmniej 1 test i ten test przechodzi.
- [ ] `npm run dev` pokazuje stronę z nagłówkiem „Menu”.
- [ ] Workflow CI zawiera wszystkie kroki z punktu 6.
- [ ] Brak sekretów i brak zbędnych zależności (tylko: `vite`, `typescript`, `vitest`, `eslint`, `@eslint/js`, `typescript-eslint`, ewentualnie `globals`).
- [ ] Budowniczy nie używał gita.
