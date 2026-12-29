# OmadaStatus

An unofficial reference for TP-Link's Omada Open API, at [omada.ahmad.ovh](https://omada.ahmad.ovh). Not affiliated with TP-Link.

- **Look up** any operation to see which controller lines and versions document it, when it sunsets and what replaces it.
- **Version changes** list what each release added, removed, deprecated or altered.
- **Live tests** compare a real Software Controller's responses with the docs.
- **Spec health** counts defects in each published spec and offers a repaired 6.5.0 copy.

## Use the data

Everything the site shows is plain JSON under [`public/data`](public/data), regenerated when TP-Link's docs change.

| File | Contents |
|---|---|
| `docs.json` | Published specs and the controllers they cover |
| `compatibility.json` | Every operation and the specs that document it |
| `diffs/` | Changes between consecutive versions |
| `changelog-audit.json` | Changes missing from the official changelog |
| `runtime.json` | Live test results |
| `defects.json` | Defect counts per spec |
| `spec/6.5.0/` | Repaired OpenAPI files, one per `api-version` |

## Run it locally

Requires Node.js 22+ and pnpm 12.

```powershell
pnpm install
pnpm dev
```

## Corrections

Results can be wrong. If one is, please [open an issue](https://github.com/ahmad-ovh/OmadaStatus/issues) with the operation and what you saw.

Omada and TP-Link are trademarks of their owner. The repaired specs are derived from TP-Link's documentation, which remains theirs, and will be removed on request.
