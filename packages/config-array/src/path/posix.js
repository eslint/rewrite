/**
 * @fileoverview Posix path functions used by `ConfigArray`.
 *
 * Adapted from `@std/path` v1.1.6: https://github.com/denoland/std/tree/main/path
 * Only the functions that `ConfigArray` needs are included, and they accept
 * strings only, not `URL` objects.
 */

// Copyright 2018-2026 the Deno authors. MIT license.
// Copyright the Browserify authors. MIT License.
// Ported from https://github.com/browserify/path-browserify/
// See the license notice in common.js.

//------------------------------------------------------------------------------
// Imports
//------------------------------------------------------------------------------

import {
	assertPath,
	cwd,
	isPosixPathSeparator,
	normalizeString,
	stripTrailingSeparators,
} from "./common.js";

//------------------------------------------------------------------------------
// Exports
//------------------------------------------------------------------------------

/**
 * The character used to separate components of a file path.
 */
export const SEPARATOR = "/";

/**
 * Returns the directory path of a path.
 * @param {string} path The path to get the directory from.
 * @returns {string} The directory path.
 */
export function dirname(path) {
	assertPath(path);

	if (path.length === 0) {
		return ".";
	}

	let end = -1;
	let matchedNonSeparator = false;

	for (let i = path.length - 1; i >= 1; --i) {
		if (isPosixPathSeparator(path.charCodeAt(i))) {
			if (matchedNonSeparator) {
				end = i;
				break;
			}
		} else {
			matchedNonSeparator = true;
		}
	}

	/*
	 * No matches. Fallback based on provided path:
	 * - leading slashes paths: "/foo" => "/", "///foo" => "/"
	 * - no slash path: "foo" => "."
	 */
	if (end === -1) {
		return isPosixPathSeparator(path.charCodeAt(0)) ? "/" : ".";
	}

	return stripTrailingSeparators(path.slice(0, end), isPosixPathSeparator);
}

/**
 * Checks whether a path is absolute.
 * @param {string} path The path to check.
 * @returns {boolean} `true` if the path is absolute.
 */
export function isAbsolute(path) {
	assertPath(path);
	return path.length > 0 && isPosixPathSeparator(path.charCodeAt(0));
}

/**
 * Normalizes a path, resolving `.` and `..` segments.
 * @param {string} path The path to normalize.
 * @returns {string} The normalized path.
 */
function normalize(path) {
	assertPath(path);

	if (path.length === 0) {
		return ".";
	}

	const absolute = isPosixPathSeparator(path.charCodeAt(0));
	const trailingSeparator = isPosixPathSeparator(
		path.charCodeAt(path.length - 1),
	);

	let normalized = normalizeString(
		path,
		!absolute,
		"/",
		isPosixPathSeparator,
	);

	if (normalized.length === 0 && !absolute) {
		normalized = ".";
	}

	if (normalized.length > 0 && trailingSeparator) {
		normalized += "/";
	}

	if (absolute) {
		return `/${normalized}`;
	}

	return normalized;
}

/**
 * Joins path segments and normalizes the result.
 * @param {...string} paths The path segments to join.
 * @returns {string} The joined path.
 */
export function join(...paths) {
	paths.forEach(path => assertPath(path));

	const joined = paths.filter(path => path.length > 0).join("/");

	return joined === "" ? "." : normalize(joined);
}

/**
 * Resolves path segments into an absolute path.
 * @param {...string} pathSegments The path segments to resolve.
 * @returns {string} The resolved path.
 */
export function resolve(...pathSegments) {
	let resolvedPath = "";
	let resolvedAbsolute = false;

	for (let i = pathSegments.length - 1; i >= -1 && !resolvedAbsolute; i--) {
		const path =
			i >= 0
				? pathSegments[i]
				: cwd(
						"Resolved a relative path without a current working directory (CWD)",
					);

		assertPath(path);

		// Skip empty entries
		if (path.length === 0) {
			continue;
		}

		resolvedPath = `${path}/${resolvedPath}`;
		resolvedAbsolute = isPosixPathSeparator(path.charCodeAt(0));
	}

	/*
	 * At this point the path should be resolved to a full absolute path, but
	 * handle relative paths to be safe (might happen when cwd() fails).
	 */
	resolvedPath = normalizeString(
		resolvedPath,
		!resolvedAbsolute,
		"/",
		isPosixPathSeparator,
	);

	if (resolvedAbsolute) {
		return `/${resolvedPath}`;
	}

	return resolvedPath.length > 0 ? resolvedPath : ".";
}

/**
 * Returns the relative path from `from` to `to`.
 * @param {string} from The path to start from.
 * @param {string} to The path to get to.
 * @returns {string} The relative path.
 */
export function relative(from, to) {
	assertPath(from);
	assertPath(to);

	if (from === to) {
		return "";
	}

	const fromPath = resolve(from);
	const toPath = resolve(to);

	if (fromPath === toPath) {
		return "";
	}

	// Trim any leading slashes
	let fromStart = 1;
	const fromEnd = fromPath.length;

	for (; fromStart < fromEnd; ++fromStart) {
		if (!isPosixPathSeparator(fromPath.charCodeAt(fromStart))) {
			break;
		}
	}

	const fromLen = fromEnd - fromStart;

	// Trim any leading slashes
	let toStart = 1;
	const toEnd = toPath.length;

	for (; toStart < toEnd; ++toStart) {
		if (!isPosixPathSeparator(toPath.charCodeAt(toStart))) {
			break;
		}
	}

	const toLen = toEnd - toStart;

	// Compare paths to find the longest common path from root
	const length = fromLen < toLen ? fromLen : toLen;
	let lastCommonSep = -1;
	let i = 0;

	for (; i <= length; ++i) {
		if (i === length) {
			if (toLen > length) {
				if (isPosixPathSeparator(toPath.charCodeAt(toStart + i))) {
					/*
					 * We get here if `from` is the exact base path for `to`.
					 * For example: from='/foo/bar'; to='/foo/bar/baz'
					 */
					return toPath.slice(toStart + i + 1);
				}

				if (i === 0) {
					/*
					 * We get here if `from` is the root.
					 * For example: from='/'; to='/foo'
					 */
					return toPath.slice(toStart + i);
				}
			} else if (fromLen > length) {
				if (isPosixPathSeparator(fromPath.charCodeAt(fromStart + i))) {
					/*
					 * We get here if `to` is the exact base path for `from`.
					 * For example: from='/foo/bar/baz'; to='/foo/bar'
					 */
					lastCommonSep = i;
				} else if (i === 0) {
					/*
					 * We get here if `to` is the root.
					 * For example: from='/foo'; to='/'
					 */
					lastCommonSep = 0;
				}
			}

			break;
		}

		const fromCode = fromPath.charCodeAt(fromStart + i);
		const toCode = toPath.charCodeAt(toStart + i);

		if (fromCode !== toCode) {
			break;
		}

		if (isPosixPathSeparator(fromCode)) {
			lastCommonSep = i;
		}
	}

	let out = "";

	// Generate the relative path based on the path difference between `to` and `from`
	for (i = fromStart + lastCommonSep + 1; i <= fromEnd; ++i) {
		if (i === fromEnd || isPosixPathSeparator(fromPath.charCodeAt(i))) {
			out += out.length === 0 ? ".." : "/..";
		}
	}

	// Lastly, append the rest of the destination (`to`) path that comes after the common path parts
	if (out.length > 0) {
		return out + toPath.slice(toStart + lastCommonSep);
	}

	toStart += lastCommonSep;

	if (isPosixPathSeparator(toPath.charCodeAt(toStart))) {
		++toStart;
	}

	return toPath.slice(toStart);
}

/**
 * Returns the path unchanged. Namespaced paths only exist on Windows.
 * @param {string} path The path.
 * @returns {string} The same path.
 */
export function toNamespacedPath(path) {
	return path;
}
