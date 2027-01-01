/**
 * @fileoverview A utility for building traversal steps for ESLint plugins.
 * @author Nicholas C. Zakas
 */

//-----------------------------------------------------------------------------
// Imports
//-----------------------------------------------------------------------------

import { CallMethodStep, VisitNodeStep } from "./source-code.js";

//-----------------------------------------------------------------------------
// Type Definitions
//-----------------------------------------------------------------------------

/** @import { WalkSteps } from "@eslint/core" */
/** @import { VisitPhase } from "@eslint/core" */
/** @import { TraversalStep } from "@eslint/core" */

//-----------------------------------------------------------------------------
// Helpers
//-----------------------------------------------------------------------------

/**
 * Asserts that a non-null object argument was provided.
 * @param {any} value The value to check.
 * @returns {void}
 * @throws {TypeError} When the argument is nullish or not an object.
 */
function assertNode(value) {
	if (!value || typeof value !== "object") {
		throw new TypeError("Missing argument 'node'.");
	}
}

/**
 * Asserts that a given value is a non-empty string.
 * @param {any} value The value to check
 * @returns {void}
 * @throws {TypeError} When the argument isn't a non-empty string.
 */
function assertMethodName(value) {
	if (!value || typeof value !== "string") {
		throw new TypeError("Method name must be a non-empty string.");
	}
}

/**
 * Asserts that a given value is either an array or undefined.
 * @param {any} value The value to check
 * @returns {void}
 * @throws {TypeError} When the argument isn't an array or undefined.
 */
function assertCallArgs(value) {
	if (value !== undefined && !Array.isArray(value)) {
		throw new TypeError(
			"The call arguments must be an array or undefined.",
		);
	}
}

//-----------------------------------------------------------------------------
// Exports
//-----------------------------------------------------------------------------

/**
 * A builder class for creating traversal steps for ESLint plugins.
 * @template T
 */
export class StepsBuilder {
	/**
	 * Stores the details of the traversal steps.
	 * @type {WalkSteps<T>["details"]}
	 */
	#details = [];

	/**
	 * Stores the targets of the traversal steps.
	 * @type {WalkSteps<T>["targets"]}
	 */
	#targets = [];

	/**
	 * Registers an enter step for the given node.
	 * @param {T} node The node to register an enter step for.
	 * @returns {void}
	 */
	enter(node) {
		assertNode(node);
		this.#targets.push(node);
		this.#details.push(1);
	}

	/**
	 * Registers an exit step for the given node.
	 * @param {T} node The node to register an exit step for.
	 * @returns {void}
	 */
	exit(node) {
		assertNode(node);
		this.#targets.push(node);
		this.#details.push(2);
	}

	/**
	 * Registers a call step for the given method name.
	 * @param {string} name The name of the method to call.
	 * @param {Array<unknown>} [args] The arguments to pass to the method.
	 * @returns {void}
	 */
	call(name, args) {
		assertMethodName(name);
		assertCallArgs(args);
		this.#targets.push(name);
		this.#details.push(args);
	}

	/**
	 * Returns the stored steps as an object for traversal.
	 * @returns {WalkSteps<T>} The steps for a traversal.
	 */
	toWalkSteps() {
		return {
			details: this.#details.concat(),
			targets: this.#targets.concat(),
		};
	}

	/**
	 * Returns the stored steps as a traverse-style array.
	 * @returns {Array<TraversalStep>} The array of steps.
	 */
	toTraversalSteps() {
		const steps = [];

		for (let i = 0; i < this.#targets.length; i++) {
			if (typeof this.#targets[i] === "string") {
				steps.push(
					new CallMethodStep({
						target: /**@type {string}*/ (this.#targets[i]),
						args:
							/**@type {Array<unknown>}*/ (this.#details[i]) ??
							[],
					}),
				);
			} else {
				steps.push(
					new VisitNodeStep({
						target: /**@type {Object}*/ (this.#targets[i]),
						phase: /**@type {VisitPhase}*/ (this.#details[i]),
					}),
				);
			}
		}

		return steps;
	}
}
