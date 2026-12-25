const BADGE = { critical: "🔴 critical", high: "🟠 high", medium: "🟡 medium", low: "🔵 low" };

function md(s) {
  return String(s ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function code(s) {
  return "`" + String(s ?? "").replace(/`/g, "'") + "`";
}

export function buildSummary({ cfg, specs, findings, breakingChanges, counts, score, grade, gates, breakingCompared, notes }) {
  const lines = [];
  const status = gates.passed ? "✅ Passed" : "❌ Failed";
  lines.push("# OpenAPI Security & Breaking Change Guard");
  lines.push("");
  lines.push(`**${status}** · Security score **${score}/100** · Grade **${grade}**`);
  lines.push("");
  lines.push("| Metric | Value |");
  lines.push("|---|---|");
  lines.push(`| Security score | ${score} / 100 |`);
  lines.push(`| Grade | ${grade} |`);
  lines.push(`| Specs audited | ${specs.length} |`);
  lines.push(`| Security findings | ${findings.length} |`);
  lines.push(`| 🔴 Critical | ${counts.critical} |`);
  lines.push(`| 🟠 High | ${counts.high} |`);
  lines.push(`| 🟡 Medium | ${counts.medium} |`);
  lines.push(`| 🔵 Low | ${counts.low} |`);
  lines.push(`| Breaking changes | ${breakingCompared ? breakingChanges.length : "not compared"} |`);
  lines.push(`| Gate | ${gates.passed ? "passed" : "failed"} |`);
  lines.push("");

  lines.push("## Specs");
  lines.push("");
  lines.push("| File | Dialect | Version | Operations |");
  lines.push("|---|---|---|---|");
  for (const s of specs) {
    lines.push(`| ${code(s.display)} | ${md(s.dialect)} | ${md(s.version)} | ${s.operations} |`);
  }
  lines.push("");

  if (gates.failures.length) {
    lines.push("## Gate failures");
    lines.push("");
    for (const f of gates.failures) lines.push(`- ❌ ${md(f)}`);
    lines.push("");
  }
  if (notes && notes.length) {
    lines.push("## Notes");
    lines.push("");
    for (const n of notes) lines.push(`- ${md(n)}`);
    lines.push("");
  }

  lines.push("## Top security findings");
  lines.push("");
  if (!findings.length) {
    lines.push("No security findings. 🎉");
  } else {
    lines.push("| Severity | Rule | Location | Finding |");
    lines.push("|---|---|---|---|");
    for (const f of findings.slice(0, 30)) {
      lines.push(`| ${BADGE[f.severity] || md(f.severity)} | ${code(f.ruleId)} | ${code((f.display || "") + "#" + f.pointer)} | ${md(f.message)} |`);
    }
    if (findings.length > 30) lines.push(`\n_…and ${findings.length - 30} more finding(s). See SARIF or the log for the full list._`);
  }
  lines.push("");

  if (breakingCompared) {
    lines.push("## Breaking changes");
    lines.push("");
    if (!breakingChanges.length) {
      lines.push("No breaking changes detected against the base spec. ✅");
    } else {
      lines.push("| Rule | Location | Change |");
      lines.push("|---|---|---|");
      for (const b of breakingChanges.slice(0, 30)) {
        lines.push(`| ${code(b.ruleId)} | ${code((b.display || "") + "#" + b.pointer)} | ${md(b.message)} |`);
      }
      if (breakingChanges.length > 30) lines.push(`\n_…and ${breakingChanges.length - 30} more breaking change(s)._`);
    }
    lines.push("");
  }

  lines.push("---");
  lines.push("");
  lines.push("<sub>OpenAPI Security & Breaking Change Guard · Pro API suite: [minjaenova on RapidAPI](https://rapidapi.com/user/minjaenova) · [Install Guard Pro](https://vortex4844.gumroad.com/l/qpdija)</sub>");
  lines.push("");
  return lines.join("\n");
}
