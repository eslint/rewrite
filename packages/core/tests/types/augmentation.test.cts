/**
 * @fileoverview CommonJS module augmentation tests for ESLint Core.
 */

import type { ConfigObject } from "@eslint/core";
import type { Linter } from "eslint";

({
	rules: { "example/esm": ["error", "always"] },
	settings: { "example/esm": "never" },
}) satisfies ConfigObject;

({
	rules: {
		// @ts-expect-error -- ES module augmentation must apply to CommonJS types.
		"example/esm": ["error", "invalid"],
	},
	settings: {
		// @ts-expect-error -- ES module augmentation must apply to CommonJS types.
		"example/esm": "invalid",
	},
}) satisfies ConfigObject;

({
	rules: {
		// @ts-expect-error -- ES module augmentation must apply to ESLint types.
		"example/esm": ["error", "invalid"],
	},
	settings: {
		// @ts-expect-error -- ES module augmentation must apply to ESLint types.
		"example/esm": "invalid",
	},
}) satisfies Linter.Config;
