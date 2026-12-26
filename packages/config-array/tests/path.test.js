/**
 * @fileoverview Tests for the copied path functions.
 *
 * The test cases for `relative()` are adapted from `@std/path`:
 * https://github.com/denoland/std/blob/main/path/relative_test.ts
 */

//-----------------------------------------------------------------------------
// Imports
//-----------------------------------------------------------------------------

import { relative as posixRelative } from "../src/path/posix.js";
import { relative as windowsRelative } from "../src/path/windows.js";
import assert from "node:assert";

//-----------------------------------------------------------------------------
// Data
//-----------------------------------------------------------------------------

const relativeTests = {
	// arguments: from, to, expected result
	windows: [
		["c:/blah\\blah", "d:/games", "d:\\games"],
		["c:/aaaa/bbbb", "c:/aaaa", ".."],
		["c:/aaaa/bbbb", "c:/cccc", "..\\..\\cccc"],
		["c:/aaaa/bbbb", "c:/aaaa/bbbb", ""],
		["c:/aaaa/bbbb", "c:/aaaa/cccc", "..\\cccc"],
		["c:/aaaa/", "c:/aaaa/cccc", "cccc"],
		["c:/", "c:\\aaaa\\bbbb", "aaaa\\bbbb"],
		["c:/aaaa/bbbb", "d:\\", "d:\\"],
		["c:/AaAa/bbbb", "c:/aaaa/bbbb", ""],
		["c:/aaaaa/", "c:/aaaa/cccc", "..\\aaaa\\cccc"],
		["C:\\foo\\bar\\baz\\quux", "C:\\", "..\\..\\..\\.."],
		[
			"C:\\foo\\test",
			"C:\\foo\\test\\bar\\package.json",
			"bar\\package.json",
		],
		["C:\\foo\\bar\\baz-quux", "C:\\foo\\bar\\baz", "..\\baz"],
		["C:\\foo\\bar\\baz", "C:\\foo\\bar\\baz-quux", "..\\baz-quux"],
		["\\\\foo\\bar", "\\\\foo\\bar\\baz", "baz"],
		["\\\\foo\\bar\\baz", "\\\\foo\\bar", ".."],
		["\\\\foo\\bar\\baz-quux", "\\\\foo\\bar\\baz", "..\\baz"],
		["\\\\foo\\bar\\baz", "\\\\foo\\bar\\baz-quux", "..\\baz-quux"],
		["C:\\baz-quux", "C:\\baz", "..\\baz"],
		["C:\\baz", "C:\\baz-quux", "..\\baz-quux"],
		["\\\\foo\\baz-quux", "\\\\foo\\baz", "..\\baz"],
		["\\\\foo\\baz", "\\\\foo\\baz-quux", "..\\baz-quux"],
		["C:\\baz", "\\\\foo\\bar\\baz", "\\\\foo\\bar\\baz"],
		["\\\\foo\\bar\\baz", "C:\\baz", "C:\\baz"],

		// Lowercasing "İ" (U+0130) changes the length of a path: https://github.com/denoland/std/issues/7336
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
		["C:\\\u0130\\\u0130\\a", "C:\\\u0130\\\u0130\\a\\bcd.ts", "bcd.ts"],
		["c:\\a\\\u0130", "c:\\a\\\u0130\\test.txt", "test.txt"],
		[
			"c:\\\u0130\\a\\\u0130",
			"c:\\\u0130\\b\\\u0130\\test.txt",
			"..\\..\\b\\\u0130\\test.txt",
		],
		[
			"c:\\i\u0307\\a\\\u0130",
			"c:\\\u0130\\b\\\u0130\\test.txt",
			"..\\..\\b\\\u0130\\test.txt",
		],
		[
			"c:\\\u00df\\a\\\u00df",
			"c:\\\u00df\\b\\\u00df\\test.txt",
			"..\\..\\b\\\u00df\\test.txt",
		],
		["C:\\", "C:\\\u0130PTV", "\u0130PTV"],
		["C:\\\u0130PTV\\player", "C:\\", "..\\.."],
		["C:\\\u0130PTV\\player", "D:\\other\\target", "D:\\other\\target"],

		// Namespaced and UNC paths, as used by `ConfigArray`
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
			"\\\\?\\C:\\Users\\EM\u0130R\\app",
			"\\\\?\\D:\\file.js",
			"..\\..\\..\\..\\D:\\file.js",
		],
		[
			"\\\\NAS\\\u0130\\app",
			"\\\\NAS\\\u0130\\app\\src\\file.js",
			"src\\file.js",
		],
		[
			"\\\\NAS\\share\\\u0130",
			"\\\\OTHER\\share\\file.js",
			"\\\\OTHER\\share\\file.js",
		],
		[
			"\\\\?\\UNC\\NAS\\share\\\u0130",
			"\\\\?\\UNC\\NAS\\other\\file.js",
			"..\\..\\other\\file.js",
		],
	],
	posix: [
		["/var/lib", "/var", ".."],
		["/var/lib", "/bin", "../../bin"],
		["/var/lib", "/var/lib", ""],
		["/var/lib", "/var/apache", "../apache"],
		["/var/", "/var/lib", "lib"],
		["/", "/var/lib", "var/lib"],
		["/foo/test", "/foo/test/bar/package.json", "bar/package.json"],
		["/Users/a/web/b/test/mails", "/Users/a/web/b", "../.."],
		["/foo/bar/baz-quux", "/foo/bar/baz", "../baz"],
		["/foo/bar/baz", "/foo/bar/baz-quux", "../baz-quux"],
		["/baz-quux", "/baz", "../baz"],
		["/baz", "/baz-quux", "../baz-quux"],
	],
};

//-----------------------------------------------------------------------------
// Tests
//-----------------------------------------------------------------------------

describe("posix.relative()", () => {
	for (const [from, to, expected] of relativeTests.posix) {
		it(`should return "${expected}" for "${from}" and "${to}"`, () => {
			assert.strictEqual(posixRelative(from, to), expected);
		});
	}
});

describe("windows.relative()", () => {
	for (const [from, to, expected] of relativeTests.windows) {
		it(`should return "${expected}" for "${from}" and "${to}"`, () => {
			assert.strictEqual(windowsRelative(from, to), expected);
		});
	}
});
