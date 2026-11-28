#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
revision=b33766843107874c49f640a9433910e87827ee14
skills=(deep-research academic-paper academic-paper-reviewer academic-pipeline sr-screener)
tmpdir="$(mktemp -d "${TMPDIR:-/tmp}/remitlens-research.XXXXXX")"
trap 'rm -rf "$tmpdir"' EXIT

command -v git >/dev/null || { echo 'Install Git (xcode-select --install) first.' >&2; exit 1; }
git init -q "$tmpdir/upstream"
git -C "$tmpdir/upstream" fetch -q --depth 1 https://github.com/imbad0202/academic-research-skills.git "$revision"
git -C "$tmpdir/upstream" checkout -q --detach FETCH_HEAD
[[ "$(git -C "$tmpdir/upstream" rev-parse HEAD)" == "$revision" ]]
source_dir="$tmpdir/upstream"

# Check the full source and parent paths before replacing any installed files.
for skill in "${skills[@]}"; do
  [[ -f "$source_dir/$skill/SKILL.md" ]]
done
[[ -d "$source_dir/shared" && -d "$source_dir/docs/design" ]]
[[ -f "$source_dir/LICENSE" && -f "$source_dir/agents/screening_reviewer_agent.md" ]]
for parent in .agents .agents/skills .agents/skills/docs .agents/agents .claude .claude/skills .claude/skills/docs .claude/agents; do
  if [[ -L "$root/$parent" || ( -e "$root/$parent" && ! -d "$root/$parent" ) ]]; then
    echo "Refusing non-directory or symlink parent: $parent" >&2
    exit 1
  fi
done
mkdir -p "$root/.agents/skills/docs" "$root/.agents/agents" "$root/.claude/skills/docs" "$root/.claude/agents"

# Replace only the named upstream resources; keep all project-owned skills.
for skill in "${skills[@]}" shared docs/design; do
  rm -rf "$root/.agents/skills/$skill"
  cp -R "$source_dir/$skill" "$root/.agents/skills/$skill"
  rm -rf "$root/.claude/skills/$skill"
  if [[ "$skill" == docs/design ]]; then
    ln -s ../../../.agents/skills/docs/design "$root/.claude/skills/docs/design"
  else
    ln -s "../../.agents/skills/$skill" "$root/.claude/skills/$skill"
  fi
done
rm -f "$root/.agents/skills/LICENSE" "$root/.claude/skills/LICENSE"
cp "$source_dir/LICENSE" "$root/.agents/skills/LICENSE"
ln -s ../../.agents/skills/LICENSE "$root/.claude/skills/LICENSE"
rm -f "$root/.agents/agents/screening_reviewer_agent.md" "$root/.claude/agents/screening_reviewer_agent.md"
cp "$source_dir/agents/screening_reviewer_agent.md" "$root/.agents/agents/screening_reviewer_agent.md"
ln -s ../../.agents/agents/screening_reviewer_agent.md "$root/.claude/agents/screening_reviewer_agent.md"
echo "Research skills installed at $revision; project-owned skills preserved."
