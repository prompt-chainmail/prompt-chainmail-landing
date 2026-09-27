# Prompt Chainmail landing

Static marketing + rivet lab for Prompt Chainmail.

Also available in TypeScript ([`prompt-chainmail-ts`](https://github.com/prompt-chainmail/prompt-chainmail-ts)), Python ([`prompt-chainmail-py`](https://github.com/prompt-chainmail/prompt-chainmail-py)), Rust ([`prompt-chainmail-rs`](https://github.com/prompt-chainmail/prompt-chainmail-rs)), and models ([`prompt-chainmail-models`](https://github.com/prompt-chainmail/prompt-chainmail-models)).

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
