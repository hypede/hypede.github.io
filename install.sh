#!/usr/bin/env bash
# Install HypeDE on Arch Linux, CachyOS or Arch Linux ARM:
#   curl -fsSL https://hypede.xyz/install.sh | bash
set -euo pipefail

CONF=/etc/pacman.conf
REPO='[hypede]
SigLevel = Optional TrustAll
Server = https://github.com/hypede/hypede/releases/download/repo-$arch'

say() { printf '\033[1;35m==>\033[0m %s\n' "$*"; }
die() { printf '\033[1;31merror:\033[0m %s\n' "$*" >&2; exit 1; }

command -v pacman >/dev/null || die "pacman not found: HypeDE needs Arch Linux, CachyOS or Arch Linux ARM."
[ "$(id -u)" -eq 0 ] && SUDO=() || SUDO=(sudo)

if grep -q '^\[hypede\]' "$CONF"; then
    say "The HypeDE repository is already in $CONF."
else
    say "Adding the HypeDE repository to $CONF (backup: $CONF.hypede-backup)."
    "${SUDO[@]}" cp "$CONF" "$CONF.hypede-backup"
    # The repository goes last, so it can't replace packages of the system.
    printf '\n%s\n' "$REPO" | "${SUDO[@]}" tee -a "$CONF" >/dev/null
fi

say "Updating the system and installing HypeDE."
# With "curl | bash" stdin is the script itself, so pacman asks on the terminal.
"${SUDO[@]}" pacman -Syu --needed hypede-git </dev/tty

say "Done. Log out and pick the HypeDE session on the login screen."
systemctl is-enabled --quiet display-manager.service 2>/dev/null ||
    say "No login screen is enabled. Turn one on, for example: sudo systemctl enable --now gdm"
