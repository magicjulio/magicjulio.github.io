#!/usr/bin/env python3
"""Upload dist-grossero/ to https://julius.grossero.de/ over FTPS (All-Inkl).

Credentials come from .env.deploy in the project root (see deploy/.env.deploy.example)
or from FTP_HOST / FTP_USER / FTP_PASS / FTP_DIR in the environment.

The remote folder is mirrored: files that are not in the build are deleted.
Before the first deploy (no .deploy-manifest.json on the server yet), what is
already in the remote folder is downloaded to backups/. Set BACKUP_MAX_MB to skip
files above that size (they are listed in SKIPPED.txt instead).

  python3 scripts/deploy_grossero.py            # deploy
  python3 scripts/deploy_grossero.py --dry-run  # show what would change
"""

import datetime
import ftplib
import json
import os
import posixpath
import sys
from io import BytesIO
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "dist-grossero"
HTACCESS = ROOT / "deploy" / "grossero.htaccess"
MANIFEST = ".deploy-manifest.json"
SKIP = {"404.html"}  # GitHub Pages SPA fallback; .htaccess does this job on Apache


def load_config():
    env = {}
    env_file = ROOT / ".env.deploy"
    if env_file.exists():
        for line in env_file.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                env[key.strip()] = value.strip()
    keys = ("FTP_HOST", "FTP_USER", "FTP_PASS", "FTP_DIR", "BACKUP_MAX_MB")
    cfg = {k: os.environ.get(k, env.get(k, "")) for k in keys}
    missing = [k for k in ("FTP_HOST", "FTP_USER", "FTP_PASS") if not cfg[k]]
    if missing:
        sys.exit(f"Missing {', '.join(missing)}: fill in {env_file} (template: deploy/.env.deploy.example)")
    cfg["FTP_DIR"] = "/" + cfg["FTP_DIR"].strip("/") if cfg["FTP_DIR"].strip("/") else "/"
    return cfg


def local_files():
    if not (BUILD / "index.html").exists():
        sys.exit(f"{BUILD} has no index.html: run `npm run build:grossero` first")
    files = {}
    for path in sorted(BUILD.rglob("*")):
        rel = path.relative_to(BUILD).as_posix()
        if path.is_file() and rel not in SKIP:
            files[rel] = path
    files[".htaccess"] = HTACCESS
    return files


def remote_tree(ftp, base):
    """Return ({file: size}, [dirs]) under base, as paths relative to base."""
    files, dirs = {}, []

    def walk(rel):
        here = posixpath.join(base, rel) if rel else base
        try:
            entries = list(ftp.mlsd(here, facts=["type", "size"]))
        except ftplib.error_perm as err:
            if str(err).startswith("550") and not rel:
                return  # target folder does not exist yet
            raise  # never mirror against a listing we could not read
        for name, facts in entries:
            if name in (".", ".."):
                continue
            child = posixpath.join(rel, name) if rel else name
            if facts.get("type") == "dir":
                dirs.append(child)
                walk(child)
            elif facts.get("type") == "file":
                files[child] = int(facts.get("size", 0))

    walk("")
    return files, dirs


def backup(ftp, base, files, max_mb):
    """Download the remote files to backups/; files over max_mb are only listed in SKIPPED.txt."""
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    dest = ROOT / "backups" / f"grossero-julius-{stamp}"
    dest.mkdir(parents=True)
    skipped = []
    for rel, size in sorted(files.items()):
        if max_mb and size > max_mb * 1e6:
            skipped.append(f"{size / 1e6:8.2f} MB  {rel}")
            continue
        target = dest / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        with open(target, "wb") as fh:
            ftp.retrbinary(f"RETR {posixpath.join(base, rel)}", fh.write)
    if skipped:
        (dest / "SKIPPED.txt").write_text(
            f"Not downloaded (over {max_mb} MB), deleted from the server on {stamp}:\n" + "\n".join(skipped) + "\n"
        )
    print(f"Backed up {len(files) - len(skipped)} files to {dest} ({len(skipped)} heavy files skipped, see SKIPPED.txt)")


def ensure_dir(ftp, path, known):
    parts = [p for p in path.split("/") if p]
    for i in range(1, len(parts) + 1):
        d = "/" + "/".join(parts[:i])
        if d in known:
            continue
        try:
            ftp.mkd(d)
        except ftplib.error_perm:
            pass  # already exists
        known.add(d)


def main():
    dry = "--dry-run" in sys.argv
    cfg = load_config()
    base = cfg["FTP_DIR"]
    files = local_files()

    ftp = ftplib.FTP_TLS(cfg["FTP_HOST"], timeout=60)
    ftp.login(cfg["FTP_USER"], cfg["FTP_PASS"])
    ftp.prot_p()  # encrypt the data channel too
    print(f"Connected to {cfg['FTP_HOST']} as {cfg['FTP_USER']}, deploying to {base}")

    remote_files, remote_dirs = remote_tree(ftp, base)
    first_deploy = MANIFEST not in remote_files
    stale = [f for f in remote_files if f not in files and f != MANIFEST]
    stale_dirs = sorted(
        (d for d in remote_dirs if not any(f.startswith(d + "/") for f in files)),
        key=lambda d: d.count("/"),
        reverse=True,
    )

    print(f"{len(files)} files to upload, {len(stale)} stale remote files to delete")
    if dry:
        for f in stale:
            print("  would delete", f)
        if first_deploy and remote_files:
            print(f"  would first back up {len(remote_files)} existing files to backups/")
        ftp.quit()
        return

    if first_deploy and remote_files:
        backup(ftp, base, remote_files, float(cfg["BACKUP_MAX_MB"] or 0))

    known_dirs = set()
    ensure_dir(ftp, base, known_dirs)
    for rel, path in files.items():
        remote = posixpath.join(base, rel)
        ensure_dir(ftp, posixpath.dirname(remote), known_dirs)
        with open(path, "rb") as fh:
            ftp.storbinary(f"STOR {remote}", fh)
        print("  up", rel)

    for rel in stale:
        ftp.delete(posixpath.join(base, rel))
        print("  rm", rel)
    for rel in stale_dirs:
        try:
            ftp.rmd(posixpath.join(base, rel))
            print("  rmdir", rel)
        except ftplib.error_perm as err:
            print("  could not remove dir", rel, err)

    manifest = json.dumps({"deployed": datetime.datetime.now().isoformat(), "files": sorted(files)}, indent=1)
    ftp.storbinary(f"STOR {posixpath.join(base, MANIFEST)}", BytesIO(manifest.encode()))
    ftp.quit()
    print("Done: https://julius.grossero.de/")


if __name__ == "__main__":
    main()
