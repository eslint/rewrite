/**
 * @fileoverview CommonJS module augmentation tests for ESLint Core.
 */

import type { ConfigObject, RuleConfig } from "@eslint/core";
import type { Linter } from "eslint";

declare module "@eslint/core" {
	interface RulesConfig {
		"example/cjs"?: RuleConfig<["always" | "never"]>;
	}

	interface SettingsConfig {
		"example/cjs"?: "always" | "never";
	}
}

({
	rules: { "example/cjs": ["error", "always"] },
	settings: { "example/cjs": "never" },
}) satisfies ConfigObject;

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

({
	rules: {
		// @ts-expect-error -- CommonJS augmentation must apply to core types.
		"example/cjs": ["error", "invalid"],
	},
	settings: {
		// @ts-expect-error -- CommonJS augmentation must apply to core types.
		"example/cjs": "invalid",
	},
}) satisfies ConfigObject;

({
	rules: {
		// @ts-expect-error -- CommonJS augmentation must apply to ESLint types.
		"example/cjs": ["error", "invalid"],
	},
	settings: {
		// @ts-expect-error -- CommonJS augmentation must apply to ESLint types.
		"example/cjs": "invalid",
	},
}) satisfies Linter.Config;
