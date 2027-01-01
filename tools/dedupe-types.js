/**
 * @fileoverview Strips duplicate typedef aliases and `@import` names from
 * the rolled-up file. This is necessary because the TypeScript compiler
 * throws an error when it encounters a duplicate identifier.
 *
 * Usage:
 *  node scripts/strip-typedefs.js filename1.js filename2.js ...
 *
 * @author Nicholas C. Zakas
 */

//-----------------------------------------------------------------------------
// Imports
//-----------------------------------------------------------------------------

import fs from "node:fs";

//-----------------------------------------------------------------------------
// Main
//-----------------------------------------------------------------------------

// read files from the command line
const files = process.argv.slice(2);

const typedefPattern =
	/^(?<start>\/\*\*\s*@typedef\s+\{)import\("(?<importSource>.+?)"\)(?<end>(?:.*\}\s*(?<name>[\w$]+)(?![\w$]))?.*)/u;
const importPattern =
	/^\s*\/\*\*\s*@import\s+\{(?<specifiers>[^}]*)\}\s+from\s+(?<source>"[^"]+"|'[^']+');?\s*\*\/\s*$/u;

files.forEach(filePath => {
	const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/gu);
	const typedefs = new Set();
	const importSources = new Set();
	const outputLines = [];

	/*
	 * Typedefs are exported from the generated type definitions while
	 * `@import` names are not, so when the same name is declared both
	 * ways, keep the typedef no matter where it appears in the file.
	 */
	const declaredNames = new Set(
		lines
			.map(line => line.match(typedefPattern)?.groups.name)
			.filter(Boolean),
	);

	for (const line of lines) {
		const importMatch = line.match(importPattern);

		if (importMatch) {
			// remove any names that were already declared elsewhere in the file
			const { specifiers, source } = importMatch.groups;
			const remaining = specifiers
				.split(",")
				.map(specifier => specifier.trim())
				.filter(Boolean)
				.filter(specifier => {
					const localName = specifier.split(/\s+as\s+/u).at(-1);

					if (declaredNames.has(localName)) {
						return false;
					}

					declaredNames.add(localName);
					return true;
				});

			if (remaining.length > 0) {
				outputLines.push(
					`/** @import { ${remaining.join(", ")} } from ${source} */`,
				);
			}

			continue;
		}

		const match = line.match(typedefPattern);
		if (!match) {
			// not a typedef, so just copy the line
			outputLines.push(line);
		} else if (!typedefs.has(line)) {
			// we haven't seen this typedef before, so process it
			typedefs.add(line);
			const { start, importSource, end } = match.groups;
			const importName = `$${importSource.replace(/\W/gu, "")}`;
			if (!importSources.has(importSource)) {
				// we haven't seen this import before, so add an @import comment
				importSources.add(importSource);
				outputLines.push(
					`/** @import * as ${importName} from "${importSource}"; */`,
				);
			}
			outputLines.push(`${start}${importName}${end}`);
		}
	}

	fs.writeFileSync(filePath, outputLines.join("\n"), "utf8");
});
