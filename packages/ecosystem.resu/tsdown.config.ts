/// <reference types="@types/node" />

import fs from 'fs'
import path from 'path'
import { createConfig } from '@internal/configs/base/tsdown'

function operationEntries(): { [key: string]: string } {
	const entries: [string, string][] = []

	const src = path.resolve(import.meta.dirname, './src')
	const glob = path.resolve(src, './modules/**/operations/*.ts')
	const exclude = '!' + path.resolve(src, '!index.ts')

	for (const opPath of fs.globSync([glob, exclude])) {
		const moduleName = path.basename(opPath).replace(/\.\w+$/, '')
		entries.push([ moduleName, opPath ] as const)
	}

	return Object.fromEntries(entries)
}

export default createConfig({
	alias: {
		'@': path.resolve(import.meta.dirname, './src'),
	},
	entry: {
		'index': './src/barrels/index.ts',
		'emitter': './src/modules/result/classes/emitter.ts',
		'utils/*': ['./src/utils/*.ts', '!./src/utils/utils-create-error-with.ts'],

		...operationEntries(),
	},
})
