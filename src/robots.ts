/**
 * Minimal robots.txt parser: user-agent groups with allow/disallow rules
 * and sitemap declarations. Enough to answer "is agent X allowed at /".
 */

export interface RobotsGroup {
  userAgents: string[];
  rules: { type: "allow" | "disallow"; path: string }[];
}

export interface ParsedRobots {
  groups: RobotsGroup[];
  sitemaps: string[];
}

export function parseRobots(text: string): ParsedRobots {
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  let current: RobotsGroup | null = null;
  let lastLineWasUa = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();

    if (key === "sitemap") {
      if (value) sitemaps.push(value);
      continue;
    }

    if (key === "user-agent") {
      if (!lastLineWasUa || !current) {
        current = { userAgents: [], rules: [] };
        groups.push(current);
      }
      current.userAgents.push(value.toLowerCase());
      lastLineWasUa = true;
      continue;
    }

    lastLineWasUa = false;
    if (key === "allow" || key === "disallow") {
      if (!current) {
        current = { userAgents: ["*"], rules: [] };
        groups.push(current);
      }
      current.rules.push({ type: key, path: value });
    }
  }

  return { groups, sitemaps };
}

function groupFor(robots: ParsedRobots, agent: string): RobotsGroup | null {
  const a = agent.toLowerCase();
  let exact: RobotsGroup | null = null;
  let wildcard: RobotsGroup | null = null;
  for (const g of robots.groups) {
    for (const ua of g.userAgents) {
      if (ua !== "*" && (a.includes(ua) || ua.includes(a)) && !exact) exact = g;
      if (ua === "*" && !wildcard) wildcard = g;
    }
  }
  return exact ?? wildcard;
}

/**
 * Longest-match wins; on a tie, allow wins. An empty Disallow value allows all.
 */
export function isAllowed(robots: ParsedRobots, agent: string, path = "/"): boolean {
  const group = groupFor(robots, agent);
  if (!group) return true;

  let bestLen = -1;
  let allowed = true;
  for (const rule of group.rules) {
    if (rule.path === "" && rule.type === "disallow") continue; // empty disallow = allow all
    if (!path.startsWith(rule.path)) continue;
    const len = rule.path.length;
    if (len > bestLen || (len === bestLen && rule.type === "allow")) {
      bestLen = len;
      allowed = rule.type === "allow";
    }
  }
  return allowed;
}

/** True when the wildcard group disallows the whole site. */
export function hasBlanketDisallow(robots: ParsedRobots): boolean {
  for (const g of robots.groups) {
    if (!g.userAgents.includes("*")) continue;
    if (g.rules.some((r) => r.type === "disallow" && r.path === "/")) return true;
  }
  return false;
}
