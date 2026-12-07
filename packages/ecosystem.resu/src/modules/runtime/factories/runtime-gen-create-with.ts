import { ResultOk } from '@/modules/result/operations/result-ok'
import { ResultIsError } from '@/modules/result/operations/result-is-error'
import { ResultOkFromUnlessError } from '@/modules/result/operations/result-ok-from-unless-error'
import { FlowTrySync } from '@/modules/flow/operations/flow-try-sync'
import { FlowTryAsync } from '@/modules/flow/operations/flow-try-async'
import type { ResultAny } from '@/modules/result/operations/result-any'
import type { ResultExtractError } from '@/modules/result/operations/result-extract-error'

/**
 * Types for running generator-based result flows.
 */
export namespace RuntimeGenCreateWith {
	/**
	 * Flow result returned after a generator runtime completes.
	 *
	 * @template T
	 * Runtime execution mode.
	 *
	 * @template Y
	 * Result type yielded by the generator.
	 *
	 * @template R
	 * Final value returned by the generator.
	 */
	export type Return<
		T extends 'sync' | 'async',
		Y,
		R,
	> =
		[T, Y, R] extends [unknown, unknown, unknown]
			? T extends 'sync'
				// eslint-disable-next-line @typescript-eslint/no-invalid-void-type
				? FlowTrySync<ResultExtractError<Y> | ([R] extends [void] ? ResultOk<null, null> : ResultOkFromUnlessError<R>)>
				// eslint-disable-next-line @typescript-eslint/no-invalid-void-type
				: FlowTryAsync<ResultExtractError<Y> | ([R] extends [void] ? ResultOk<null, null> : ResultOkFromUnlessError<R>)>
			: never
}

/**
 * Function type for sync or async generator runtimes.
 *
 * @template T
 * Runtime execution mode.
 */
export type RuntimeGenCreateWith<T extends 'sync' | 'async'> =
	[T] extends [unknown]
		? <Y, R> (
			gen: () => T extends 'async'
				? AsyncGenerator<Y, R>
				: Generator<Y, R>,
		) => (
			RuntimeGenCreateWith.Return<T, Y, R>
		)
		: never

/**
 * Creates a generator runtime runner for the selected execution mode.
 *
 * @template T
 * Runtime execution mode.
 *
 * @param type
 * Sync or async runtime mode.
 *
 * @returns
 * Function that executes compatible generators and returns a flow result.
 *
 * @example
 * ```ts
 * const run = RuntimeGenCreateWith('sync')
 * const result = run(function* () {
 * 	return 1
 * })
 * ```
 *
 * @example
 * ```ts
 * const run = RuntimeGenCreateWith('async')
 * const result = await run(async function* () {
 * 	return 1
 * })
 * ```
 */
export function RuntimeGenCreateWith<T extends 'sync' | 'async'>(type: T): RuntimeGenCreateWith<T> {
	return function (gen) {
		return type === 'sync'
			? FlowTrySync(() => {
				const runtime = gen() as Generator<ResultAny, unknown>
				// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
				while (true) {
					const result = processIter(runtime.next())
					if (ResultIsError(result)) runtime.return(undefined)
					if (result) return result
				}
			})
			: FlowTryAsync(async () => {
				const runtime = gen() as AsyncGenerator<ResultAny, unknown>
				// eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
				while (true) {
					const result = processIter(await runtime.next())
					if (ResultIsError(result)) await runtime.return(undefined)
					if (result) return result
				}
			})
	} as RuntimeGenCreateWith<T>
}

/**
 * Resolves one generator iteration into a terminal result when needed.
 *
 * @param iter
 * Iterator result to inspect.
 *
 * @returns
 * Terminal result or `undefined` when iteration should continue.
 */
function processIter(iter: IteratorResult<ResultAny, unknown>): undefined | ResultAny {
	if (iter.done) return ResultOkFromUnlessError(iter.value)
	if (ResultIsError(iter.value)) return iter.value
}
