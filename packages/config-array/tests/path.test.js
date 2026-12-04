/**
 * @fileoverview Tests for the copied path functions.
 */

//-----------------------------------------------------------------------------
// Imports
//-----------------------------------------------------------------------------

import { relative } from "../src/path/windows.js";
import assert from "node:assert";

//-----------------------------------------------------------------------------
// Tests
//-----------------------------------------------------------------------------

describe("Windows path functions", () => {
	describe("relative()", () => {
		const tests = [
			// arguments: from, to, expected result
			["C:\\foo\\bar", "C:\\foo\\bar\\baz", "baz"],
			["C:\\foo\\bar", "c:\\FOO\\bar\\baz", "baz"],
			["C:\\foo\\bar", "C:\\foo\\baz", "..\\baz"],
			["C:\\foo\\bar", "C:\\", "..\\.."],
			["C:\\", "C:\\foo", "foo"],
			["C:\\foo", "D:\\foo", "D:\\foo"],
			["\\\\?\\C:\\foo", "\\\\?\\C:\\foo\\bar.js", "bar.js"],

			// Lowercasing "İ" (U+0130) changes the length of the path: https://github.com/denoland/std/issues/7336
			[
				"C:\\\u0130PTV\\player",
				"C:\\\u0130PTV\\player\\node_modules\\zod\\index.ts",
				"node_modules\\zod\\index.ts",
			],
			[
				"C:\\\u0130PTV\\player",
				"C:\\\u0130PTV\\player\\src\\main.ts",
				"src\\main.ts",
			],
			[
				"C:\\\u0130\\\u0130\\a",
				"C:\\\u0130\\\u0130\\a\\bcd.ts",
				"bcd.ts",
			],
			["c:\\a\\\u0130", "c:\\a\\\u0130\\test.txt", "test.txt"],
			[
				"c:\\\u0130\\a\\\u0130",
				"c:\\\u0130\\b\\\u0130\\test.txt",
				"..\\..\\b\\\u0130\\test.txt",
			],
			["C:\\", "C:\\\u0130PTV", "\u0130PTV"],
			["C:\\\u0130PTV\\player", "C:\\", "..\\.."],
			["C:\\\u0130PTV\\player", "D:\\other\\target", "D:\\other\\target"],
			[
				"\\\\?\\C:\\Users\\EM\u0130R\\app",
				"\\\\?\\C:\\Users\\EM\u0130R\\app\\node_modules\\pkg\\index.js",
				"node_modules\\pkg\\index.js",
			],
			[
				"\\\\?\\C:\\Users\\EM\u0130R\\app",
				"\\\\?\\C:\\Users\\EM\u0130R\\other\\file.js",
				"..\\other\\file.js",
			],
			[
				"\\\\NAS\\\u0130\\app",
				"\\\\NAS\\\u0130\\app\\src\\file.js",
				"src\\file.js",
			],
		];

		for (const [from, to, expected] of tests) {
			it(`should return "${expected}" for "${from}" and "${to}"`, () => {
				assert.strictEqual(relative(from, to), expected);
			});
		}
	});
});
