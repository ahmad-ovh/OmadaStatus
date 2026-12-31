<p align="center">
  <img src=".github/assets/banner.png" alt="A network switch with one port per Software Controller version. Cables are plugged in for 6.2.0 to 6.4.0 and unplugged for 6.5.0, because the 6.5.0 docs dropped POST /openapi/v1/msp/{mspId}/logs/alerts/resolve" width="100%" />
</p>

<h1 align="center">OmadaStatus</h1>

<p align="center">
  <strong>What TP-Link's Omada Open API docs say, what changed between versions, and where a real controller disagrees.</strong><br/>
  Unofficial, not affiliated with TP-Link.
</p>

<p align="center">
  <a href="https://omada.ahmad.ovh"><strong>Open the site</strong></a> ·
  <a href="https://omada.ahmad.ovh/changes">Version changes</a> ·
  <a href="https://omada.ahmad.ovh/live">Live tests</a> ·
  <a href="https://omada.ahmad.ovh/specs">Spec health</a> ·
  <a href="https://omada.ahmad.ovh/about">How it works</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="NOTICE.md">License</a>
</p>

<p align="center">
  <a href="https://github.com/ahmad-ovh/OmadaStatus/actions/workflows/ci.yml"><img src="https://github.com/ahmad-ovh/OmadaStatus/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
</p>

---

> **An upgrade can drop an API call your integration uses, and the changelog may not say so.**
> Compared with 6.4.0, the Software Controller 6.5.0 docs no longer contain 22 operations. The official changelog lists none of them, and 19 were not marked deprecated in 6.4.0.

## What you can check

| Page | Question it answers |
| :--- | :--- |
| [Lookup](https://omada.ahmad.ovh) | Which controller lines and versions document this operation? When does it sunset, and what replaces it? |
| [Version changes](https://omada.ahmad.ovh/changes) | What did a release add, remove, deprecate or alter? |
| [Live tests](https://omada.ahmad.ovh/live) | Does a real Software Controller return what the docs promise, and do 8 create, update and delete chains work? |
| [Spec health](https://omada.ahmad.ovh/specs) | What is wrong with each published OpenAPI file? Repaired 6.5.0 files are there to download. |

## What the data shows

| Finding | Result |
| :--- | :--- |
| Specs compared | 29 |
| Operations gone from the 6.5.0 docs and not in its changelog | 22, of which 19 were not marked deprecated |
| Read operations called on a live Software Controller 6.4 | 904 |
| Of those, returned a different type than documented | 14 |

For example, `GET /openapi/v1/{omadacId}/sites/{siteId}/port-schedules` is documented to return an array in `result`. The test controller returned an object.

## How it works

```mermaid
flowchart LR
    D["TP-Link API docs<br/>29 specs"] --> P["Daily audit job"]
    C["Throwaway Software Controller<br/>in Docker"] --> P
    L["Official changelog<br/>entered by hand"] --> P
    P -->|JSON| R["public/data<br/>in this repo"]
    R --> S["omada.ahmad.ovh"]
```

This repository holds the site and the data it is built from. Operations are matched across versions by method, path and `api-version`, so a renamed path parameter does not count as a change.

## Limits

* **Live results cover one controller.** Only the Software Controller 6.4 is tested, with no devices attached. They say nothing about hardware, cloud or Fusion controllers.
* **Not every read is called.** Operations that need a device, or an ID or input the test controller cannot provide, are skipped.
* **Undocumented is not the same as removed.** An operation missing from the docs may still work.
* **Documented is not the same as working.** A spec entry does not prove your controller supports the call.

## Use the data

Everything the site shows is plain JSON under [`public/data`](public/data), regenerated when TP-Link's docs change. It is also served with open CORS headers.

```bash
# Operations gone from the 6.5.0 docs that the changelog does not list
curl -s https://omada.ahmad.ovh/data/changelog-audit.json |
  jq -r '.[].unlistedRemoved[] | [.method, .path, .wasDeprecated] | @tsv'

# Live results by outcome
curl -s https://omada.ahmad.ovh/data/runtime.json | jq .summary
```

<details>
<summary>PowerShell</summary>

```powershell
$audit = Invoke-RestMethod https://omada.ahmad.ovh/data/changelog-audit.json
$audit.unlistedRemoved | Format-Table method, path, wasDeprecated

(Invoke-RestMethod https://omada.ahmad.ovh/data/runtime.json).summary
```

</details>

| File | Contents |
| :--- | :--- |
| `docs.json` | Published specs and the controllers they cover |
| `compatibility.json` | Every operation and the specs that document it |
| `diffs/` | Changes between consecutive versions |
| `changelog-audit.json` | Changes missing from the official changelog |
| `runtime.json` | Live test results: reads, plus create, update and delete chains under `writes` |
| `defects.json` | Defect counts per spec |
| `history.json` | When each version of a spec's content was first seen |
| `spec/6.5.0/` | Repaired OpenAPI files, one per `api-version` |

## Run it locally

Requires Node.js 22.23.4 or newer (CI uses 24) and pnpm 12.

```bash
git clone https://github.com/ahmad-ovh/OmadaStatus.git
cd OmadaStatus
pnpm install
pnpm dev            # http://localhost:4321
```

## Corrections

Results can be wrong. If one is, please [open an issue](https://github.com/ahmad-ovh/OmadaStatus/issues/new/choose) with the operation and what you saw. To change the site itself, read [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Copyright © 2026 Ahmad Suliman. Licensed under [AGPL-3.0](LICENSE) with [additional terms](NOTICE.md). You may use, change and share this work, but you must keep the credit to me, mark your changes, and publish your source under the same license, including when you run it as a website.

## Trademarks and TP-Link's documentation

Unofficial, not affiliated with TP-Link. Omada and TP-Link are trademarks of their owner. The repaired specs are derived from TP-Link's documentation, which remains theirs, and will be removed on request. My license does not cover TP-Link's material.
