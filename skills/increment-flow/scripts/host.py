#!/usr/bin/env python3
"""Print the git host of the current repository's remotes, to choose how an increment's PR is opened.

Usage:
  host.py    prints "github", "ado" or "other" (exit 0); ssh aliases are resolved with `ssh -G`
"""
import re
import subprocess
import sys
import urllib.parse

HOSTS = {
    "ado": re.compile(r"^(ssh\.)?dev\.azure\.com$|^vs-ssh\.visualstudio\.com$|\.visualstudio\.com$", re.I),
    "github": re.compile(r"^(ssh\.)?github\.com$", re.I),
}
SCP_HOST = re.compile(r"^(?:[^@/]+@)?([^:/]+):")


def remote_host(url):
    if "://" in url:
        return urllib.parse.urlsplit(url).hostname or ""
    match = SCP_HOST.match(url)
    return match.group(1) if match else ""


def resolve_alias(host):
    try:
        proc = subprocess.run(["ssh", "-G", host], capture_output=True, text=True, timeout=10)
    except (OSError, subprocess.TimeoutExpired):
        return host
    for line in proc.stdout.splitlines():
        key, _, value = line.partition(" ")
        if key == "hostname" and value.strip():
            return value.strip()
    return host


def classify(host):
    for name, pattern in HOSTS.items():
        if pattern.search(host) or pattern.search(resolve_alias(host)):
            return name
    return None


def main():
    try:
        out = subprocess.run(["git", "remote", "-v"], capture_output=True, text=True, timeout=10).stdout
    except (OSError, subprocess.TimeoutExpired):
        out = ""
    for line in out.splitlines():
        parts = line.split()
        host = remote_host(parts[1]) if len(parts) >= 2 else ""
        kind = classify(host) if host else None
        if kind:
            print(kind)
            return 0
    print("other")
    return 0


if __name__ == "__main__":
    sys.exit(main())
