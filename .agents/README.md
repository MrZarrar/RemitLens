# Agent tools

`AGENTS.md` is the shared operating manual. Codex discovers project skills in `.agents/skills/`; Claude Code reads the same downloaded skills through relative symlinks in `.claude/skills/`.

## Install the research tools

From the repository root, run:

```sh
.agents/setup.sh
```

Needs Git, Bash and network access. It fetches [academic-research-skills](https://github.com/imbad0202/academic-research-skills) at commit `b33766843107874c49f640a9433910e87827ee14` into a temporary directory and deletes that checkout afterwards. It does not run downloaded code or install Python/Node dependencies.

| Tool | Purpose |
|---|---|
| `deep-research` | Fact-check a claim or prepare a quick research brief; required for T1 under our research method. |
| `academic-paper` | Longer academic writing when a task calls for it. |
| `academic-paper-reviewer` | Structured critique of research writing; independent review still needs evidence. |
| `academic-pipeline` | Coordinate a longer research/writing/review workflow when requested. |
| `sr-screener` | Screen an existing literature set against an agreed protocol. |
| `shared/` | Upstream reference material and schemas used by those skills. |
| `docs/design/` | Upstream design references, kept beside the skills to preserve relative paths. |
| `screening_reviewer_agent.md` | Upstream reviewer definition in `.agents/agents/`, linked into `.claude/agents/`. |

These are tools for agents, not an app runtime or a claim that research has been performed. This is the requested project-skills copy, not the full upstream plugin: plugin commands/hooks and upstream top-level scripts are not installed. If a selected workflow needs those, report the missing dependency before claiming its checks ran. Some optional upstream modes use external APIs; do not enable extra paid calls without agreement.

The installer replaces only those five third-party skill folders, `shared/`, `docs/design/`, their licence and the named screening reviewer. It never deletes `.agents/skills/` as a whole. Re-running it preserves project-owned skills and unrelated Claude agents. Downloaded content and its symlinks are ignored by Git.

## Licence and credit

Copyright © 2026 **Cheng-I Wu (Imbad0202)**. Upstream uses **Creative Commons Attribution–NonCommercial 4.0 International (CC BY-NC 4.0)**. The unmodified licence is installed at `.agents/skills/LICENSE`; retain the credit and check the licence before commercial reuse. This licence covers the downloaded research tools, not an invented licence for RemitLens.

## Project-owned skills: T3

These do not exist yet; Tolga creates and tracks them in T3:

| Skill | Required outcome |
|---|---|
| `ui-check` | Check the changed phone flows, both languages, accessibility and real screenshots; report actual evidence and remaining mocks. |
| `receipt-eval` | Evaluate synthetic receipt cases, investigate failures and keep a repeatable accuracy/regression loop. |
| `privacy-guard` | Review the diff for secrets, personal data, retained images and unsafe sharing/access boundaries. |
| `board` | Update only the current developer's board rows and append concrete Codex evidence to the log. |

`/review` is the agent's code-review command; `codex review --uncommitted` or a base-branch review is the terminal equivalent. T3 documents the available path. Missing skills or commands are blockers, not checks to mark as passed.

## Launch configurations

`.agents/launch.json` and `.claude/launch.json` contain the same laptop and LAN phone configurations on port 3000. Start one at a time. They become runnable only after T3 supplies `package.json`, `npm run dev` and the explicit `allowedDevOrigins` configuration. The LAN option binds to `0.0.0.0`; test actual phone camera/upload access and keep a secure tunnel and fallback video available.
