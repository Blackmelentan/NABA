"""Check file parity between the NABA repository root and the site/ deployment mirror."""

import filecmp
import os
import sys


def check_parity(repo_root: str) -> int:
    site_dir = os.path.join(repo_root, "site")
    if not os.path.isdir(site_dir):
        print(f"site/ directory not found at {site_dir}", file=sys.stderr)
        return 1

    missing_in_root = []
    missing_in_site = []
    differing = []

    for entry in sorted(os.listdir(site_dir)):
        site_path = os.path.join(site_dir, entry)
        root_path = os.path.join(repo_root, entry)
        if os.path.isfile(site_path) and entry.endswith((".html", ".webmanifest")):
            if not os.path.exists(root_path):
                missing_in_root.append(entry)
            elif not filecmp.cmp(site_path, root_path, shallow=False):
                differing.append(entry)

    for entry in sorted(os.listdir(repo_root)):
        root_path = os.path.join(repo_root, entry)
        site_path = os.path.join(site_dir, entry)
        if os.path.isfile(root_path) and entry.endswith((".html", ".webmanifest")):
            if not os.path.exists(site_path):
                missing_in_site.append(entry)

    for subdir in ("css", "js"):
        site_sub = os.path.join(site_dir, subdir)
        root_sub = os.path.join(repo_root, subdir)
        site_files = set(os.listdir(site_sub)) if os.path.isdir(site_sub) else set()
        root_files = set(os.listdir(root_sub)) if os.path.isdir(root_sub) else set()

        for fn in sorted(site_files - root_files):
            if os.path.isfile(os.path.join(site_sub, fn)):
                missing_in_root.append(f"{subdir}/{fn}")
        for fn in sorted(root_files - site_files):
            if os.path.isfile(os.path.join(root_sub, fn)):
                missing_in_site.append(f"{subdir}/{fn}")
        for fn in sorted(site_files & root_files):
            sp = os.path.join(site_sub, fn)
            rp = os.path.join(root_sub, fn)
            if os.path.isfile(sp) and os.path.isfile(rp) and not filecmp.cmp(sp, rp, shallow=False):
                differing.append(f"{subdir}/{fn}")

    print(f"Missing in root: {len(missing_in_root)}")
    for item in missing_in_root:
        print(f"  - {item}")
    print(f"Missing in site/: {len(missing_in_site)}")
    for item in missing_in_site:
        print(f"  - {item}")
    print(f"Differing files: {len(differing)}")
    for item in differing:
        print(f"  - {item}")

    return 1 if (missing_in_root or missing_in_site or differing) else 0


if __name__ == "__main__":
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
    sys.exit(check_parity(root))
