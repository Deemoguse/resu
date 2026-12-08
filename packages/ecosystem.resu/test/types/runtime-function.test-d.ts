import { expectError, expectType } from 'tsd'
import { Flow, Result, Runtime } from '../../src/barrels'

type Ready = Result.Ok<'Ready', number>
type Failure = Result.Error<'Failure', string>
declare const input: Ready | Failure

// Generator arguments are preserved, including optional and rest parameters.
{
	const sync = Runtime.Function.Sync(function* (text: string, count: number) { return text.length + count })
	const async = Runtime.Function.Async(async function* (text: string) { return text.length })
	const asyncFromSync = Runtime.Function.Async(async function* (text: string) { return text.length })
	const optional = Runtime.Function.Sync(function* (value: number, suffix?: string) { return value + (suffix ?? '') })
	const rest = Runtime.Function.Async(async function* (...values: number[]) { return values.length })

	expectType<(text: string, count: number) => Flow.Try.Sync<number>>(sync)
	expectType<(text: string) => Flow.Try.Async<number>>(async)
	expectType<(text: string) => Flow.Try.Async<number>>(asyncFromSync)
	expectType<(value: number, suffix?: string) => Flow.Try.Sync<string>>(optional)
	expectType<(...values: number[]) => Flow.Try.Async<number>>(rest)
	expectError(sync('text'))
	expectError(sync(1, 2))
	expectError(async())
	expectError(optional(1, false))
	expectError(rest('text'))
}

// Yielded failures are included in the result type; final Result values are unwrapped.
{
	const sync = Runtime.Function.Sync(function* () {
		const value = yield* Runtime.Unwrap.Sync(input)
		return value.toString()
	})
	const async = Runtime.Function.Async(async function* () {
		const value = yield* Runtime.Unwrap.Async(Promise.resolve(input))
		return value.toString()
	})
	expectType<() => Flow.Try.Sync<Failure | Result.OkFrom<string>>>(sync)
	expectType<() => Flow.Try.Async<Failure | Result.OkFrom<string>>>(async)
	expectType<() => Flow.Try.Sync<Failure>>(Runtime.Function.Sync(function* () {
		return Result.Error({ tag: 'Failure', data: 'broken' as string })
	}))
	expectType<() => Flow.Try.Async<number>>(Runtime.Function.Async(async function* () {
		return Result.OkFrom(32 as number)
	}))
	expectType<() => Flow.Try.Sync<number>>(Runtime.Function.Sync(function* () { return 32 as number }))
	expectType<() => Flow.Try.Async<null>>(Runtime.Function.Async(async function* () { return Result.Ok() }))
}

// The sync API only accepts sync generators; async supports either generator kind.
{
	expectError(Runtime.Function.Sync(async function* () { return 1 }))
	expectError(Runtime.Function.Sync(() => 1))
	expectError(Runtime.Function.Async(async () => 1))
	expectError(Runtime.Function.Sync(function* () { return undefined }))
	expectError(Runtime.Function.Sync(function* () { return Promise.resolve(1) }))
}
