import { describe, expect, it, vi } from 'vitest'
import { Result, Runtime } from '../../src/barrels'
import { expectErrorResult, expectOkResult, expectResult } from './helpers/result-assertions'
import { ResultOk } from '@/modules/result/operations/result-ok'

describe('Runtime.Function.Sync', () => {
	describe('arguments and invocation', () => {
		it('runs the generator only when the wrapper is called', () => {
			const source = vi.fn(function* (value: number) { return value + 1 })
			const wrapped = Runtime.Function.Sync(source)
			expect(source).not.toHaveBeenCalled()
			expectOkResult(wrapped(2), { tag: null, data: 3 })
			expect(source).toHaveBeenCalledExactlyOnceWith(2)
		})

		it('preserves optional and rest arguments', () => {
			const wrapped = Runtime.Function.Sync(function* (prefix = 'sum', ...values: number[]) {
				return prefix + ':' + values.reduce((a, b) => a + b, 0)
			})
			expectOkResult(wrapped(undefined, 2, 3), { tag: null, data: 'sum:5' })
		})

		it('runs the generator again on each call', () => {
			let count = 0
			const wrapped = Runtime.Function.Sync(function* () { return ++count })
			expectOkResult(wrapped(), { tag: null, data: 1 })
			expectOkResult(wrapped(), { tag: null, data: 2 })
		})
	})

	it('composes yielded unwrap operations', () => {
		const wrapped = Runtime.Function.Sync(function* (value: number) {
			const unwrapped = yield* Runtime.Unwrap.Sync(Result.Ok({ data: value }))
			return unwrapped * 2
		})
		expectOkResult(wrapped(3), { tag: null, data: 6 })
	})

	it('stops after the first yielded error', () => {
		const laterStep = vi.fn()
		const wrapped = Runtime.Function.Sync(function* () {
			yield* Runtime.Unwrap.Sync(Result.Error({ tag: 'Failure', data: 'broken' }))
			laterStep()
			return 'unreachable'
		})
		expectResult(wrapped(), { status: 'error', tag: 'Failure', data: 'broken' })
		expect(laterStep).not.toHaveBeenCalled()
	})

	it('converts a thrown exception into RuntimeError', () => {
		const error = new Error('source failed')
		const wrapped = Runtime.Function.Sync(function* () { throw error })
		expect(expectErrorResult(wrapped(), 'RuntimeError').data).toBe(error)
	})
})

describe('Runtime.Function.Async', () => {
	describe('arguments and invocation', () => {
		it('returns a Promise and runs the generator only when called', async () => {
			const source = vi.fn(async function* (value: number) { return value + 1 })
			const wrapped = Runtime.Function.Async(source)
			expect(source).not.toHaveBeenCalled()
			const promise = wrapped(2)
			expect(promise).toBeInstanceOf(Promise)
			expectOkResult(await promise, { tag: null, data: 3 })
			expect(source).toHaveBeenCalledExactlyOnceWith(2)
		})

		it('preserves optional and rest arguments', async () => {
			const wrapped = Runtime.Function.Async(async function* (base: number = 1, ...values: number[]) {
				return base + values.reduce((a, b) => a + b, 0)
			})
			expectOkResult(await wrapped(undefined, 2, 3), { tag: null, data: 6 })
		})

		it('keeps concurrent calls independent', async () => {
			const wrapped = Runtime.Function.Async(async function* (value: number) { return value * 2 })
			const [first, second] = await Promise.all([wrapped(2), wrapped(5)])
			expectOkResult(first, { tag: null, data: 4 })
			expectOkResult(second, { tag: null, data: 10 })
			expect(first).not.toBe(second)
		})
	})

	it('composes yielded async unwrap operations', async () => {
		const wrapped = Runtime.Function.Async(async function* (value: number) {
			const unwrapped = yield* Runtime.Unwrap.Async(Promise.resolve(Result.Ok({ data: value })))
			return unwrapped * 2
		})
		expectOkResult(await wrapped(3), { tag: null, data: 6 })
	})

	it('stops after the first yielded error', async () => {
		const laterStep = vi.fn()
		const wrapped = Runtime.Function.Async(async function* () {
			yield* Runtime.Unwrap.Async(Result.Error({ tag: 'Failure', data: 'broken' }))
			laterStep()
			return 'unreachable'
		})
		expectResult(await wrapped(), { status: 'error', tag: 'Failure', data: 'broken' })
		expect(laterStep).not.toHaveBeenCalled()
	})

	it('awaits finally cleanup after a yielded error', async () => {
		const cleanup = vi.fn(async () => {})
		const wrapped = Runtime.Function.Async(async function* () {
			try {
				yield* Runtime.Unwrap.Async(Result.Error({ tag: 'Failure', data: 1 }))
				return 'unreachable'
			}
			finally { await cleanup() }
		})
		expectErrorResult(await wrapped(), 'Failure')
		expect(cleanup).toHaveBeenCalledTimes(1)
	})

	it('converts a rejected step into RuntimeError', async () => {
		const error = new Error('step rejected')
		const wrapped = Runtime.Function.Async(async function* () {
			yield* Runtime.Unwrap.Async(Promise.reject(error) as Promise<Result.AnyOk>)
			return ResultOk()
		})
		expect(expectErrorResult(await wrapped(), 'RuntimeError').data).toBe(error)
	})
})
