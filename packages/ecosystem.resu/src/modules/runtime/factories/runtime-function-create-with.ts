import type { FlowTryAsync } from '@/modules/flow/operations/flow-try-async'
import type { FlowTrySync } from '@/modules/flow/operations/flow-try-sync'
import type { ResultExtractError } from '@/modules/result/operations/result-extract-error'
import type { ResultOkFromUnlessError } from '@/modules/result/operations/result-ok-from-unless-error'
import type { UtilsNonUndefinedSource } from '@/utils/utils-non-undefined-source'
import { RuntimeGenAsync } from '../operations/runtime-gen-async'
import { RuntimeGenSync } from '../operations/runtime-gen-sync'

export declare namespace RuntimeFunctionCreateWith {
	/** Selects synchronous or asynchronous generator execution. */
	export type Type = 'sync' | 'async'

	/**
	 * Result returned by a wrapped generator function.
	 *
	 * @template Type
	 * Runtime execution mode.
	 *
	 * @template Args
	 * Arguments accepted by the generator function.
	 *
	 * @template Yield
	 * Values yielded by the generator.
	 *
	 * @template Return
	 * Final value returned by the generator.
	 */
	export type Return<
		Type extends RuntimeFunctionCreateWith.Type,
		Args extends unknown[],
		Yield,
		Return,
	> =
		[Type, Args, Yield, Return] extends [unknown, unknown, unknown, unknown]
			? Type extends 'async'
				? (...args: Args) => FlowTryAsync<ResultExtractError<Yield> | ResultOkFromUnlessError<Return>>
				: (...args: Args) => FlowTrySync<ResultExtractError<Yield> | ResultOkFromUnlessError<Return>>
			: never

	/**
	 * Generator function accepted by a runtime function wrapper.
	 *
	 * @template Type
	 * Runtime execution mode.
	 *
	 * @template Args
	 * Arguments accepted by the generator function.
	 *
	 * @template Yield
	 * Values yielded by the generator.
	 *
	 * @template Return
	 * Final value returned by the generator.
	 */
	export type Gen<
		Type extends RuntimeFunctionCreateWith.Type,
		Args extends unknown[],
		Yield,
		Return,
	> =
		[Type, Args, Yield, Return] extends [unknown, unknown, unknown, unknown]
			? Type extends 'async'
				? (...args: Args) => AsyncGenerator<Yield, UtilsNonUndefinedSource<Return>>
				: (...args: Args) => Generator<Yield, UtilsNonUndefinedSource<Return>>
			: never
}

/**
 * Factory type for wrapping sync or async generator functions as result flows.
 *
 * @template Type
 * Runtime execution mode.
 */
export type RuntimeFunctionCreateWith<Type extends RuntimeFunctionCreateWith.Type> =
	[Type] extends [unknown]
		? <
			Args extends unknown[] = unknown[],
			Yield = never,
			Return = never,
		>(
			gen: RuntimeFunctionCreateWith.Gen<Type, Args, Yield, Return>,
		) => (
			RuntimeFunctionCreateWith.Return<Type, Args, Yield, Return>
		)
		: never

/**
 * Creates a wrapper that runs a generator function as a result flow.
 *
 * The wrapper accepts the generator's arguments, processes yielded results,
 * and resolves to the flow result for the generator's completion value or first yielded error.
 *
 * @template Type
 * Runtime execution mode.
 *
 * @param type
 * Selects synchronous or asynchronous generator execution.
 *
 * @returns
 * Factory for wrapping generator functions with the selected execution mode.
 */
export function RuntimeFunctionCreateWith<Type extends RuntimeFunctionCreateWith.Type>(type: Type): RuntimeFunctionCreateWith<Type> {
	return function (gen) {
		return (...args) => type === 'async'
			? RuntimeGenAsync(async function* () {
				// eslint-disable-next-line @typescript-eslint/no-unsafe-return
				return yield* gen(...args) as AsyncGenerator
			})
			: RuntimeGenSync(function* () {
				// eslint-disable-next-line @typescript-eslint/no-unsafe-return
				return yield* gen(...args) as Generator
			})
	} as RuntimeFunctionCreateWith<Type>
}
