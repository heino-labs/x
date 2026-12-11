import { afterAll, describe, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { detectInstallMode } from '../../../src/platform/package-manager'
import { CLI_PACKAGE_NAME } from '../../../src/shared/constants'

const node = '/usr/local/bin/node'
const identity = (path: string) => path

describe('detectInstallMode', () => {
    test('detects npx from the npx cache path or npm_execpath', () => {
        expect(detectInstallMode([node, `/home/u/.npm/_npx/abc/node_modules/${CLI_PACKAGE_NAME}/dist/index.js`], {})).toBe('npx')
        expect(detectInstallMode([node, '/somewhere/htplus'], { npm_execpath: '/usr/lib/node_modules/npm/bin/npx-cli.js' })).toBe('npx')
    })

    test('detects npm-global from the resolved global root', () => {
        const real = `/usr/local/lib/node_modules/${CLI_PACKAGE_NAME}/dist/index.js`
        expect(detectInstallMode([node, '/usr/local/bin/htplus'], {}, { realpath: () => real })).toBe('npm-global')
    })

    test('detects npm-global under a custom npm_config_prefix', () => {
        const real = `/home/u/.npm-global/lib/node_modules/${CLI_PACKAGE_NAME}/dist/index.js`
        expect(
            detectInstallMode(
                [node, '/home/u/.npm-global/bin/htplus'],
                { npm_config_prefix: '/home/u/.npm-global' },
                { realpath: () => real }
            )
        ).toBe('npm-global')
    })

    test('detects npm-global on Windows from the default %APPDATA%\\npm root', () => {
        const script = `C:\\Users\\u\\AppData\\Roaming\\npm\\node_modules\\${CLI_PACKAGE_NAME.replace('/', '\\')}\\dist\\index.js`
        expect(detectInstallMode(['C:\\node.exe', script], {}, { platform: 'win32', realpath: identity })).toBe('npm-global')
    })

    test('never treats a project-local install as global', () => {
        const real = `/work/app/node_modules/${CLI_PACKAGE_NAME}/dist/index.js`
        expect(detectInstallMode([node, '/work/app/node_modules/.bin/htplus'], {}, { realpath: () => real })).toBe('unknown')
    })

    test('detects bun-global from the bun bin link or global store', () => {
        expect(detectInstallMode([node, '/home/u/.bun/bin/htplus'], {}, { realpath: identity })).toBe('bun-global')
        const real = `/opt/bun/install/global/node_modules/${CLI_PACKAGE_NAME}/dist/index.js`
        expect(detectInstallMode([node, '/opt/bun/bin/htplus'], { BUN_INSTALL: '/opt/bun' }, { realpath: () => real })).toBe('bun-global')
    })

    test('returns unknown as fallback', () => {
        expect(detectInstallMode([node, '/random/path/htplus'], {}, { realpath: identity })).toBe('unknown')
        expect(detectInstallMode([node], {})).toBe('unknown')
    })

    describe('with real bin symlinks', () => {
        const dirs: string[] = []
        afterAll(async () => {
            await Promise.all(dirs.map(dir => rm(dir, { recursive: true, force: true })))
        })

        async function linkedScript(packageRoot: string, binDir: string): Promise<string> {
            const root = await mkdtemp(join(tmpdir(), 'htplus-install-mode-'))
            dirs.push(root)
            const target = join(root, packageRoot, 'node_modules', CLI_PACKAGE_NAME, 'dist', 'index.js')
            await mkdir(join(target, '..'), { recursive: true })
            await writeFile(target, '')
            const bin = join(root, binDir, 'htplus')
            await mkdir(join(bin, '..'), { recursive: true })
            await symlink(target, bin)
            return bin
        }

        test.skipIf(process.platform === 'win32')('npm global bin link resolves to npm-global', async () => {
            const bin = await linkedScript('prefix/lib', 'prefix/bin')
            expect(detectInstallMode([node, bin], {})).toBe('npm-global')
        })

        test.skipIf(process.platform === 'win32')('project node_modules/.bin link stays unknown', async () => {
            const bin = await linkedScript('app', 'app/node_modules/.bin')
            expect(detectInstallMode([node, bin], {})).toBe('unknown')
        })
    })
})
