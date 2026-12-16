# T06 — Publikacja na GitHub Pages

Gałąź: `t06-github-pages`. Wymaga zmergowanego T05.

## Cel

Po każdym merge do `main` strona automatycznie publikuje się na GitHub Pages pod adresem `https://kokkerstar.github.io/Menu/`. W repo jest krótki `README.md`.

## Zakres

1. `.github/workflows/deploy.yml`:
   - uruchamia się przy `push` na `main` oraz ręcznie (`workflow_dispatch`),
   - `permissions`: `contents: read`, `pages: write`, `id-token: write`,
   - `concurrency`: grupa `pages`, `cancel-in-progress: false`,
   - job `build`: `actions/checkout`, `actions/setup-node` (Node 22, cache npm), `npm ci`, `npm test`, `npm run build`, `actions/configure-pages`, `actions/upload-pages-artifact` z `path: dist`,
   - job `deploy` (`needs: build`, `environment: github-pages` z `url` ze strony): `actions/deploy-pages`.
   - Workflow nie używa żadnych sekretów poza wbudowanym tokenem GitHuba.
2. `index.html`:
   - `<meta name="description" content="Moja karta dań — wybierz, co dziś zjeść.">`,
   - `<meta name="theme-color">` w kolorze tła strony.
3. `README.md` (po polsku, krótko):
   - czym jest Menu i link do strony,
   - komendy (`npm ci`, `npm run dev`, `npm test`, `npm run lint`, `npm run build`),
   - informacja, że dane są tylko w przeglądarce na danym urządzeniu,
   - odnośniki do `PLAN.md` i `AGENTS.md`.
4. `vite.config.ts` zostaje bez zmian (`base: './'` działa pod `/Menu/`). Budowniczy tylko sprawdza, że build w `dist/` ma ścieżki względne.

## Krok ręczny (Człowiek, jednorazowo)

W GitHubie: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Bez tego workflow publikacji się nie powiedzie. Architekt przypomni o tym w PR.

## Pliki, które wolno zmienić lub utworzyć

- `.github/workflows/deploy.yml`
- `index.html`
- `README.md`

## Kryteria akceptacji

- [ ] `npm run lint`, `npm run typecheck`, `npm test` i `npm run build` przechodzą.
- [ ] `deploy.yml` ma uprawnienia, kroki i joby z punktu 1 i nie zawiera sekretów.
- [ ] `dist/index.html` odwołuje się do zasobów przez `./assets/...`.
- [ ] `README.md` zawiera opis, link i komendy.
- [ ] Po merge i włączeniu Pages strona działa pod `https://kokkerstar.github.io/Menu/` (sprawdza Człowiek lub Architekt po merge).
