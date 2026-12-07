#!/bin/sh
# Install a design palette into the current project.
# POSIX sh. Needs curl only when downloading. Safe to run twice.
#
#   curl -fsSL https://raw.githubusercontent.com/conconthecoder/design-palettes/main/install.sh | sh -s si
#   sh install.sh si --dest ../other-app
#   sh install.sh path --dest ../other-app
#   sh install.sh si --base file:///path/to/design-palettes --dest ../other-app
#
# Run as a file from this repo, with no --ref and no --base, and it copies palettes/<name>/.
# Piped to sh, it downloads that palette from GitHub.

set -eu

REF=main
SOURCE=${DESIGN_PALETTES_SOURCE:-}
BASE=${DESIGN_PALETTES_BASE:-}
DEST=${DESIGN_PALETTES_DEST:-.}
FORCE=0
EXPLICIT_REF=0
EXPLICIT_SOURCE=0
EXPLICIT_BASE=0
KEPT=0
HAS_EXAMPLE=0
MODE=local
LIST_OK=0
PALETTE_LIST=""
PALETTE=""
LOCAL_ROOT=""
PALETTE_DIR=""
PALETTE_BASE=""
WORK=""
SCRIPT_DIR=""
MARK_START=""
MARK_END=""

if [ -n "${DESIGN_PALETTES_REF:-}" ]; then
  REF=$DESIGN_PALETTES_REF
  EXPLICIT_REF=1
fi
if [ -n "$SOURCE" ]; then
  EXPLICIT_SOURCE=1
fi
if [ -n "$BASE" ]; then
  EXPLICIT_BASE=1
fi

usage() {
  cat <<'EOF'
Usage: install.sh <palette> [--force] [--ref REF] [--source DIR] [--base URL] [--dest DIR]

Install a design palette into a project.

  <palette>      Palette name, for example si
  --dest DIR     Project root (default: current directory)
  --source DIR   Copy from a local checkout or a palette directory
  --ref REF      Git ref to download (default: main, or DESIGN_PALETTES_REF)
  --base URL     Repo raw URL (default: the raw GitHub URL for --ref)
  --force        Replace kit files and refresh the AGENTS.md / CLAUDE.md block

Environment: DESIGN_PALETTES_REF, DESIGN_PALETTES_SOURCE, DESIGN_PALETTES_BASE, DESIGN_PALETTES_DEST

The block appended to AGENTS.md and CLAUDE.md is whatever the palette ships
between its start and end markers. Existing text outside that block stays.

Examples:
  curl -fsSL https://raw.githubusercontent.com/conconthecoder/design-palettes/main/install.sh | sh -s si
  curl -fsSL https://raw.githubusercontent.com/conconthecoder/design-palettes/main/install.sh | sh -s si --ref v1.0.0
  sh install.sh si --dest ../other-app
  node install.mjs si --dest ../other-app

path is an alias for si.
EOF
}

list_local_names() {
  list_root=$1
  if [ ! -d "$list_root/palettes" ]; then
    return 0
  fi
  for list_dir in "$list_root"/palettes/*; do
    [ -d "$list_dir" ] || continue
    list_name=$(basename "$list_dir")
    case "$list_name" in
      _*|.*) continue ;;
    esac
    if [ -f "$list_dir/DESIGN.md" ]; then
      printf '%s\n' "$list_name"
    fi
  done
}

print_available() {
  echo "Available palettes:" >&2
  if [ "$MODE" = "remote" ]; then
    if [ "$LIST_OK" -ne 1 ]; then
      printf '  (could not fetch %s/palettes.txt)\n' "${BASE%/}" >&2
      return 0
    fi
    if [ -z "$PALETTE_LIST" ]; then
      echo "  (none)" >&2
      return 0
    fi
    printf '%s\n' "$PALETTE_LIST" | sed 's/^/  /' >&2
    return 0
  fi
  local_names=$(list_local_names "$LOCAL_ROOT" | sort -u)
  if [ -z "$local_names" ]; then
    echo "  (none)" >&2
    return 0
  fi
  printf '%s\n' "$local_names" | sed 's/^/  /' >&2
}

ensure_work() {
  if [ -n "$WORK" ]; then
    return 0
  fi
  WORK=$(mktemp -d)
  trap 'rm -rf "$WORK"' EXIT
}

fetch_palette_list() {
  list_url="${BASE%/}/palettes.txt"
  list_tmp="$WORK/palettes.txt"
  if ! curl -fsSL -o "$list_tmp" -- "$list_url"; then
    LIST_OK=0
    return 1
  fi
  LIST_OK=1
  PALETTE_LIST=$(sed -e 's/\r$//' -e '/^[[:space:]]*#/d' -e '/^[[:space:]]*$/d' "$list_tmp")
  return 0
}

valid_palette_name() {
  case "$1" in
    ""|-*|*[!a-z0-9-]*)
      return 1
      ;;
  esac
  return 0
}

fetch_to() {
  fetch_rel=$1
  fetch_dest=$2
  fetch_required=$3
  if [ -n "$PALETTE_DIR" ]; then
    if [ ! -f "$PALETTE_DIR/$fetch_rel" ]; then
      if [ "$fetch_required" -eq 1 ]; then
        printf 'Missing %s\n' "$PALETTE_DIR/$fetch_rel" >&2
        exit 1
      fi
      return 1
    fi
    cp "$PALETTE_DIR/$fetch_rel" "$fetch_dest"
    return 0
  fi
  fetch_url="$PALETTE_BASE/$fetch_rel"
  if ! curl -fsSL -o "$fetch_dest" -- "$fetch_url"; then
    rm -f "$fetch_dest"
    if [ "$fetch_required" -eq 1 ]; then
      printf 'Failed to download %s\n' "$fetch_url" >&2
      exit 1
    fi
    return 1
  fi
  return 0
}

install_file() {
  install_rel=$1
  install_dest_rel=$2
  install_required=$3
  install_dest="$DEST/$install_dest_rel"
  mkdir -p "$(dirname "$install_dest")"
  install_tmp=$(mktemp "$WORK/install.XXXXXX")
  if ! fetch_to "$install_rel" "$install_tmp" "$install_required"; then
    rm -f "$install_tmp"
    return 1
  fi
  if [ -f "$install_dest" ] && cmp -s "$install_tmp" "$install_dest"; then
    echo "unchanged $install_dest_rel"
    rm -f "$install_tmp"
    return 0
  fi
  if [ -f "$install_dest" ] && [ "$FORCE" -ne 1 ]; then
    echo "kept $install_dest_rel (differs; re-run with --force to replace)"
    rm -f "$install_tmp"
    KEPT=$((KEPT + 1))
    return 0
  fi
  mv "$install_tmp" "$install_dest"
  chmod 644 "$install_dest"
  echo "installed $install_dest_rel"
  return 0
}

load_markers() {
  marker_file=$1
  MARK_START=$(head -n 1 "$marker_file")
  MARK_END=$(tail -n 1 "$marker_file")
  case "$MARK_START" in
    "<!-- "*"start -->") ;;
    *)
      printf 'Snippet %s must start with <!-- name-design:start -->\n' "$marker_file" >&2
      exit 1
      ;;
  esac
  case "$MARK_END" in
    "<!-- "*"end -->") ;;
    *)
      printf 'Snippet %s must end with <!-- name-design:end -->\n' "$marker_file" >&2
      exit 1
      ;;
  esac
}

block_matches() {
  match_file=$1
  match_snippet=$2
  match_tmp=$(mktemp "$WORK/block.XXXXXX")
  awk -v start="$MARK_START" -v end="$MARK_END" '
    $0 == start { p = 1 }
    p { print }
    $0 == end { if (p) exit }
  ' "$match_file" > "$match_tmp"
  if cmp -s "$match_tmp" "$match_snippet"; then
    rm -f "$match_tmp"
    return 0
  fi
  rm -f "$match_tmp"
  return 1
}

replace_block() {
  replace_file=$1
  replace_snippet=$2
  replace_tmp=$(mktemp "$WORK/replace.XXXXXX")
  replace_inserted=0
  replace_skipping=0
  while IFS= read -r replace_line || [ -n "$replace_line" ]; do
    if [ "$replace_line" = "$MARK_START" ]; then
      if [ "$replace_inserted" -eq 0 ]; then
        cat "$replace_snippet" >> "$replace_tmp"
        replace_inserted=1
      fi
      replace_skipping=1
    elif [ "$replace_line" = "$MARK_END" ]; then
      replace_skipping=0
    elif [ "$replace_skipping" -eq 0 ]; then
      printf '%s\n' "$replace_line" >> "$replace_tmp"
    fi
  done < "$replace_file"
  mv "$replace_tmp" "$replace_file"
  chmod 644 "$replace_file"
}

apply_snippet() {
  apply_rel=$1
  apply_dest_rel=$2
  apply_dest="$DEST/$apply_dest_rel"
  apply_tmp=$(mktemp "$WORK/snippet.XXXXXX")
  fetch_to "$apply_rel" "$apply_tmp" 1
  load_markers "$apply_tmp"
  if [ ! -f "$apply_dest" ] || [ ! -s "$apply_dest" ]; then
    mkdir -p "$(dirname "$apply_dest")"
    mv "$apply_tmp" "$apply_dest"
    chmod 644 "$apply_dest"
    echo "created $apply_dest_rel"
    return 0
  fi
  if grep -q -F -- "$MARK_START" "$apply_dest"; then
    if block_matches "$apply_dest" "$apply_tmp"; then
      echo "unchanged $apply_dest_rel"
      rm -f "$apply_tmp"
      return 0
    fi
    if [ "$FORCE" -ne 1 ]; then
      echo "kept $apply_dest_rel (design block differs; re-run with --force to replace it)"
      rm -f "$apply_tmp"
      KEPT=$((KEPT + 1))
      return 0
    fi
    replace_block "$apply_dest" "$apply_tmp"
    rm -f "$apply_tmp"
    echo "updated $apply_dest_rel"
    return 0
  fi
  printf '\n' >> "$apply_dest"
  cat "$apply_tmp" >> "$apply_dest"
  rm -f "$apply_tmp"
  echo "updated $apply_dest_rel"
  return 0
}

if [ -n "${0:-}" ] && [ -f "$0" ]; then
  case "$0" in
    sh|*/sh)
      ;;
    *)
      SCRIPT_DIR=$(unset CDPATH; cd -- "$(dirname "$0")" && pwd) || SCRIPT_DIR=""
      ;;
  esac
fi

while [ $# -gt 0 ]; do
  case "$1" in
    --force)
      FORCE=1
      shift
      ;;
    --ref)
      [ $# -ge 2 ] || { echo "Missing value for --ref" >&2; exit 1; }
      REF=$2
      EXPLICIT_REF=1
      shift 2
      ;;
    --ref=*)
      REF=${1#--ref=}
      [ -n "$REF" ] || { echo "Missing value for --ref" >&2; exit 1; }
      EXPLICIT_REF=1
      shift
      ;;
    --source)
      [ $# -ge 2 ] || { echo "Missing value for --source" >&2; exit 1; }
      SOURCE=$2
      EXPLICIT_SOURCE=1
      shift 2
      ;;
    --source=*)
      SOURCE=${1#--source=}
      [ -n "$SOURCE" ] || { echo "Missing value for --source" >&2; exit 1; }
      EXPLICIT_SOURCE=1
      shift
      ;;
    --base)
      [ $# -ge 2 ] || { echo "Missing value for --base" >&2; exit 1; }
      BASE=$2
      EXPLICIT_BASE=1
      shift 2
      ;;
    --base=*)
      BASE=${1#--base=}
      [ -n "$BASE" ] || { echo "Missing value for --base" >&2; exit 1; }
      EXPLICIT_BASE=1
      shift
      ;;
    --dest)
      [ $# -ge 2 ] || { echo "Missing value for --dest" >&2; exit 1; }
      DEST=$2
      shift 2
      ;;
    --dest=*)
      DEST=${1#--dest=}
      [ -n "$DEST" ] || { echo "Missing value for --dest" >&2; exit 1; }
      shift
      ;;
    -h|--help)
      usage
      if [ -n "$SCRIPT_DIR" ] && [ -d "$SCRIPT_DIR/palettes" ]; then
        echo ""
        echo "Available palettes:"
        list_local_names "$SCRIPT_DIR" | sort -u | sed 's/^/  /'
      fi
      exit 0
      ;;
    --)
      shift
      break
      ;;
    -*)
      printf 'Unknown option: %s\n' "$1" >&2
      usage >&2
      exit 1
      ;;
    *)
      if [ -n "$PALETTE" ]; then
        printf 'Unexpected argument: %s\n' "$1" >&2
        usage >&2
        exit 1
      fi
      PALETTE=$1
      shift
      ;;
  esac
done

for rest in "$@"; do
  if [ -n "$PALETTE" ]; then
    printf 'Unexpected argument: %s\n' "$rest" >&2
    usage >&2
    exit 1
  fi
  PALETTE=$rest
done

# The palette used to be called path. The files live under palettes/si.
if [ "$PALETTE" = "path" ]; then
  PALETTE=si
fi

if [ -z "$PALETTE" ]; then
  echo "Missing palette name." >&2
  echo "" >&2
  usage >&2
  if [ -n "$SCRIPT_DIR" ] && [ -d "$SCRIPT_DIR/palettes" ]; then
    LOCAL_ROOT=$SCRIPT_DIR
    MODE=local
    echo "" >&2
    print_available
  fi
  exit 1
fi

if ! valid_palette_name "$PALETTE"; then
  printf 'Invalid palette name: %s\n' "$PALETTE" >&2
  echo "Palette names are lowercase letters, numbers, and hyphens." >&2
  if [ -n "$SCRIPT_DIR" ] && [ -d "$SCRIPT_DIR/palettes" ]; then
    LOCAL_ROOT=$SCRIPT_DIR
    MODE=local
    echo "" >&2
    print_available
  fi
  exit 1
fi

if [ "$EXPLICIT_SOURCE" -eq 1 ]; then
  if [ ! -d "$SOURCE" ]; then
    printf 'Palette source not found at %s\n' "$SOURCE" >&2
    exit 1
  fi
  if [ -f "$SOURCE/DESIGN.md" ]; then
    PALETTE_DIR=$(unset CDPATH; cd -- "$SOURCE" && pwd)
    MODE=local
  elif [ -d "$SOURCE/palettes/$PALETTE" ]; then
    PALETTE_DIR=$(unset CDPATH; cd -- "$SOURCE/palettes/$PALETTE" && pwd)
    LOCAL_ROOT=$(unset CDPATH; cd -- "$SOURCE" && pwd)
    MODE=local
  else
    printf 'Unknown palette: %s\n\n' "$PALETTE" >&2
    if [ -d "$SOURCE/palettes" ]; then
      LOCAL_ROOT=$(unset CDPATH; cd -- "$SOURCE" && pwd)
      MODE=local
      print_available
    else
      printf 'No palettes directory in %s\n' "$SOURCE" >&2
    fi
    exit 1
  fi
elif [ "$EXPLICIT_BASE" -eq 0 ] && [ "$EXPLICIT_REF" -eq 0 ] && [ -n "$SCRIPT_DIR" ] && [ -d "$SCRIPT_DIR/palettes" ]; then
  LOCAL_ROOT=$SCRIPT_DIR
  MODE=local
  if [ ! -d "$SCRIPT_DIR/palettes/$PALETTE" ]; then
    printf 'Unknown palette: %s\n\n' "$PALETTE" >&2
    print_available
    exit 1
  fi
  PALETTE_DIR=$(unset CDPATH; cd -- "$SCRIPT_DIR/palettes/$PALETTE" && pwd)
else
  MODE=remote
  if [ -z "$BASE" ]; then
    BASE="https://raw.githubusercontent.com/conconthecoder/design-palettes/${REF}"
  fi
  BASE=${BASE%/}
  PALETTE_BASE="$BASE/palettes/$PALETTE"
  if ! command -v curl >/dev/null 2>&1; then
    echo "curl is required to download a palette" >&2
    exit 1
  fi
  ensure_work
  if fetch_palette_list; then
    if ! printf '%s\n' "$PALETTE_LIST" | grep -Fxq -- "$PALETTE"; then
      printf 'Unknown palette: %s\n\n' "$PALETTE" >&2
      print_available
      exit 1
    fi
  fi
fi

if [ "$MODE" = "local" ]; then
  if [ -z "$LOCAL_ROOT" ]; then
    case "$PALETTE_DIR" in
      */palettes/"$PALETTE")
        LOCAL_ROOT=$(unset CDPATH; cd -- "$PALETTE_DIR/../.." && pwd)
        ;;
    esac
  fi
  if [ -n "$LOCAL_ROOT" ] && [ -f "$LOCAL_ROOT/palettes.txt" ]; then
    if ! sed -e 's/\r$//' -e '/^[[:space:]]*#/d' -e '/^[[:space:]]*$/d' "$LOCAL_ROOT/palettes.txt" | grep -Fxq -- "$PALETTE"; then
      printf 'warning: add %s to palettes.txt so the curl installer can list it\n' "$PALETTE" >&2
    fi
  fi
  printf 'Installing %s from %s into %s\n' "$PALETTE" "$PALETTE_DIR" "$DEST"
else
  printf 'Installing %s from %s into %s\n' "$PALETTE" "$PALETTE_BASE" "$DEST"
fi

ensure_work
mkdir -p "$DEST"

install_file DESIGN.md design/DESIGN.md 1
install_file "${PALETTE}-design.css" "design/${PALETTE}-design.css" 1
install_file tokens.json design/tokens.json 1
install_file tailwind.preset.js design/tailwind.preset.js 1
install_file .cursor/rules/design-profile.mdc .cursor/rules/design-profile.mdc 1
if install_file example.html design/example.html 0; then
  HAS_EXAMPLE=1
fi
if install_file mark.svg design/mark.svg 0; then
  true
fi
apply_snippet snippets/AGENTS.md AGENTS.md
apply_snippet snippets/CLAUDE.md CLAUDE.md

echo ""
printf '%s is in %s/design.\n' "$PALETTE" "$DEST"
echo ""
echo "Import the stylesheet once:"
printf '  <link rel="stylesheet" href="design/%s-design.css">\n' "$PALETTE"
echo "or"
printf '  import "./design/%s-design.css"\n' "$PALETTE"
echo ""
if [ "$HAS_EXAMPLE" -eq 1 ]; then
  echo "Open design/example.html to see the components."
fi
echo "design/DESIGN.md is the whole spec. Paste that file into an agent when you want the look without the CSS."
echo "Agents also read .cursor/rules/design-profile.mdc, AGENTS.md, and CLAUDE.md."
echo ""
echo 'Tailwind v3: presets: [require("./design/tailwind.preset.js")]'

if [ "$KEPT" -gt 0 ]; then
  echo ""
  printf '%s file(s) already differed and were left in place. Run again with --force to replace them.\n' "$KEPT"
fi
