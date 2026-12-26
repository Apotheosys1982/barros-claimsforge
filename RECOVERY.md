# Recover ClaimsForge v0.5.1

Download the four attached files from the [release](https://github.com/Apotheosys1982/barros-claimsforge/releases/tag/v0.5.1) into an empty folder. Use the explicitly named tarball for the checksum test. GitHub also generates its own source links.

```sh
shasum -a 256 -c SHA256SUMS
git clone --branch v0.5.1 claimsforge-v0.5.1.bundle recovered
cd recovered
git rev-parse HEAD
git bundle verify ../claimsforge-v0.5.1.bundle
python3 - <<'PY'
import hashlib, json, pathlib, subprocess
inv = json.loads(pathlib.Path('../source-inventory.json').read_text())
assert subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip() == inv['commit']
assert set(subprocess.check_output(['git','ls-files'],text=True).splitlines()) == set(inv['files'])
for name, record in inv['files'].items():
    data = pathlib.Path(name).read_bytes()
    assert len(data) == record['bytes'] and hashlib.sha256(data).hexdigest() == record['sha256'], name
print('Verified', len(inv['files']), 'files')
PY
cd 04_Apps/Sandbox
npm ci --ignore-scripts
npm run build
npm start
```

A source-only alternative is `tar -xzf claimsforge-v0.5.1.tar.gz` followed by the sandbox build in the extracted tree. The bundle retains history and the prior tag. Neither archive includes node_modules, private records or controlled dependency archives. A cold npm install needs registry access. A populated cache can support `npm ci --offline --ignore-scripts`.

Open http://127.0.0.1:4176 and exercise a scan. In another terminal run `npm test` in the sandbox directory. Compare built files with [the release receipt](BLACKBOX.json). The hosting service consumes `_headers` as configuration and may add a hosting comment to HTML.

## Separately authorized local training

Follow [controlled recovery](DOCUMENTS.md#controlled-recovery) for the root application. Check the runtime digest before installation. Stop on mismatch. Keep the synthetic data directory separate and back it up before changing versions. Restore a prior training version in a fresh directory from tag v0.5.0 and its matching authorized dependency. Browser demo decisions are temporary and cannot be restored. Never publish an application data directory or a root service build to the sandbox.
