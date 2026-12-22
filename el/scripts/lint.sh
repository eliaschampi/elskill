#!/bin/sh
# el lint: maintainer guard for this skill. Run after any edit: sh scripts/lint.sh
# Checks frontmatter, routing, reference TOCs and context budgets. scripts/check.py in the
# repository owns links, headings and rule IDs.
dir=$(cd "$(dirname "$0")/.." && pwd)
skill="$dir/SKILL.md"
fail=0
bad() { printf 'FAIL %s\n' "$1"; fail=1; }
ok()  { printf 'ok   %s\n' "$1"; }

[ -f "$skill" ] || { bad "SKILL.md missing"; exit 1; }
[ "$(head -n1 "$skill")" = "---" ] && ok "frontmatter opens on line 1" || bad "frontmatter must open on line 1"

fm=$(awk 'NR==1{next} /^---$/{exit} {print}' "$skill")
name=$(printf '%s\n' "$fm" | sed -n 's/^name:[[:space:]]*//p')
desc=$(printf '%s\n' "$fm" | sed -n 's/^description:[[:space:]]*//p')

[ "$name" = "$(basename "$dir")" ] && ok "name matches directory ($name)" || bad "name '$name' != directory '$(basename "$dir")'"
printf '%s' "$name" | grep -Eq '^[a-z0-9-]{1,64}$' && ok "name charset" || bad "name must be [a-z0-9-], max 64"
printf '%s' "$name" | grep -Eiq 'anthropic|claude' && bad "name contains a reserved word"
dl=${#desc}
[ "$dl" -gt 0 ] && [ "$dl" -le 1024 ] && ok "description $dl/1024 chars (portable cap)" || bad "description length $dl (need 1-1024)"
printf '%s' "$desc" | grep -q '[<>]' && bad "description contains angle brackets"
printf '%s' "$desc" | grep -Eiq '(^| )(I|you) ' && bad "description must be third person"

# Every reference is routed from SKILL.md and every link in either resolves.
for f in "$dir"/references/*.md; do
  b=$(basename "$f")
  grep -q "references/$b" "$skill" && ok "routed: $b" || bad "orphan reference (not linked from SKILL.md): $b"
  lines=$(wc -l < "$f" | tr -d ' ')
  [ "$lines" -gt 100 ] && ! grep -q '^## Contents' "$f" && bad "$b has $lines lines but no '## Contents'"
done
grep -Eo '(references|scripts)/[A-Za-z0-9._-]+\.(md|sh|mjs)' "$skill" | sort -u | while read -r l; do
  [ -f "$dir/$l" ] || { printf 'FAIL dead link: %s\n' "$l"; exit 1; }
done || fail=1
grep -Eho '\]\([A-Za-z0-9._/-]+\.md(#[^)]*)?\)' "$dir"/references/*.md | sed 's/^](//;s/[#)].*$//' | sort -u | while read -r l; do
  [ -f "$dir/references/$l" ] || { printf 'FAIL dead cross-link: %s\n' "$l"; exit 1; }
done || fail=1

# SKILL.md loads on every use and each reference on its route, so growth is a stated decision.
# Raise a budget only with a reason recorded in SOURCES.md (A17), never to make a new line fit.
# Count the complete file, rounding up at four bytes per estimated token.
printf '\ncontext budgets (estimated tokens)\n'
tokens() { bytes=$(wc -c < "$1") || return 1; printf '%s' $(( (bytes + 3) / 4 )); }
limit() { [ "$2" -le "$3" ] && ok "$1 ~$2/$3" || bad "$1 exceeds its budget (~$2/$3)"; }
entry=$(tokens "$skill") && limit SKILL.md "$entry" 1350 || bad "could not measure SKILL.md"
sizes=''
for f in "$dir"/references/*.md; do
  size=$(tokens "$f") || { bad "could not measure $(basename "$f")"; continue; }
  limit "$(basename "$f")" "$size" 3000
  sizes="$sizes$size
"
done
# SKILL.md sends one step to at most three references: even the three largest must fit together.
route=$(printf '%s' "$sizes" | sort -rn | head -n 3 | awk -v entry="$entry" '{ sum += $1 } END { print sum + entry }')
limit "SKILL.md with the three largest references" "$route" 8500

[ "$fail" -eq 0 ] && printf '\nPASS\n' || printf '\nFAILED\n'
exit "$fail"
