/**
 * @fileoverview Tests for StepsBuilder object.
 * @author Nicholas C. Zakas
 */

//------------------------------------------------------------------------------
// Imports
//------------------------------------------------------------------------------

import assert from "node:assert";
import { StepsBuilder } from "../src/steps-builder.js";
import { VisitNodeStep, CallMethodStep } from "../src/source-code.js";

//------------------------------------------------------------------------------
// Tests
//------------------------------------------------------------------------------

describe("StepsBuilder", () => {
	let stepsBuilder;
	const node1 = {};
	const node2 = {};

	beforeEach(() => {
		stepsBuilder = new StepsBuilder();
	});

	describe("toWalkSteps()", () => {
		it("should return enter and exit steps", () => {
			stepsBuilder.enter(node1);
			stepsBuilder.exit(node1);

			const steps = stepsBuilder.toWalkSteps();

			assert.deepStrictEqual(steps, {
				targets: [node1, node1],
				details: [1, 2],
			});
		});

		it("should return multiple enter and exit steps", () => {
			stepsBuilder.enter(node1);
			stepsBuilder.enter(node2);
			stepsBuilder.exit(node2);
			stepsBuilder.exit(node1);

			const steps = stepsBuilder.toWalkSteps();

			assert.deepStrictEqual(steps, {
				targets: [node1, node2, node2, node1],
				details: [1, 1, 2, 2],
			});
		});

		it("should return call steps", () => {
			const args = [];

			stepsBuilder.call("foo", args);
			stepsBuilder.call("bar");

			const steps = stepsBuilder.toWalkSteps();

			assert.deepStrictEqual(steps, {
				targets: ["foo", "bar"],
				details: [args, undefined],
			});
		});

		it("should return a mix of call, enter, and exit steps", () => {
			const args = [];

			stepsBuilder.enter(node1);
			stepsBuilder.enter(node2);
			stepsBuilder.call("foo", args);
			stepsBuilder.exit(node2);
			stepsBuilder.exit(node1);
			stepsBuilder.call("bar");

			const steps = stepsBuilder.toWalkSteps();

			assert.deepStrictEqual(steps, {
				targets: [node1, node2, "foo", node2, node1, "bar"],
				details: [1, 1, args, 2, 2, undefined],
			});
		});
	});

	describe("toTraversalSteps", () => {
		it("should return enter and exit steps", () => {
			stepsBuilder.enter(node1);
			stepsBuilder.exit(node1);

			const steps = stepsBuilder.toTraversalSteps();

			assert.deepStrictEqual(steps, [
				new VisitNodeStep({
					target: node1,
					phase: 1,
					kind: 1,
					type: "visit",
				}),
				new VisitNodeStep({
					target: node1,
					phase: 2,
					kind: 1,
					type: "visit",
				}),
			]);
		});

		it("should return multiple enter and exit steps", () => {
			stepsBuilder.enter(node1);
			stepsBuilder.enter(node2);
			stepsBuilder.exit(node2);
			stepsBuilder.exit(node1);

			const steps = stepsBuilder.toTraversalSteps();

			assert.deepStrictEqual(steps, [
				new VisitNodeStep({
					target: node1,
					phase: 1,
					kind: 1,
					type: "visit",
				}),
				new VisitNodeStep({
					target: node2,
					phase: 1,
					kind: 1,
					type: "visit",
				}),
				new VisitNodeStep({
					target: node2,
					phase: 2,
					kind: 1,
					type: "visit",
				}),
				new VisitNodeStep({
					target: node1,
					phase: 2,
					kind: 1,
					type: "visit",
				}),
			]);
		});

		it("should return call steps", () => {
			const args = [];

			stepsBuilder.call("foo", args);
			stepsBuilder.call("bar");

			const steps = stepsBuilder.toTraversalSteps();

			assert.deepStrictEqual(steps, [
				new CallMethodStep({
					target: "foo",
					kind: 2,
					type: "call",
					args,
				}),
				new CallMethodStep({
					target: "bar",
					kind: 2,
					type: "call",
					args: [],
				}),
			]);
		});

		it("should return a mix of call, enter, and exit steps", () => {
			const args = [];

			stepsBuilder.enter(node1);
			stepsBuilder.enter(node2);
			stepsBuilder.call("foo", args);
			stepsBuilder.exit(node2);
			stepsBuilder.exit(node1);
			stepsBuilder.call("bar");

			const steps = stepsBuilder.toTraversalSteps();

			assert.deepStrictEqual(steps, [
				new VisitNodeStep({
					target: node1,
					phase: 1,
					kind: 1,
					type: "visit",
				}),
				new VisitNodeStep({
					target: node2,
					phase: 1,
					kind: 1,
					type: "visit",
				}),
				new CallMethodStep({
					target: "foo",
					kind: 2,
					type: "call",
					args,
				}),
				new VisitNodeStep({
					target: node2,
					phase: 2,
					kind: 1,
					type: "visit",
				}),
				new VisitNodeStep({
					target: node1,
					phase: 2,
					kind: 1,
					type: "visit",
				}),
				new CallMethodStep({
					target: "bar",
					kind: 2,
					type: "call",
					args: [],
				}),
			]);
		});
	});
});
