/**
 * @fileoverview Windows path functions used by `ConfigArray`.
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
	CHAR_BACKWARD_SLASH,
	CHAR_COLON,
	CHAR_DOT,
	CHAR_QUESTION_MARK,
	assertPath,
	cwd,
	isPathSeparator,
	isPosixPathSeparator,
	isWindowsDeviceRoot,
	normalizeString,
	stripTrailingSeparators,
} from "./common.js";

//------------------------------------------------------------------------------
// Exports
//------------------------------------------------------------------------------

/**
 * The character used to separate components of a file path.
 */
export const SEPARATOR = "\\";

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

	const len = path.length;
	let rootEnd = -1;
	let end = -1;
	let matchedSlash = true;
	let offset = 0;
	const code = path.charCodeAt(0);

	// Try to match a root
	if (len > 1) {
		if (isPathSeparator(code)) {
			// Possible UNC root
			rootEnd = offset = 1;

			if (isPathSeparator(path.charCodeAt(1))) {
				// Matched double path separator at beginning
				let j = 2;
				let last = j;

				// Match 1 or more non-path separators
				for (; j < len; ++j) {
					if (isPathSeparator(path.charCodeAt(j))) {
						break;
					}
				}

				if (j < len && j !== last) {
					// Matched!
					last = j;

					// Match 1 or more path separators
					for (; j < len; ++j) {
						if (!isPathSeparator(path.charCodeAt(j))) {
							break;
						}
					}

					if (j < len && j !== last) {
						// Matched!
						last = j;

						// Match 1 or more non-path separators
						for (; j < len; ++j) {
							if (isPathSeparator(path.charCodeAt(j))) {
								break;
							}
						}

						if (j === len) {
							// We matched a UNC root only
							return path;
						}

						if (j !== last) {
							/*
							 * We matched a UNC root with leftovers.
							 * Offset by 1 to include the separator after the UNC root to
							 * treat it as a "normal root" on top of a (UNC) root.
							 */
							rootEnd = offset = j + 1;
						}
					}
				}
			}
		} else if (isWindowsDeviceRoot(code)) {
			// Possible device root
			if (path.charCodeAt(1) === CHAR_COLON) {
				rootEnd = offset = 2;

				if (len > 2 && isPathSeparator(path.charCodeAt(2))) {
					rootEnd = offset = 3;
				}
			}
		}
	} else if (isPathSeparator(code)) {
		// `path` contains just a path separator, exit early to avoid unnecessary work
		return path;
	}

	for (let i = len - 1; i >= offset; --i) {
		if (isPathSeparator(path.charCodeAt(i))) {
			if (!matchedSlash) {
				end = i;
				break;
			}
		} else {
			// We saw the first non-path separator
			matchedSlash = false;
		}
	}

	if (end === -1) {
		if (rootEnd === -1) {
			return ".";
		}

		end = rootEnd;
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

	const len = path.length;

	if (len === 0) {
		return false;
	}

	const code = path.charCodeAt(0);

	if (isPathSeparator(code)) {
		return true;
	}

	// Possible device root
	return (
		isWindowsDeviceRoot(code) &&
		len > 2 &&
		path.charCodeAt(1) === CHAR_COLON &&
		isPathSeparator(path.charCodeAt(2))
	);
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

	const len = path.length;
	let rootEnd = 0;
	let device;
	let absolute = false;
	const code = path.charCodeAt(0);

	// Try to match a root
	if (len > 1) {
		if (isPathSeparator(code)) {
			/*
			 * Possible UNC root.
			 * If we started with a separator, we know we at least have an absolute
			 * path of some kind (UNC or otherwise).
			 */
			absolute = true;

			if (isPathSeparator(path.charCodeAt(1))) {
				// Matched double path separator at beginning
				let j = 2;
				let last = j;

				// Match 1 or more non-path separators
				for (; j < len; ++j) {
					if (isPathSeparator(path.charCodeAt(j))) {
						break;
					}
				}

				if (j < len && j !== last) {
					const firstPart = path.slice(last, j);

					// Matched!
					last = j;

					// Match 1 or more path separators
					for (; j < len; ++j) {
						if (!isPathSeparator(path.charCodeAt(j))) {
							break;
						}
					}

					if (j < len && j !== last) {
						// Matched!
						last = j;

						// Match 1 or more non-path separators
						for (; j < len; ++j) {
							if (isPathSeparator(path.charCodeAt(j))) {
								break;
							}
						}

						if (j === len) {
							/*
							 * We matched a UNC root only.
							 * Return the normalized version of the UNC root since there
							 * is nothing left to process.
							 */
							return `\\\\${firstPart}\\${path.slice(last)}\\`;
						}

						if (j !== last) {
							// We matched a UNC root with leftovers
							device = `\\\\${firstPart}\\${path.slice(last, j)}`;
							rootEnd = j;
						}
					}
				}
			} else {
				rootEnd = 1;
			}
		} else if (isWindowsDeviceRoot(code)) {
			// Possible device root
			if (path.charCodeAt(1) === CHAR_COLON) {
				device = path.slice(0, 2);
				rootEnd = 2;

				if (len > 2 && isPathSeparator(path.charCodeAt(2))) {
					// Treat separator following drive name as an absolute path indicator
					absolute = true;
					rootEnd = 3;
				}
			}
		}
	} else if (isPathSeparator(code)) {
		// `path` contains just a path separator, exit early to avoid unnecessary work
		return "\\";
	}

	let tail;

	if (rootEnd < len) {
		tail = normalizeString(
			path.slice(rootEnd),
			!absolute,
			"\\",
			isPathSeparator,
		);
	} else {
		tail = "";
	}

	if (tail.length === 0 && !absolute) {
		tail = ".";
	}

	if (tail.length > 0 && isPathSeparator(path.charCodeAt(len - 1))) {
		tail += "\\";
	}

	if (device === undefined) {
		if (absolute) {
			return `\\${tail}`;
		}

		return tail;
	}

	if (absolute) {
		return `${device}\\${tail}`;
	}

	return device + tail;
}

/**
 * Joins path segments and normalizes the result.
 * @param {...string} paths The path segments to join.
 * @returns {string} The joined path.
 */
export function join(...paths) {
	paths.forEach(path => assertPath(path));

	const nonEmptyPaths = paths.filter(path => path.length > 0);

	if (nonEmptyPaths.length === 0) {
		return ".";
	}

	/*
	 * Make sure that the joined path doesn't start with two slashes, because
	 * normalize() will mistake it for an UNC path then.
	 *
	 * This step is skipped when it is very clear that the user actually
	 * intended to point at an UNC path. This is assumed when the first
	 * non-empty string arguments starts with exactly two slashes followed by
	 * at least one more non-slash character.
	 *
	 * Note that for normalize() to treat a path as an UNC path it needs to
	 * have at least 2 components, so we don't filter for that here.
	 * This means that the user can use join to construct UNC paths from
	 * a server name and a share name; for example:
	 *   path.join('//server', 'share') -> '\\\\server\\share\\'
	 */
	let needsReplace = true;
	let slashCount = 0;
	const firstPart = nonEmptyPaths[0];

	if (isPathSeparator(firstPart.charCodeAt(0))) {
		++slashCount;
		const firstLen = firstPart.length;

		if (firstLen > 1 && isPathSeparator(firstPart.charCodeAt(1))) {
			++slashCount;

			if (firstLen > 2) {
				if (isPathSeparator(firstPart.charCodeAt(2))) {
					++slashCount;
				} else {
					// We matched a UNC path in the first part
					needsReplace = false;
				}
			}
		}
	}

	let joined = nonEmptyPaths.join("\\");

	if (needsReplace) {
		// Find any more consecutive slashes we need to replace
		for (; slashCount < joined.length; ++slashCount) {
			if (!isPathSeparator(joined.charCodeAt(slashCount))) {
				break;
			}
		}

		// Replace the slashes if needed
		if (slashCount >= 2) {
			joined = `\\${joined.slice(slashCount)}`;
		}
	}

	return normalize(joined);
}

/**
 * Resolves path segments into an absolute path.
 * @param {...string} pathSegments The path segments to resolve.
 * @returns {string} The resolved path.
 */
export function resolve(...pathSegments) {
	let resolvedDevice = "";
	let resolvedTail = "";
	let resolvedAbsolute = false;

	for (let i = pathSegments.length - 1; i >= -1; i--) {
		let path;

		if (i >= 0) {
			path = pathSegments[i];
		} else if (!resolvedDevice) {
			path = cwd(
				"Resolved a drive-letter-less path without a current working directory (CWD)",
			);
		} else {
			path = cwd(
				"Resolved a relative path without a current working directory (CWD)",
			);

			/*
			 * Verify that a cwd was found and that it actually points
			 * to our drive. If not, default to the drive's root.
			 */
			if (
				path === undefined ||
				path.slice(0, 3).toLowerCase() !==
					`${resolvedDevice.toLowerCase()}\\`
			) {
				path = `${resolvedDevice}\\`;
			}
		}

		assertPath(path);

		const len = path.length;

		// Skip empty entries
		if (len === 0) {
			continue;
		}

		let rootEnd = 0;
		let device = "";
		let absolute = false;
		const code = path.charCodeAt(0);

		// Try to match a root
		if (len > 1) {
			if (isPathSeparator(code)) {
				/*
				 * Possible UNC root.
				 * If we started with a separator, we know we at least have an
				 * absolute path of some kind (UNC or otherwise).
				 */
				absolute = true;

				if (isPathSeparator(path.charCodeAt(1))) {
					// Matched double path separator at beginning
					let j = 2;
					let last = j;

					// Match 1 or more non-path separators
					for (; j < len; ++j) {
						if (isPathSeparator(path.charCodeAt(j))) {
							break;
						}
					}

					if (j < len && j !== last) {
						const firstPart = path.slice(last, j);

						// Matched!
						last = j;

						// Match 1 or more path separators
						for (; j < len; ++j) {
							if (!isPathSeparator(path.charCodeAt(j))) {
								break;
							}
						}

						if (j < len && j !== last) {
							// Matched!
							last = j;

							// Match 1 or more non-path separators
							for (; j < len; ++j) {
								if (isPathSeparator(path.charCodeAt(j))) {
									break;
								}
							}

							if (j === len) {
								// We matched a UNC root only
								device = `\\\\${firstPart}\\${path.slice(last)}`;
								rootEnd = j;
							} else if (j !== last) {
								// We matched a UNC root with leftovers
								device = `\\\\${firstPart}\\${path.slice(last, j)}`;
								rootEnd = j;
							}
						}
					}
				} else {
					rootEnd = 1;
				}
			} else if (isWindowsDeviceRoot(code)) {
				// Possible device root
				if (path.charCodeAt(1) === CHAR_COLON) {
					device = path.slice(0, 2);
					rootEnd = 2;

					if (len > 2 && isPathSeparator(path.charCodeAt(2))) {
						// Treat separator following drive name as an absolute path indicator
						absolute = true;
						rootEnd = 3;
					}
				}
			}
		} else if (isPathSeparator(code)) {
			// `path` contains just a path separator
			rootEnd = 1;
			absolute = true;
		}

		if (
			device.length > 0 &&
			resolvedDevice.length > 0 &&
			device.toLowerCase() !== resolvedDevice.toLowerCase()
		) {
			continue;
		}

		if (resolvedDevice.length === 0 && device.length > 0) {
			resolvedDevice = device;
		}

		if (!resolvedAbsolute) {
			resolvedTail = `${path.slice(rootEnd)}\\${resolvedTail}`;
			resolvedAbsolute = absolute;
		}

		if (resolvedAbsolute && resolvedDevice.length > 0) {
			break;
		}
	}

	/*
	 * At this point the path should be resolved to a full absolute path,
	 * but handle relative paths to be safe (might happen when cwd() fails).
	 */
	resolvedTail = normalizeString(
		resolvedTail,
		!resolvedAbsolute,
		"\\",
		isPathSeparator,
	);

	return (
		resolvedDevice + (resolvedAbsolute ? "\\" : "") + resolvedTail || "."
	);
}

/**
 * Returns the relative path between two resolved paths by comparing their
 * segments case-insensitively.
 * @param {string} from The resolved path to start from.
 * @param {string} to The resolved path to get to.
 * @returns {string} The relative path, or `to` if the paths share no root.
 */
function relativeBySegments(from, to) {
	/*
	 * Resolved paths only have empty segments at the start, as in UNC and
	 * namespaced paths (`\\server\share`, `\\?\C:`), and at the end, as in
	 * `C:\`. Like the index-based code below, ignore leading separators so
	 * that the first compared segment is the drive or server, and paths with
	 * different drives or servers share no segments.
	 */
	const fromSegments = from.split("\\").filter(Boolean);
	const toSegments = to.split("\\").filter(Boolean);

	const maxSharedSegments = Math.min(fromSegments.length, toSegments.length);
	let sharedSegments = 0;

	while (
		sharedSegments < maxSharedSegments &&
		fromSegments[sharedSegments].toLowerCase() ===
			toSegments[sharedSegments].toLowerCase()
	) {
		sharedSegments++;
	}

	// Different roots, such as different drives
	if (sharedSegments === 0) {
		return to;
	}

	return [
		...Array(fromSegments.length - sharedSegments).fill(".."),
		...toSegments.slice(sharedSegments),
	].join("\\");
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

	const fromOrig = resolve(from);
	const toOrig = resolve(to);

	if (fromOrig === toOrig) {
		return "";
	}

	const fromLower = fromOrig.toLowerCase();
	const toLower = toOrig.toLowerCase();

	if (fromLower === toLower) {
		return "";
	}

	/*
	 * Lowercasing can change the length of a path ("İ" becomes "i̇", which is
	 * two code units), so indexes found in the lowercased strings don't line
	 * up with the original paths. In that case, compare path segments instead.
	 * See https://github.com/denoland/std/issues/7336
	 */
	if (
		fromOrig.length !== fromLower.length ||
		toOrig.length !== toLower.length
	) {
		return relativeBySegments(fromOrig, toOrig);
	}

	// Trim any leading backslashes
	let fromStart = 0;
	let fromEnd = fromLower.length;

	for (; fromStart < fromEnd; ++fromStart) {
		if (fromLower.charCodeAt(fromStart) !== CHAR_BACKWARD_SLASH) {
			break;
		}
	}

	// Trim trailing backslashes (applicable to UNC paths only)
	for (; fromEnd - 1 > fromStart; --fromEnd) {
		if (fromLower.charCodeAt(fromEnd - 1) !== CHAR_BACKWARD_SLASH) {
			break;
		}
	}

	const fromLen = fromEnd - fromStart;

	// Trim any leading backslashes
	let toStart = 0;
	let toEnd = toLower.length;

	for (; toStart < toEnd; ++toStart) {
		if (toLower.charCodeAt(toStart) !== CHAR_BACKWARD_SLASH) {
			break;
		}
	}

	// Trim trailing backslashes (applicable to UNC paths only)
	for (; toEnd - 1 > toStart; --toEnd) {
		if (toLower.charCodeAt(toEnd - 1) !== CHAR_BACKWARD_SLASH) {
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
				if (toLower.charCodeAt(toStart + i) === CHAR_BACKWARD_SLASH) {
					/*
					 * We get here if `from` is the exact base path for `to`.
					 * For example: from='C:\\foo\\bar'; to='C:\\foo\\bar\\baz'
					 */
					return toOrig.slice(toStart + i + 1);
				}

				if (i === 2) {
					/*
					 * We get here if `from` is the device root.
					 * For example: from='C:\\'; to='C:\\foo'
					 */
					return toOrig.slice(toStart + i);
				}
			}

			if (fromLen > length) {
				if (
					fromLower.charCodeAt(fromStart + i) === CHAR_BACKWARD_SLASH
				) {
					/*
					 * We get here if `to` is the exact base path for `from`.
					 * For example: from='C:\\foo\\bar'; to='C:\\foo'
					 */
					lastCommonSep = i;
				} else if (i === 2) {
					/*
					 * We get here if `to` is the device root.
					 * For example: from='C:\\foo\\bar'; to='C:\\'
					 */
					lastCommonSep = 3;
				}
			}

			break;
		}

		const fromCode = fromLower.charCodeAt(fromStart + i);
		const toCode = toLower.charCodeAt(toStart + i);

		if (fromCode !== toCode) {
			break;
		}

		if (fromCode === CHAR_BACKWARD_SLASH) {
			lastCommonSep = i;
		}
	}

	// We found a mismatch before the first common path separator was seen, so return the original `to`.
	if (i !== length && lastCommonSep === -1) {
		return toOrig;
	}

	let out = "";

	if (lastCommonSep === -1) {
		lastCommonSep = 0;
	}

	// Generate the relative path based on the path difference between `to` and `from`
	for (i = fromStart + lastCommonSep + 1; i <= fromEnd; ++i) {
		if (i === fromEnd || fromLower.charCodeAt(i) === CHAR_BACKWARD_SLASH) {
			out += out.length === 0 ? ".." : "\\..";
		}
	}

	// Lastly, append the rest of the destination (`to`) path that comes after the common path parts
	if (out.length > 0) {
		return out + toOrig.slice(toStart + lastCommonSep, toEnd);
	}

	toStart += lastCommonSep;

	if (toOrig.charCodeAt(toStart) === CHAR_BACKWARD_SLASH) {
		++toStart;
	}

	return toOrig.slice(toStart, toEnd);
}

/**
 * Converts a path to a namespaced path (`\\?\C:\foo` or `\\?\UNC\server\share`).
 * @param {string} path The path to convert.
 * @returns {string} The namespaced path.
 */
export function toNamespacedPath(path) {
	if (typeof path !== "string") {
		return path;
	}

	if (path.length === 0) {
		return "";
	}

	const resolvedPath = resolve(path);

	if (resolvedPath.length >= 3) {
		if (resolvedPath.charCodeAt(0) === CHAR_BACKWARD_SLASH) {
			// Possible UNC root
			if (resolvedPath.charCodeAt(1) === CHAR_BACKWARD_SLASH) {
				const code = resolvedPath.charCodeAt(2);

				if (code !== CHAR_QUESTION_MARK && code !== CHAR_DOT) {
					// Matched non-long UNC root, convert the path to a long UNC path
					return `\\\\?\\UNC\\${resolvedPath.slice(2)}`;
				}
			}
		} else if (
			isWindowsDeviceRoot(resolvedPath.charCodeAt(0)) &&
			resolvedPath.charCodeAt(1) === CHAR_COLON &&
			resolvedPath.charCodeAt(2) === CHAR_BACKWARD_SLASH
		) {
			// Matched device root, convert the path to a long UNC path
			return `\\\\?\\${resolvedPath}`;
		}
	}

	return path;
}
