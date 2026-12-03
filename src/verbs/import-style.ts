// Responsibility: read how a file, or a whole project, writes the extension
// of its own relative import specifiers. One rule, one place: `fix` writes
// a re-export into an existing file and `init` writes the config's own
// `import type { Config }` line, and a reader should not have to correct
// either one by hand.
// Boundary: text and paths in, one extension out. No analysis, no writing.
import ts from "typescript";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// ".ts" needs `allowImportingTsExtensions`, ".js" is the extension a
// nodenext project writes for a TypeScript file, and "" is what a bundler
// project writes. Only these three: no project writes ".tsx" for a module
// whose own file is ".ts".
export type ImportExtension = ".ts" | ".js" | "";

export function specifierExtension(specifier: string): ImportExtension {
  return /\.ts$/.test(specifier) ? ".ts" : /\.js$/.test(specifier) ? ".js" : "";
}

// Enough files to outvote one outlier (a single migrated file in a project
// that writes every other specifier the other way), few enough that init
// never reads a whole large repository to answer one question about style.
const SAMPLE_FILES = 50;

function relativeSpecifiers(path: string, text: string): string[] {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, false);
  const specifiers: string[] = [];
  for (const statement of source.statements) {
    const specifier = ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)
      ? statement.moduleSpecifier
      : undefined;
    if (specifier === undefined || !ts.isStringLiteral(specifier) || !specifier.text.startsWith(".")) continue;
    specifiers.push(specifier.text);
  }
  return specifiers;
}

// The extension the project's own relative imports use most. `files` are
// project-relative paths; a file that cannot be read is skipped, since this
// only chooses a style and never decides whether a path is real.
// ".js" on a tie or on no evidence at all: that is the extension a
// TypeScript project writes without opting into anything, so a project with
// no relative import of its own keeps reading what every earlier version of
// archstrict wrote.
export function projectImportExtension(projectRoot: string, files: readonly string[]): ImportExtension {
  const counts = new Map<ImportExtension, number>();
  let sampled = 0;
  for (const file of files) {
    if (sampled >= SAMPLE_FILES) break;
    let text: string;
    try {
      text = readFileSync(join(projectRoot, file), "utf8");
    } catch {
      continue;
    }
    const specifiers = relativeSpecifiers(file, text);
    if (specifiers.length === 0) continue;
    sampled++;
    for (const specifier of specifiers) {
      const extension = specifierExtension(specifier);
      counts.set(extension, (counts.get(extension) ?? 0) + 1);
    }
  }
  let winner: ImportExtension = ".js";
  let best = 0;
  for (const extension of [".js", ".ts", ""] as const) {
    const count = counts.get(extension) ?? 0;
    if (count > best) {
      winner = extension;
      best = count;
    }
  }
  return winner;
}
