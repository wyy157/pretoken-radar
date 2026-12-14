# Contributing

Thanks for your interest in pretoken-radar. The project is small on purpose:
zero dependencies, Node.js ≥ 22, TypeScript sources run directly by Node.

## Getting started

```sh
git clone https://github.com/wyy157/pretoken-radar.git
cd pretoken-radar
npm test
node bin/pretoken-radar.ts --input examples/sample-snapshot.json
```

There is nothing to install. If `npm test` fails on a clean checkout, that is
a bug — please open an issue with your Node version.

## Ground rules

- **No new runtime dependencies** without discussing it in an issue first.
  The zero-dependency property is a feature.
- **Erasable TypeScript only.** Node's type stripping does not support
  enums, namespaces, or parameter properties. Stick to interfaces and type
  annotations, and import sibling modules with explicit `.ts` extensions.
- **The model is a contract.** Any change to scoring or filtering must
  update `docs/model.md` and the tests in the same pull request, and show
  the effect on `examples/sample-snapshot.json`.
- **Honest data only.** No hardcoded protocol boosts, no invented metrics,
  no scraping behind logins. Public DefiLlama data is the only source.
- **Research framing.** Contributions must keep the tool a research aid:
  verification checklists and safety warnings are welcome; instructions for
  gaming rewards or evading Sybil defenses are not.

## Pull requests

1. Fork, branch, and make the smallest change that solves the problem.
2. Add or update tests in `test/` (`node:test`, no framework).
3. Run `npm test` and one sample CLI run before pushing.
4. Fill in the PR template, including how you verified the change.

## Reporting bugs

Use the bug report template. For data oddities, include the protocol slug,
the snapshot or timestamp you used, and what DefiLlama itself shows — many
"bugs" are upstream data, and distinguishing the two helps everyone.

## Security

See [SECURITY.md](SECURITY.md) for how to report vulnerabilities privately.
