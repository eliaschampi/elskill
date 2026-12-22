#!/bin/sh
# el probe: read-only stack fingerprint (one call replaces several discovery calls).
# Never executes project code, never writes, always exits 0. Usage: probe.sh [dir]
LC_ALL=C; export LC_ALL
cd "${1:-.}" 2>/dev/null || { printf 'probe: cannot enter %s\n' "${1:-.}"; exit 0; }
# Never crawl a home or root directory (slow, and can trip macOS privacy prompts).
case "$(pwd -P)" in
  /|"$(cd "$HOME" 2>/dev/null && pwd -P)") printf 'probe: skipped, cwd is home or root; pass a project dir: probe.sh PATH\n'; exit 0 ;;
esac

PRUNE='-name node_modules -o -name target -o -name .git -o -name dist -o -name build -o -name .dart_tool -o -name .svelte-kit -o -name vendor -o -name .next -o -name .venv'
# Root inputs (./name) have no third path component. Sort them first before the cap.
inputs=$(find . -maxdepth 3 \( $PRUNE \) -prune -o -type f \
  \( -name Cargo.toml -o -name package.json -o -name pyproject.toml \
     -o -name go.mod -o -name go.work -o -name pubspec.yaml -o -name Gemfile -o -name schema.prisma \) -print 2>/dev/null | sort -t / -k 3,3 | head -12)
list=$(printf '%s\n' "$inputs" | grep -v '/schema\.prisma$')

# Match dependencies only within manifests of the relevant format.
contents() {
  printf '%s\n' "$inputs" | while IFS= read -r f; do
    case "$f" in */"$1") head -c 100000 "$f" 2>/dev/null; printf '\n';; esac
  done
}
has() { printf '%s\n' "$1" | grep -Eq "$2"; }
rust=$(contents Cargo.toml)
node=$(contents package.json)
dart=$(contents pubspec.yaml)
flutter_sdk="^[[:space:]]*sdk:[[:space:]]*[\"']?flutter[\"']?([[:space:]]+#.*|[[:space:]]*)$"

printf '# el probe: %s\n' "$(basename "$(pwd)")"

# git state
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  br=$(git symbolic-ref --short -q HEAD 2>/dev/null || git rev-parse --short HEAD 2>/dev/null)
  n=$(git --no-optional-locks status --porcelain 2>/dev/null | wc -l | tr -d ' ')
  printf 'git: %s, %s changed path(s)\n' "$br" "$n"
fi

# project instructions and decision records
ins=''
for f in CLAUDE.md AGENTS.md GEMINI.md .claude/rules CONTRIBUTING.md docs/adr; do [ -e "$f" ] && ins="$ins$f "; done
# Any-case spec name (docs/SPEC.md), listed once even on case-insensitive filesystems.
spec=$(find docs -maxdepth 1 -type f -iname spec.md 2>/dev/null | head -1)
[ -n "$spec" ] && ins="$ins$spec "
printf 'instructions: %s\n' "${ins:-none (A2: infer from precedent)}"

# manifests and stack tags
printf 'manifests: %s\n' "$(printf '%s' "$list" | tr '\n' ' ')"
# Print the declared range beside each name: the major decides which API applies.
crate() { printf '%s\n' "$rust" | grep -E "^[[:space:]]*$1[[:space:]]*=" | head -1 | sed -E 's/^[^=]*=[[:space:]]*//; s/.*version[[:space:]]*=[[:space:]]*"([^"]*)".*/"\1"/; s/^"([^"]*)".*/@\1/; /^@/!s/.*//' ; }
package() { printf '%s\n' "$node" | grep -Eo "\"$1\"[[:space:]]*:[[:space:]]*\"[0-9^~<>=*w][^\"]*\"" | head -1 | sed -E 's/.*:[[:space:]]*"([^"]*)"$/@\1/'; }
has "$list" '/Cargo\.toml$' && printf 'rust: %s\n' "$(for p in axum sqlx tokio serde utoipa ts-rs specta diesel sea-orm tower gpui egui iced slint tauri; do has "$rust" "^[[:space:]]*${p}(\.workspace)?[[:space:]]*=|\"$p\"" && printf '%s%s ' "$p" "$(crate "$p")"; done)"
if has "$list" '/package\.json$'; then
  printf 'node: %s\n' "$(for p in @sveltejs/kit svelte react react-native next vue nuxt astro solid-js kysely drizzle-orm prisma tailwindcss typescript vite vitest playwright eslint oxlint biome; do has "$node" "\"$p\"[[:space:]]*:" && printf '%s%s ' "$p" "$(package "$p")"; done)"
fi
[ -f rust-toolchain.toml ] && printf 'toolchain: rust-toolchain.toml\n'

# data and contract owners
mig=$(find . -maxdepth 3 \( $PRUNE \) -prune -o -type d \( -name migrations -o -name migrate \) -print 2>/dev/null | head -3)
printf '%s\n' "$mig" | while IFS= read -r d; do
  [ -d "$d" ] && printf 'migrations: %s (%s files)\n' "$d" "$(find "$d" -maxdepth 2 -type f 2>/dev/null | wc -l | tr -d ' ')"
done
[ -d .sqlx ] && printf 'sqlx: .sqlx offline metadata present (regenerate, never hand-edit)\n'
ct=$(find . -maxdepth 3 \( $PRUNE \) -prune -o -type f \( -name 'openapi*.y*ml' -o -name 'openapi*.json' -o -name '*.proto' -o -name 'schema.graphql' \) -print 2>/dev/null | head -3 | tr '\n' ' ')
[ -n "$ct" ] && printf 'contract: %s\n' "$ct"

# check commands (names only; read, never run)
printf '%s\n' "$list" | grep '/package\.json$' | head -3 | while IFS= read -r f; do
  s=$(awk '/"scripts"[[:space:]]*:[[:space:]]*\{/{f=1;next} f&&/\}/{exit} f&&match($0,/"[^"]+"[[:space:]]*:/){k=substr($0,RSTART+1,RLENGTH-1);sub(/".*/,"",k);printf "%s ",k}' "$f" 2>/dev/null | cut -c1-160)
  [ -n "$s" ] && printf 'scripts %s: %s\n' "$f" "$s"
done
printf '%s\n' "$list" | while IFS= read -r f; do
  dir=${f%/*}
  where=''; [ "$dir" = . ] || where=" ($dir)"
  case "$f" in
    */Cargo.toml) printf 'cargo%s: cargo fmt --check, cargo clippy -- -D warnings, cargo test%s\n' "$where" "$([ -d "$dir/.sqlx" ] && printf ', cargo sqlx prepare --check')" ;;
    */go.mod) printf 'go%s: go test ./...\n' "$where" ;;
    */pubspec.yaml)
      runner=dart
      has "$(head -c 100000 "$f")" "$flutter_sdk" && runner=flutter
      printf '%s%s: %s analyze%s\n' "$runner" "$where" "$runner" "$([ -d "$dir/test" ] && printf ', %s test' "$runner")" ;;
  esac
done
jf=''; for f in justfile Justfile; do [ -z "$jf" ] && [ -f "$f" ] && jf=$f; done  # macOS is case-insensitive
for f in $jf Makefile; do
  [ -f "$f" ] && printf '%s targets: %s\n' "$f" "$(grep -Eo '^[a-z][a-z0-9_-]*:' "$f" | tr -d ':' | head -12 | tr '\n' ' ')"
done
[ -d xtask ] && printf 'xtask: present (repo checks as code)\n'
[ -d .github/workflows ] && printf 'ci: %s\n' "$(ls .github/workflows 2>/dev/null | head -6 | tr '\n' ' ')"

# routing hint: references worth reading for this stack
r=''
add() { case " $r " in *" $1 "*) ;; *) r="$r $1" ;; esac; }
has "$list" '/Cargo\.toml$' && add rust.md
has "$list" '/go\.(mod|work)$' && add go.md
# A Makefile or header alone is ambiguous. Keep source files out of the manifest cap.
find . -maxdepth 3 \( $PRUNE \) -prune -o -type f -name '*.c' -print 2>/dev/null | grep -q . && add c.md
has "$rust" 'axum|sqlx' && add backend.md
has "$rust" '^[[:space:]]*(gpui|egui|eframe|iced|slint)[[:space:]]*=' && { add design.md; add native.md; }
# An explicit database driver, feature or provider is evidence of the dialect.
if has "$node" '"(pg|postgres|@prisma/adapter-pg)"[[:space:]]*:' ||
   has "$rust" "^[[:space:]]*(postgres|tokio-postgres|sqlx-postgres)[[:space:]]*=|(^|\[|,)[[:space:]]*[\"'](postgres|sqlx/postgres)[\"']" ||
   has "$(contents schema.prisma)" '^[[:space:]]*provider[[:space:]]*=[[:space:]]*"postgresql"' ||
   has "$(contents pyproject.toml)" "(^[[:space:]]*|[\"'])(psycopg|psycopg2(-binary)?|asyncpg)([^[:alnum:]_.-]|$)" ||
   has "$(contents go.mod)" '^[[:space:]]*(require[[:space:]]+)?github\.com/(jackc/pgx(/v[0-9]+)?|lib/pq)[[:space:]]' ||
   has "$(contents Gemfile)" "^[[:space:]]*gem[[:space:](]+[\"']pg[\"']"; then
  printf 'database: PostgreSQL driver declared (check SHOW server_version)\n'
  add backend.md
fi
has "$node" '"kysely"[[:space:]]*:' && add backend.md
has "$dart" "$flutter_sdk" && { add design.md; add native.md; }
has "$node" '"react-native"[[:space:]]*:' && { add design.md; add native.md; }
has "$node" '"svelte"' && { add design.md; add svelte.md; }
has "$node" '"react"|"next"|"vue"|"nuxt"|"astro"|"solid-js"|"tailwindcss"' && add design.md
printf 'read-if-touched:%s\n' "${r:- (stack not recognized; route by the table in SKILL.md)}"
exit 0
