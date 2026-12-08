import { RuntimeFunctionCreateWith } from '../factories/runtime-function-create-with'

/**
 * Asynchronous result flow returned by a wrapped async generator function.
 *
 * @template Args
 * Arguments accepted by the async generator function.
 *
 * @template Value
 * Values yielded and returned by the async generator.
 */
export type RuntimeFunctionAsync<Args extends unknown[], Value> =
	[Args, Value] extends [unknown, unknown]
		? (
			gen: RuntimeFunctionCreateWith.Gen<'async', Args, Value, Value>,
		) => (
			RuntimeFunctionCreateWith.Return<'async', Args, Value, Value>
		)
		: never

/**
 * Wraps an async generator function as an asynchronous result flow.
 *
 * Yielded errors end the flow; otherwise the generator's return value becomes the flow result.
 *
 * @param gen
 * Async generator function to run.
 *
 * @returns
 * Function that runs the generator and returns its asynchronous flow result.
 */
export const RuntimeFunctionAsync: RuntimeFunctionCreateWith<'async'> = RuntimeFunctionCreateWith('async')
