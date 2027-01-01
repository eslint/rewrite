/**
 * @fileoverview ES module augmentation tests for ESLint Core.
 */

import type { ConfigObject, RuleConfig } from "@eslint/core";
import type { Linter } from "eslint";
import { defineConfig } from "eslint/config";

declare module "@eslint/core" {
	interface RulesConfig {
		"example/esm"?: RuleConfig<["always" | "never"]>;
	}

	interface SettingsConfig {
		"example/esm"?: "always" | "never";
	}
}

({
	rules: { "example/esm": ["error", "always"] },
	settings: { "example/esm": "never" },
}) satisfies ConfigObject;

({
	rules: {
		// @ts-expect-error -- Invalid rule option.
		"example/esm": ["error", "invalid"],
	},
	settings: {
		// @ts-expect-error -- Invalid setting.
		"example/esm": "invalid",
	},
}) satisfies ConfigObject;

({
	rules: { "example/esm": ["error", "always"] },
	settings: { "example/esm": "never" },
}) satisfies Linter.Config;

defineConfig({
	rules: {
		// @ts-expect-error -- ES module augmentation must apply to ESLint types.
		"example/esm": ["error", "invalid"],
	},
	settings: {
		// @ts-expect-error -- ES module augmentation must apply to ESLint types.
		"example/esm": "invalid",
	},
});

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
