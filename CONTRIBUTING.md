# Contributing

Use Node.js 24 or newer. The examples and tests run with Node built-ins. No dependency installation, account or wallet is required for offline development.

```sh
npm test
npm run demo
```

For a different board, try `node examples/offline.mjs c800`. It has one light-flipping move to solve.

Keep changes focused. Add an offline regression test when changing the transport, session lifecycle, owner permissions or tool handling. Run live examples only with your own test profile and explicit approval. Keep CI offline during tests.

For tool changes, explain how new inputs are validated and what the client does if the owner takes control. For documentation, use relative links and sample data. Never include a real pairing code or session in an issue, PR, recording or test fixture.

See the [security policy](SECURITY.md) for private reports.
