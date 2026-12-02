// Security check (PLAN 7.3): every server action calls a guard on its first line.
import { readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

// These run with no login on purpose. Anything else must call a guard first.
const PUBLIC_ACTIONS = new Set([
  "login",
  "logout",
  "requestPasswordReset",
  "completePasswordReset",
  // the invited person has no account yet; the link's secret is what is checked
  "acceptInvite",
  "submitLeadAction",
]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

// each exported async function with the first statement of its body
function actionsIn(source: string): Array<{ name: string; first: string }> {
  const lines = source.split("\n");
  const found: Array<{ name: string; first: string }> = [];
  lines.forEach((line, index) => {
    const match = /^export async function (\w+)/.exec(line);
    if (!match) return;
    // the signature ends at the first line that starts at column 0 and ends with "{"
    let open = index;
    while (!/^\S.*\{$/.test(lines[open])) open++;
    let first = "";
    for (let next = open + 1; next < lines.length; next++) {
      first += lines[next].trim() + " ";
      if (lines[next].trimEnd().endsWith(";")) break;
    }
    found.push({ name: match[1], first });
  });
  return found;
}

const serverActionFiles = sourceFiles("app").filter((path) =>
  /^\s*["']use server["'];/.test(readFileSync(path, "utf8")),
);

describe("server actions", () => {
  it("finds the action files", () => {
    expect(serverActionFiles.length).toBeGreaterThanOrEqual(5);
  });

  it.each(serverActionFiles)("%s: every action starts with a guard", (path) => {
    const actions = actionsIn(readFileSync(path, "utf8"));
    expect(actions.length).toBeGreaterThan(0);

    const unguarded = actions
      .filter((action) => !PUBLIC_ACTIONS.has(action.name))
      .filter(
        (action) =>
          !/await require(DealerMember|PlatformAdmin)\(/.test(action.first),
      )
      .map((action) => action.name);
    expect(unguarded).toEqual([]);
  });

  it("keeps the list of public actions short and known", () => {
    const names = serverActionFiles.flatMap((path) =>
      actionsIn(readFileSync(path, "utf8")).map((action) => action.name),
    );
    const publicFound = names.filter((name) => PUBLIC_ACTIONS.has(name)).sort();
    expect(publicFound).toEqual([...PUBLIC_ACTIONS].sort());
  });
});

// Route handlers too: the first statement checks access, except the two public
// files every site serves to search engines.
const PUBLIC_ROUTES = new Set(["robots.txt", "sitemap.xml"]);
const routeFiles = sourceFiles("app").filter(
  (path) => basename(path) === "route.ts",
);

describe("route handlers", () => {
  it.each(routeFiles)("%s: checks access first", (path) => {
    const folder = basename(dirname(path));
    const handlers = actionsIn(readFileSync(path, "utf8"));
    expect(handlers.length).toBeGreaterThan(0);
    if (PUBLIC_ROUTES.has(folder)) return;
    const unguarded = handlers
      .filter(
        (handler) =>
          !/(await require(DealerMember|PlatformAdmin)\(|requireCronSecret\()/.test(
            handler.first,
          ),
      )
      .map((handler) => handler.name);
    expect(unguarded).toEqual([]);
  });
});
