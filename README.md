# Prompt Chainmail landing

Static marketing + rivet lab for Prompt Chainmail.

```bash
npm install
npm run docs:generate
npm run dev
npm test
npm run build
```

`npm run docs:generate` rebuilds `public/docs/rivets.json` from the pinned `@prompt-chainmail/prompt-chainmail` package plus `src/docs/rivets.overlay.json`.

`npm run docs:generate -- --update` stamps the catalog model pin from the sibling `prompt-chainmail-ts` checkout (`classifier-model-version.json` + manifest sha256).

Routes live in `src/routes.json`.
