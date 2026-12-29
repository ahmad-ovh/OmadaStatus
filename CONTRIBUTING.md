# Contributing to OmadaStatus

Corrections are the most useful contribution. If a result here doesn't match what your controller does, [open an issue](https://github.com/ahmad-ovh/OmadaStatus/issues/new/choose).

## Ground rules

1. **Real data only.** Every number and claim on the site must come from TP-Link's published docs or a real controller. No examples or placeholders.
2. **Don't edit `public/data` by hand.** A daily job generates it and would overwrite your change. Open an issue instead, so the cause can be fixed.
3. **No private details.** Remove API keys, controller IDs, site IDs and public IP addresses from issues, commits and screenshots.
4. **Keep it unofficial.** The "Unofficial, not affiliated with TP-Link" notice stays on every page. Don't add TP-Link logos or branding.
5. **Everyone can use it.** Status is never shown by color alone. Pages must work with a keyboard, at 375 px wide, and in dark and light themes.

## Run it locally

You need Node.js 24 and pnpm 12. In PowerShell:

```powershell
pnpm install
pnpm dev      # http://localhost:4321
pnpm build    # type check and production build
```

`pnpm build` must pass before you open a pull request.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/), with one change per commit:

* `fix: keep long paths inside the row on phones`
* `feat: filter changes by operation name`
* `docs: explain how operations are matched`

For anything larger than a small fix, open an issue first so we can agree on the approach.

## License of your contribution

The project is licensed under [AGPL-3.0 with additional terms](NOTICE.md). You keep the copyright in what you contribute. By opening a pull request, you confirm that:

* you wrote the change or have the right to submit it
* you license it under the same license and terms
* you allow Ahmad Suliman to also license it on other terms as part of this project
