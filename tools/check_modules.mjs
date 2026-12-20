// check_modules.mjs: parse every script and wire up its imports without running anything. Run by tools/check.py:
//   node --experimental-vm-modules tools/check_modules.mjs
// It finds syntax errors, imports of files that do not exist, and imports of names a file does not export.
// The page's import map (in index.html) says where 'three' lives, exactly as the browser reads it.
import vm from "node:vm";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rel = (f) => path.relative(root, f);
const map = JSON.parse(
  fs
    .readFileSync(path.join(root, "index.html"), "utf8")
    .match(/<script type="importmap">([\s\S]*?)<\/script>/)[1],
).imports;
const cache = new Map(),
  said = new Set(),
  say = (s) => {
    if (!said.has(s)) {
      said.add(s);
      console.log(s);
    }
  };

// vm does not say where a syntax error is; node --check on a copy does.
function lineOf(file) {
  const tmp = path.join(
    fs.mkdtempSync(path.join(os.tmpdir(), "check-")),
    "m.mjs",
  );
  fs.copyFileSync(file, tmp);
  const err =
    spawnSync(process.execPath, ["--check", tmp], { encoding: "utf8" })
      .stderr || "";
  fs.rmSync(path.dirname(tmp), { recursive: true });
  const m = /m\.mjs:(\d+)/.exec(err);
  return m ? ":" + m[1] : "";
}
function load(file) {
  if (cache.has(file)) return cache.get(file);
  let m;
  try {
    m = new vm.SourceTextModule(fs.readFileSync(file, "utf8"), {
      identifier: file,
      importModuleDynamically: () => {
        throw new Error("not run");
      },
    });
  } catch (e) {
    say(`${rel(file)}${lineOf(file)}: ${e.message}`);
    throw new Error("reported");
  }
  cache.set(file, m);
  return m;
}
function resolve(spec, from) {
  if (spec.startsWith(".") || spec.startsWith("/"))
    return path.resolve(path.dirname(from), spec);
  const key = Object.keys(map)
    .filter((k) => spec === k || (k.endsWith("/") && spec.startsWith(k)))
    .sort((a, b) => b.length - a.length)[0];
  if (!key) {
    say(
      `${rel(from)}: imports '${spec}', which is not in the import map and is not a relative path`,
    );
    throw new Error("reported");
  }
  return path.resolve(root, map[key] + spec.slice(key.length));
}
const link = (spec, ref) => {
  const file = resolve(spec, ref.identifier);
  if (!fs.existsSync(file)) {
    say(
      `${rel(ref.identifier)}: imports '${spec}', which does not exist (${rel(file)})`,
    );
    throw new Error("reported");
  }
  return load(file);
};
// "does not provide an export named X" does not say who asked for X: find the import statements that do.
function importers(name, spec, files) {
  const base = spec
      .split("/")
      .pop()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    re = new RegExp(
      `import\\s*\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from\\s*['"][^'"]*${base}['"]`,
    );
  return files
    .filter((f) => re.test(fs.readFileSync(f, "utf8")))
    .map((f) => {
      const s = fs.readFileSync(f, "utf8");
      return `${rel(f)}:${s.slice(0, s.search(re)).split("\n").length}`;
    });
}

const entries = ["src", "src/landmarks", "labs"].flatMap((d) =>
  fs
    .readdirSync(path.join(root, d))
    .filter((f) => f.endsWith(".js"))
    .map((f) => path.join(root, d, f)),
);
let failed = 0;
for (const file of entries) {
  try {
    load(file);
  } catch {
    failed++;
  }
}
for (const file of entries) {
  const m = cache.get(file);
  if (!m || m.status !== "unlinked") continue;
  try {
    await m.link(link);
  } catch (e) {
    failed++;
    const x =
      /requested module '([^']+)' does not provide an export named '([^']+)'/.exec(
        e.message,
      );
    if (x) {
      const who = importers(x[2], x[1], entries);
      for (const w of who.length ? who : [rel(file)])
        say(`${w}: imports '${x[2]}' from '${x[1]}', which does not export it`);
    } else if (
      !/reported|errored module|not in cache|already been linked/.test(
        e.message,
      )
    )
      say(`${rel(file)}: ${e.message.replaceAll(root + path.sep, "")}`);
  }
}
if (failed && !said.size)
  say(
    "a script failed to load, but the reason could not be worked out: run the page and read the console",
  );
console.log(
  `modules: ${entries.length} scripts, ${said.size ? said.size + (said.size === 1 ? " problem" : " problems") : "all parse and link"}`,
);
process.exit(said.size ? 1 : 0);
