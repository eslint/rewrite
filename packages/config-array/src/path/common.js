/**
 * @fileoverview Helpers shared by the posix and Windows path implementations.
 *
 * Adapted from `@std/path` v1.1.6: https://github.com/denoland/std/tree/main/path
 */

//------------------------------------------------------------------------------
// Constants
//------------------------------------------------------------------------------

/*!
 * The path functions in `src/path/` are adapted from `@std/path`
 * (https://github.com/denoland/std/tree/main/path), which is ported from
 * path-browserify (https://github.com/browserify/path-browserify).
 *
 * MIT License
 *
 * Copyright 2018-2026 the Deno authors.
 * Copyright (c) 2013 James Halliday
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

const CHAR_UPPERCASE_A = 65; /* A */
const CHAR_LOWERCASE_A = 97; /* a */
const CHAR_UPPERCASE_Z = 90; /* Z */
const CHAR_LOWERCASE_Z = 122; /* z */
export const CHAR_DOT = 46; /* . */
const CHAR_FORWARD_SLASH = 47; /* / */
export const CHAR_BACKWARD_SLASH = 92; /* \ */
export const CHAR_COLON = 58; /* : */
export const CHAR_QUESTION_MARK = 63; /* ? */

//------------------------------------------------------------------------------
// Helpers
//------------------------------------------------------------------------------

/**
 * Throws if the given value is not a string.
 * @param {string} path The value to check.
 * @returns {void}
 * @throws {TypeError} If `path` is not a string.
 */
export function assertPath(path) {
	if (typeof path !== "string") {
		throw new TypeError(
			`Path must be a string, received "${JSON.stringify(path)}"`,
		);
	}
}

/**
 * Checks whether a character code is a forward slash.
 * @param {number} code The character code to check.
 * @returns {boolean} `true` if the character is `/`.
 */
export function isPosixPathSeparator(code) {
	return code === CHAR_FORWARD_SLASH;
}

/**
 * Checks whether a character code is a forward slash or a backslash.
 * @param {number} code The character code to check.
 * @returns {boolean} `true` if the character is `/` or `\`.
 */
export function isPathSeparator(code) {
	return code === CHAR_FORWARD_SLASH || code === CHAR_BACKWARD_SLASH;
}

/**
 * Checks whether a character code is an ASCII letter that can be a drive
 * letter.
 * @param {number} code The character code to check.
 * @returns {boolean} `true` if the character is in `A-Z` or `a-z`.
 */
export function isWindowsDeviceRoot(code) {
	return (
		(code >= CHAR_LOWERCASE_A && code <= CHAR_LOWERCASE_Z) ||
		(code >= CHAR_UPPERCASE_A && code <= CHAR_UPPERCASE_Z)
	);
}

/**
 * Removes trailing separators from a path, but keeps a lone root separator.
 * @param {string} segment The path to strip.
 * @param {(code: number) => boolean} isSep Checks whether a character code is a separator.
 * @returns {string} The path without trailing separators.
 */
export function stripTrailingSeparators(segment, isSep) {
	if (segment.length <= 1) {
		return segment;
	}

	let end = segment.length;

	for (let i = segment.length - 1; i > 0; i--) {
		if (isSep(segment.charCodeAt(i))) {
			end = i;
		} else {
			break;
		}
	}

	return segment.slice(0, end);
}

/**
 * Resolves `.` and `..` segments in a path.
 * @param {string} path The path to normalize, without its root.
 * @param {boolean} allowAboveRoot Whether `..` segments may remain at the start.
 * @param {string} separator The separator to use in the result.
 * @param {(code: number) => boolean} isSep Checks whether a character code is a separator.
 * @returns {string} The normalized path.
 */
export function normalizeString(path, allowAboveRoot, separator, isSep) {
	let res = "";
	let lastSegmentLength = 0;
	let lastSlash = -1;
	let dots = 0;
	let code;

	for (let i = 0; i <= path.length; ++i) {
		if (i < path.length) {
			code = path.charCodeAt(i);
		} else if (isSep(code)) {
			break;
		} else {
			code = CHAR_FORWARD_SLASH;
		}

		if (isSep(code)) {
			// Empty segments and `.` segments are dropped
			if (lastSlash === i - 1 || dots === 1) {
				lastSlash = i;
				dots = 0;
				continue;
			}

			if (dots === 2) {
				if (
					res.length < 2 ||
					lastSegmentLength !== 2 ||
					res.charCodeAt(res.length - 1) !== CHAR_DOT ||
					res.charCodeAt(res.length - 2) !== CHAR_DOT
				) {
					if (res.length > 2) {
						const lastSlashIndex = res.lastIndexOf(separator);

						if (lastSlashIndex === -1) {
							res = "";
							lastSegmentLength = 0;
						} else {
							res = res.slice(0, lastSlashIndex);
							lastSegmentLength =
								res.length - 1 - res.lastIndexOf(separator);
						}

						lastSlash = i;
						dots = 0;
						continue;
					} else if (res.length === 2 || res.length === 1) {
						res = "";
						lastSegmentLength = 0;
						lastSlash = i;
						dots = 0;
						continue;
					}
				}

				if (allowAboveRoot) {
					if (res.length > 0) {
						res += `${separator}..`;
					} else {
						res = "..";
					}

					lastSegmentLength = 2;
				}
			} else {
				if (res.length > 0) {
					res += separator + path.slice(lastSlash + 1, i);
				} else {
					res = path.slice(lastSlash + 1, i);
				}

				lastSegmentLength = i - lastSlash - 1;
			}

			lastSlash = i;
			dots = 0;
		} else if (code === CHAR_DOT && dots !== -1) {
			++dots;
		} else {
			dots = -1;
		}
	}

	return res;
}

/**
 * Returns the current working directory.
 * @param {string} errorMessage The message of the error thrown when there is no current working directory.
 * @returns {string} The current working directory.
 * @throws {TypeError} If the current working directory is not available.
 */
export function cwd(errorMessage) {
	const global = /** @type {any} */ (globalThis);
	const getCwd = global.process?.cwd ?? global.Deno?.cwd;

	if (typeof getCwd !== "function") {
		throw new TypeError(errorMessage);
	}

	return getCwd();
}
