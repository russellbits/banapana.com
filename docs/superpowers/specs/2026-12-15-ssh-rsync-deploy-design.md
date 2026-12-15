# Deploy over SSH with rsync — Design

**Date:** 2026-12-15
**Status:** implemented and verified in production 2026-12-15

## Intent

Replace the FTP deploy with **rsync over SSH**, driven by GitHub Actions on `trunk`. The site is currently uploaded by `scripts/deploy.js` using the `ftp-deploy` package, which sends the FTP password and the site content **in cleartext**, re-uploads the entire `build/` on every deploy, and runs with `deleteRemote: false` so remote files are never removed. The adjacent `brotherdustfish-com` project already deploys with rsync over SSH and the operator has confirmed this host supports SSH.

The change is one transport swap plus the deletion of the FTP path it replaces. No content, build, routing, or visual change.

## Goals

- Deploy `./build` to the host over SSH on every push to `trunk`, with key-based auth and encrypted transport.
- Make the remote **mirror** the build (`--delete`) so orphaned files stop accumulating forever.
- Keep the two safeguards already established in the workflow: the **fail-fast secrets guard** and the **unit test gate**.
- Remove the FTP deploy path entirely: `scripts/deploy.js`, the `deploy` npm script, and the now-unused `ftp-deploy` and `dotenv` devDependencies.
- Verify the transport **before** arming deletion, so a failure has one cause rather than two.

## Non-goals

- **No change to the build.** `astro.config.mjs`, `outDir: './build'`, the site URL, the markdown pipeline and the five tag redirects all stay exactly as they are.
- **No change to content, routing, or styling.**
- **Not migrating `brotherdustfish-com`** in this change. Its workflow pins `burnett01/rsync-deployments@7.0.1` (current is `9.0.4`) and does not set `strict_hostkeys_checking`, which **defaults to `false`** — meaning that repo currently does not verify the host key and is MITM-exposed. Worth fixing, but in its own change.
- **No staging environment**, no deploy targets beyond the one host.
- **No change to `SHOW_DRAFTS`**, which remains a local-dev convenience. A production build already excludes `status: draft` entries because `import.meta.env.DEV` is false.

## Approaches considered

**A — Plain `rsync` and `ssh` in a `run:` step. Chosen.**
The `ubuntu-latest` runner already ships both binaries. This drops a third-party Docker action, keeps host-key policy explicit and correct, and makes the pre-delete `--dry-run` audit a one-line conditional. It deviates from the sibling repo's workflow deliberately; consistency between the two repos is worth less here than not inheriting an unverified-host-key default.

**B — Reuse `burnett01/rsync-deployments`, as the sibling does.**
Rejected. It is a Docker action (`using: docker`), so it adds container start-up cost and a third-party dependency for something the runner can already do. It also carries the `strict_hostkeys_checking: 'false'` default, which the sibling silently inherits. Reusing it at the sibling's pinned `7.0.1` would mean adopting a version three majors behind current.

**C — Keep FTP, add `deleteRemote: true` and/or FTPS.**
Rejected. `ftp-deploy` still re-uploads everything on every deploy, deletion would still be non-atomic, and the operator has confirmed SSH is available. Adding FTPS would secure the password but not fix the orphan or efficiency problems.

## Constraints and findings from recon

- **The remote docroot is dedicated to this site** — confirmed by the operator. This is what makes `--delete` safe; had anything else shared the directory, a first mirrored deploy would have erased it.
- **The remote holds an unknown number of orphans.** The site has deployed with `deleteRemote: false` since inception. `astro.config.mjs` documents the symptom directly: five tag redirects exist because "deploy keeps remote files", and a sixth (`/tags/marshall_mcLuhan`) is deliberately omitted because of a case collision. After the first mirrored deploy those frozen listings finally go away.
- `scripts/deploy.js` is the **only** file in `scripts/` and the **sole** consumer of both `ftp-deploy` and `dotenv`. Removing it makes both devDependencies dead.
- `AGENTS.md` documents the FTP deploy in four places: the commands table (line 37), the project-structure tree (line 55), the environment section (line 93), and the deployment section (line 97).
- The runner ships `rsync` and `ssh`, so no additional tooling step is needed.
- **Phase 0 verified against the host on 2026-12-15.** SSH answers on the default **port 22**, so the optional `SSH_PORT` secret is not needed. The remote has **`/usr/bin/rsync`, version 3.1.2, protocol 31** — this is the precondition most likely to sink the approach, because rsync requires the binary on *both* ends, and some shared hosts offer SFTP without it. The deploy user's home is **`/home/tropedc`**.
- The remote rsync (3.1.2, protocol 31) is older than the runner's (3.2.x). The client negotiates down to the server's protocol, and `--delete` semantics are unchanged across this gap, so no switch needs adjusting for it.
- **Key auth verified end to end on 2026-12-15.** The deploy key authenticates as `tropedc@troped.com` with `IdentitiesOnly=yes` against the pinned ed25519 host key. The server identifies as **LiteSpeed** and runs **OpenSSH 7.4**.
- **Resolved values:** `SSH_HOST=troped.com`, `SSH_USERNAME=tropedc`, `TARGET_DIR=/home/tropedc/domains/banapana.com/public_html`.
- **The docroot is `public_html`, one level below the domain folder.** `/home/tropedc/domains/banapana.com/` also holds `stats/`, `logs/`, `.htpasswd/`, `public_ftp/`, and a `private_html -> ./public_html` symlink. An earlier working assumption that `TARGET_DIR` was the domain folder itself would have mirrored the build over all of those and destroyed the live site, its stats, and its password protection. The FTP config's `FTP_PATH=/public_html` was the clue: that account was chrooted to the domain folder, so the path was relative to it.
- `npm run test:unit` is 42 tests across 2 files in the `node`-environment vitest project, taking ~300ms and needing no browser.
- The repo already required a `.npmrc` workaround for a stale `storybook-astro` astro peer range; unrelated to this change but it is why `npm ci` works at all.

## Design

### Workflow

`.github/workflows/deploy.yml` keeps its current shape and step order, with the upload step replaced:

1. `actions/checkout@v7`
2. **Secrets guard** — now checks the SSH set, naming every missing variable in one error
3. `actions/setup-node@v7` (Node 22, the `engines` floor)
4. `npm ci`
5. `npm run test:unit`
6. `npm run build`
7. **rsync over SSH** (replaces the FTP upload)

The guard keeps failing *before* install and build, so a configuration mistake costs seconds rather than a full build.

### Secrets

| Secret | Required | Notes |
| :--- | :--- | :--- |
| `SSH_HOST` | yes | |
| `SSH_USERNAME` | yes | |
| `SSH_PRIVATE_KEY` | yes | the ed25519 private key, generated below |
| `TARGET_DIR` | yes | absolute remote docroot |
| `SSH_KNOWN_HOSTS` | yes | the server's pinned ed25519 host key; see below |
| `SSH_PORT` | no | not needed — the host answers on 22 |

Names match the sibling repo's for the four shared values, so the two repos stay legible side by side.

**Host key pinning.** Rather than the sibling's trust-on-first-use (or worse, verification disabled), the workflow writes a pinned `known_hosts` entry from `SSH_KNOWN_HOSTS` and sets `StrictHostKeyChecking=yes`. This is strictly stronger and costs one secret.

### Switches

`-avz --delete`, with `--dry-run` appended when the workflow is dispatched manually with the `dry_run` input. (`-a` already implies `-r`.) The input exists so the deletion audit can be repeated later, not just once.

### Delete audit (run 2026-12-15, before arming deletion)

Once SSH worked, the audit was run straight against the host rather than waiting for a workflow `--dry-run`: the live `public_html` tree was compared with a local `npm run build`. Remote 416 files, local build 418, and **12 remote files are absent from the build** — the complete set `--delete` would remove:

| Path | Verdict |
| :--- | :--- |
| `styles/house.css`, `styles/article.css`, `styles/uberlinks.css` | Correct — superseded by the SCSS migration |
| `styles/linktip-arrow.svg`, `styles/linktip-bubble.svg`, `styles/tooltip-bubble.svg` | Correct — the three SVGs the SCSS design already found unreferenced |
| `_astro/_..DbOqkHg-.css` | Correct — orphaned hashed asset from an earlier build |
| `tags/marshall_mcLuhan/index.html` | Expected — old-cased tag directory. The build emits lowercase `marshall_mcluhan`, which does not exist on the server yet, so this is the case collision `astro.config.mjs` documents. Old-cased URLs will 404 afterwards; see the note below. |
| `the-hyperarticle/{index.html,article.php,animations.css,animations.js}` | A server-only PHP artifact, in neither the repo nor the build. Operator reviewed and confirmed it should be removed. |

This is what the audit was for, and it earned its keep twice: it found a hand-placed PHP application that no build step would ever reproduce, and it caught `TARGET_DIR` pointing one level above the real web root.

### Found in passing (out of scope)

Neither is caused by this change, and neither is fixed here:

- **`public/.htacess` is misspelled.** Apache and LiteSpeed read `.htaccess`; the tracked file is `.htacess`, so it is inert. Its `ErrorDocument 404 /404.html` therefore does nothing — and `/404.html` is not in the build anyway, because there is no `src/pages/404.astro`. The site serves the server's default 404. HTTPS forcing and `www` canonicalisation are unaffected: the host does both at the server level.
- **`astro.config.mjs` sets `site: 'https://www.banapana.com'`, but the host 301s `www` to non-`www`.** Every URL in `rss.xml` therefore advertises `www` and costs a redirect hop. The `site` value should probably be `https://banapana.com`.
- **`tags/marshall_mcLuhan` needs a server-side redirect.** `astro.config.mjs` says this one "needs a server-side redirect, which this static/FTP deploy has no place to put" — but that was only true because the FTP deploy could not write a config file. Now that deploy runs over SSH, a real `.htaccess` with that redirect is possible, and would also let the misspelled file above be fixed. Worth a follow-up.

### Sequencing

Two commits, so that a failure at each stage has a single cause:

1. **Commit A — transport only.** rsync with `-avzr`, no `--delete`. A push proves SSH auth, the pinned host key, and the upload path all work, and deletes nothing. Zero risk.
2. **Commit B — arm deletion.** Add `--delete`. Before the first real mirrored deploy, dispatch a `dry_run` and review exactly what would be removed.

The FTP path is removed in Commit A. It remains recoverable from git history, and Commit A's deploy is itself the proof the replacement works before the old one is gone.

### Keypair

An **ed25519** keypair generated 2026-12-15, dedicated to deploys and to this repo:

```
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPdHgjvPw1eL1qDj0Zy189zNM5IPXfMh4X08T3Ke/sMu banapana-deploy-github-actions
SHA256:YSW1Mm2PgJyQ6nk13zj+k4LljZT7aBeBWygyRMGgOJE
```

No passphrase, as required for non-interactive CI. The public key is installed in `tropedc@troped.com:~/.ssh/authorized_keys`, with `~/.ssh` at `700` and the file at `600`. Home is `710` and must stay that way: sshd requires it not be group- or world-*writable*, but it must remain *traversable* by the web server, so `chmod 700 ~` would take the site down. The private key exists only as the `SSH_PRIVATE_KEY` secret and is deleted from the local machine after being set.

### Removals

- Delete `scripts/deploy.js` (and the now-empty `scripts/` directory).
- Remove the `deploy` script from `package.json`.
- Remove `ftp-deploy` and `dotenv` from `devDependencies`; run `npm install` to update the lockfile.
- Update `AGENTS.md` in all four places.
- The `FTP_*` entries in the local, gitignored `.env` become dead. `SHOW_DRAFTS` stays.

## Risks

- **`--delete` against an unexpected directory** would remove files. Mitigated three ways: the operator confirmed the docroot is dedicated, the audit above enumerated every removal in advance, and Commit A deploys without deletion first.
- **Host key pinning** requires the operator to supply the host key. If it is wrong or missing, deploys fail closed rather than connecting insecurely, which is the intended direction of failure.
- **ed25519 acceptance is confirmed**, not assumed: the deploy key authenticated as `tropedc@troped.com` on 2026-12-15. The RSA-4096 fallback described in earlier drafts is not needed.
- **Server-side files are the standing hazard of mirroring.** `--delete` removes anything the build does not produce, so any future hand-placed file (`.htaccess`, `.well-known/` for certificate validation, `cgi-bin/`) needs an `--exclude` in the rsync step. The audit is the tool for spotting these before they bite.

## Outcome (2026-12-15)

Both commits landed and were verified against production.

**Commit A — transport.** Deployed green. `npm ci`, the 42 unit tests, and the 155-page build all passed on the runner, and the rsync upload succeeded. The site had been stale since 2 October, so this published the accumulated release: the mixins feature, seven normalized tag pages, and 151 changed files (every page, from the SCSS migration). Remote went 416 -> 428 files. rsync transferred 461 KB against a 51 MB tree (speedup 61x) rather than re-uploading everything as FTP had. Zero `.DS_Store` files reached the server, confirming the excludes work in production.

**Commit B — mirroring.** Deletion was proven before it was armed, by pushing to a scratch branch and dispatching `dry_run=true` there, so trunk was never at risk. The runner's GNU rsync reported exactly the 12 predicted files plus the 3 directories left empty. The real run then performed exactly that, taking the remote to 416 files, and the site was checked afterwards: the homepage loads `/_astro/Layout.CZ9DTNEK.css` (200), the deleted `/styles/house.css` 404s, and `/`, `/mixins/`, an article page, a tag page, `/rss.xml` and `/colophon/` all return 200.

**Two process notes worth keeping.**

- A maintainer's local `rsync` on macOS is **openrsync**, which supports `--delete` but does **not** report deletions under `--dry-run`. A local deletion audit therefore proves nothing; the audit has to run on the runner. This is why Commit B used a scratch branch rather than a local dry-run.
- The `.DS_Store` problem is a **two-layer** one. `.gitignore` stops the file being committed, but Astro copies `public/` into `build/` regardless of git status, so it still reaches the deploy. The rsync `--exclude` is what stops it at the boundary. Both layers are needed.

**Follow-ups not done here** (recorded above): the `.htacess` -> `.htaccess` rename, the missing 404 page, the `site:` www/non-www mismatch, and the `tags/marshall_mcLuhan` server-side redirect that is now finally possible.
