"""Independently check the Vite artifact using Python 3 standard library."""
from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def verify():
    version = json.loads((ROOT / "package.json").read_bytes())["version"]
    archive = DIST / f"avtonet-garaza-{version}.zip"
    digest = sha256(archive.read_bytes()).hexdigest()
    checksum = archive.with_suffix(".zip.sha256").read_text(encoding="ascii")
    require(checksum == f"{digest}  {archive.name}\n", "Checksum mismatch")
    expected = {
        file.relative_to(DIST).as_posix()
        for file in DIST.rglob("*")
        if file.is_file() and file not in {archive, archive.with_suffix(".zip.sha256")}
    }
    allowed = re.compile(
        r"(?:manifest\.json|(?:popup|sidepanel|workspace)\.html|icons/icon(?:16|32|48|128)\.png|"
        r"assets/[A-Za-z0-9._-]+\.(?:css|js|woff2|svg|webp|png))"
    )
    with ZipFile(archive) as package:
        names = package.namelist()
        require(len(names) == len(set(names)) and set(names) == expected, "File set mismatch")
        for entry in package.infolist():
            name = entry.filename
            require(allowed.fullmatch(name), f"Unexpected path {name}")
            file = DIST / name
            require(file.stat().st_size == entry.file_size, f"Size mismatch for {name}")
            # read() verifies the CRC before returning each entry.
            require(file.read_bytes() == package.read(entry), f"Content mismatch for {name}")

        for name in names:
            if name.endswith(".js"):
                code = package.read(name)
                for marker in (b"synthetic-v1", b"new-price-layout", b"prodano-badge"):
                    require(marker not in code, f"Offline provider marker in {name}")
        popup = package.read("popup.html").decode()
        scripts = re.findall(r'src="/?(assets/[^"]+\.js)"', popup)
        require(len(scripts) == 1 and len(package.read(scripts[0])) < 12000, "Launcher budget exceeded")
        require("modulepreload" not in popup and b"import{" not in package.read(scripts[0]), "Unexpected initial popup dependencies")
        manifest = json.loads(package.read("manifest.json"))
        require(manifest["manifest_version"] == 3 and manifest["version"] == version, "Incorrect version")
        require(set(manifest["permissions"]) == {"storage", "sidePanel"}, "Unexpected permissions")
        for field in ("host_permissions", "content_scripts", "background", "optional_permissions",
                      "optional_host_permissions", "externally_connectable", "web_accessible_resources"):
            require(field not in manifest, f"Review newly introduced {field}")
        policies = {p.strip() for p in manifest["content_security_policy"]["extension_pages"].split(";")}
        require({"script-src 'self'", "object-src 'none'", "connect-src 'none'",
                 "img-src 'self' data:", "base-uri 'none'", "form-action 'none'"} <= policies, "CSP changed")

        for icon in (*manifest["icons"].values(), *manifest["action"]["default_icon"].values()):
            require(icon in expected, f"Missing icon {icon}")
        for page in ("workspace.html",manifest["action"]["default_popup"], manifest["side_panel"]["default_path"]):
            refs = re.findall(r'(?:src|href)="([^"]+)"', package.read(page).decode())
            require(any(ref.endswith(".js") for ref in refs), f"Missing script for {page}")
            for ref in refs:
                require(ref.removeprefix("/") in expected, f"Unexpected asset {ref}")
    print(f"Verified {len(expected)} entries and SHA-256 {digest}")


if __name__ == "__main__":
    verify()
