"""Builds docs/index.html (the GitHub Pages site) from the data in build.py."""
import json, html, os

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "build.py")).read().replace("\nmain()", "\n# main()")
B = {"__file__": os.path.join(HERE, "build.py")}
exec(compile(src, "build.py", "exec"), B)

SECTIONS, REPOS, INDEX, L, stars = B["SECTIONS"], B["REPOS"], B["INDEX"], B["L"], B["stars"]
SHORT, EMO = B["SHORT"], B["EMO"]

def count(v):
    return len([x for x in v.replace("; extensions:", ",").replace("; blocks:", ",").split(",") if x.strip()])

total = sum(count(v) for v in INDEX.values())
nrepos = len(set(open(os.path.join(HERE, "data/repos.txt")).read().split()) | set(B["TOOL_META"]))

def install(sk, repo, path):
    if repo in B["INSTALL"]:
        return B["INSTALL"][repo]
    if repo in B.get("TOOLS", ()) or "(app)" in sk:
        return f"git clone https://github.com/{repo}"
    if not repo:
        return "npx skills@latest add f0rgent/claude-skills-catalog --skill " + path.rstrip("/").split("/")[-1]
    if not path or "(" in sk:
        return f"npx skills@latest add {repo}"
    name = sk.split(" / ")[0].strip()
    if " " in name:
        return f"npx skills@latest add {repo}"
    # "owner/repo/name" fails with "No skills found", the CLI needs --skill
    if name not in [x.strip() for x in INDEX.get(repo, "").replace(";", ",").split(",")]:
        return f"npx skills@latest add {repo}"
    # these skills are published under a different name than their folder
    if repo == "vercel-labs/agent-skills" and name in ("composition-patterns", "react-best-practices", "react-native-skills", "react-view-transitions"):
        name = "vercel-" + name
    if name == "unity-mcp-skill":
        name = "unity-mcp-orchestrator"
    return f"npx skills@latest add {repo} --skill {name}"

skills = []
for i, (name, intro, rows) in enumerate(SECTIONS):
    for sk, repo, path, desc in rows:
        skills.append({
            "n": sk, "d": desc, "r": repo or "f0rgent/claude-skills-catalog",
            "u": L(repo, path) if repo else "https://github.com/f0rgent/claude-skills-catalog/tree/main/" + path,
            "s": stars(repo) if repo else "", "c": i, "i": install(sk, repo, path) + (" -a codex" if i >= B["CHATGPT_FROM"] and repo not in B.get("TOOLS", ()) else ""),
        })

picks = len(skills)
for i, rows in B["SECTION_TOOLS"].items():
    for n, repo, _, desc in rows:
        skills.append({"n": n, "d": desc, "r": repo, "u": "https://github.com/" + repo, "s": stars(repo), "c": i, "i": B["INSTALL"].get(repo, f"git clone https://github.com/{repo}"), "o": 1})

niches = [{"t": SHORT[i], "e": EMO[i], "h": SECTIONS[i][0], "x": SECTIONS[i][1], "k": len(SECTIONS[i][2]) + len(B["SECTION_TOOLS"].get(i, [])), "p": int(i >= B["CHATGPT_FROM"]) + int(i >= B["TOOLS_FROM"])} for i in range(len(SECTIONS))]
index = [{"r": r, "s": stars(r), "l": REPOS[r][1], "k": count(INDEX[r]), "v": INDEX[r]} for r in REPOS if r in INDEX]

DATA = json.dumps({"skills": skills, "niches": niches, "index": index}, ensure_ascii=False)

page = open(os.path.join(HERE, "site_template.html")).read()
page = (page.replace("{{DATA}}", DATA)
            .replace("{{TOTAL}}", f"{total:,}")
            .replace("{{REPOS}}", str(nrepos))
            .replace("{{NICHES}}", str(len(SECTIONS) - 1))
            .replace("{{PICKS}}", str(picks)).replace("{{TOOLS}}", str(len(B["TOOL_META"]))))
os.makedirs(os.path.join(HERE, "docs"), exist_ok=True)
open(os.path.join(HERE, "docs/index.html"), "w").write(page)
open(os.path.join(HERE, "docs/.nojekyll"), "w").write("")
print("site:", picks, "picks,", len(B["TOOL_META"]), "tools,", total, "indexed,", nrepos, "repos")
