# Security policy

## Supported versions

Only the latest release on the `main` branch is supported. pretoken-radar is
a read-only research tool: it fetches public data, writes local report files,
and never asks for keys, seeds, or wallet connections. Anything claiming to
be pretoken-radar that asks for those is a scam.

## Reporting a vulnerability

Please report security issues privately through GitHub's
[private vulnerability reporting](https://github.com/wyy157/pretoken-radar/security/advisories/new)
instead of opening a public issue. Include:

- what you found and where (file, command, or generated dashboard),
- steps to reproduce, ideally with a small snapshot file,
- the impact you believe it has.

You can expect an acknowledgement within a few days. Fixes land on `main`
with a changelog entry; there is no separate security release train at this
project's size.

## Scope notes

- The dashboard renders third-party protocol names and URLs from public
  data. It builds DOM nodes with `textContent` (never `innerHTML` with
  untrusted data) and escapes `</` in the embedded data file; reports of
  ways around that are in scope.
- Incorrect rankings are model/data issues, not security issues — open a
  normal issue for those.
