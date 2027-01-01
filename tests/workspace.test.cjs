const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const { test } = require('node:test')
const vm = require('node:vm')
const ts = require('typescript')

const helperPath = path.join(__dirname, '../src/helpers/workspace.ts')
const compiled = ts.transpileModule(readFileSync(helperPath, 'utf8'), {
	fileName: helperPath,
	compilerOptions: {
		module: ts.ModuleKind.CommonJS,
		target: ts.ScriptTarget.ES2022,
		esModuleInterop: true
	},
	reportDiagnostics: true
})
assert.equal(
	compiled.diagnostics?.filter(item => item.category === ts.DiagnosticCategory.Error).length,
	0,
	'The helper must transpile before testing its behavior'
)

function load(window) {
	const module = { exports: {} }
	const context = vm.createContext({ module, exports: module.exports, window, console })
	vm.runInContext(compiled.outputText, context)
	return module.exports
}

const folder = '/storage/emulated/0/notes'
const file = (id, name, location) => ({ id, filename: name, location, uri: `file://${location}` })

test('lists files when no folder is open', () => {
	const { getActiveFiles } = load({
		editorManager: { files: [file('1', 'a.txt', folder + '/a.txt')] }
	})
	const files = getActiveFiles()
	assert.equal(files.length, 1)
	assert.equal(files[0].previewName, 'a.txt')
	assert.equal(files[0].previewUri, 'a.txt')
})

test('lists nothing when the editor has no file list', () => {
	const { getActiveFiles } = load({ addedFolder: [{ url: folder }], editorManager: {} })
	assert.equal(getActiveFiles().length, 0)
})

test('names the containing folder once, not the file itself', () => {
	const { getActiveFiles } = load({
		addedFolder: [{ url: folder }],
		editorManager: {
			files: [file('1', 'a.txt', folder + '/a.txt'), file('2', 'b.txt', folder + '/sub/b.txt')]
		}
	})
	const files = getActiveFiles()
	assert.deepEqual(
		files.map(item => [item.previewName, item.previewUri]),
		[
			['a.txt', 'a.txt'],
			['b.txt /sub', 'sub/b.txt']
		]
	)
})
