import { RuntimeFunctionCreateWith } from '../factories/runtime-function-create-with'
import type { ResultOkFromUnlessError } from '@/modules/result/operations/result-ok-from-unless-error'

/**
 * Synchronous result flow returned by a wrapped generator function.
 *
 * @template Args
 * Arguments accepted by the generator function.
 *
 * @template Value
 * Final value returned by the generator.
 */
export type RuntimeFunctionSync<Args extends unknown[], Value> =
	[Args, Value] extends [unknown, unknown]
		? RuntimeFunctionCreateWith.Return<'sync', Args, ResultOkFromUnlessError<Value>, Value>
		: never

/**
 * Wraps a synchronous generator function as a result flow.
 *
 * Yielded errors end the flow; otherwise the generator's return value becomes the flow result.
 *
 * @param gen
 * Synchronous generator function to run.
 *
 * @returns
 * Function that runs the generator and returns its synchronous flow result.
 */
export const RuntimeFunctionSync: RuntimeFunctionCreateWith<'sync'> = RuntimeFunctionCreateWith('sync')
