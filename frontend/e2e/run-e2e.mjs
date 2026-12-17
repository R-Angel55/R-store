import { randomBytes } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { createServer } from 'node:net'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const frontendDirectory = resolve(scriptDirectory, '..')
const repositoryRoot = resolve(frontendDirectory, '..')
const composeFile = resolve(repositoryRoot, 'docker-compose.e2e.yml')
const projectName = `rstore-e2e-${process.pid}-${Date.now()}`
const npmCli = process.env.npm_execpath

if (!npmCli) {
  console.error('Ejecuta esta suite con "npm run test:e2e" desde frontend.')
  process.exitCode = 1
} else {
  let exitCode = 1
  let composeEnvironment = process.env

  try {
    const appPort = await getAvailablePort()
    const environment = {
      ...process.env,
      E2E_APP_PORT: String(appPort),
      E2E_DB_NAME: 'rstore_e2e',
      E2E_DB_USER: 'rstore_e2e',
      E2E_DB_PASSWORD: randomBytes(24).toString('hex'),
      PLAYWRIGHT_BASE_URL: `http://127.0.0.1:${appPort}`,
    }
    composeEnvironment = environment
    const composeArgs = [
      'compose',
      '--project-name',
      projectName,
      '--file',
      composeFile,
    ]

    const startupStatus = run('docker', [
      ...composeArgs,
      'up',
      '--build',
      '--detach',
      '--wait',
      '--wait-timeout',
      '180',
    ], { cwd: repositoryRoot, env: environment })

    if (startupStatus !== 0) {
      throw new Error(`Docker Compose terminó con código ${startupStatus}.`)
    }

    const playwrightStatus = run(process.execPath, [
      npmCli,
      'exec',
      '--',
      'playwright',
      'test',
      '--config',
      'playwright.config.ts',
    ], { cwd: frontendDirectory, env: environment })
    exitCode = playwrightStatus
  } catch (error) {
    console.error('No se pudo completar la suite E2E:', error)
  } finally {
    const cleanupStatus = run('docker', [
      'compose',
      '--project-name',
      projectName,
      '--file',
      composeFile,
      'down',
      '--volumes',
      '--remove-orphans',
    ], { cwd: repositoryRoot, env: composeEnvironment })

    if (cleanupStatus !== 0) {
      console.error(`No se pudo limpiar el proyecto Docker ${projectName}.`)
      exitCode = 1
    }
  }

  process.exitCode = exitCode
}

function run(command, args, options) {
  const result = spawnSync(command, args, {
    ...options,
    stdio: 'inherit',
    windowsHide: true,
  })

  if (result.error) {
    throw result.error
  }
  return result.status ?? 1
}

function getAvailablePort() {
  return new Promise((resolvePort, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (!address || typeof address === 'string') {
        server.close()
        reject(new Error('No se pudo reservar un puerto local para Playwright.'))
        return
      }

      const port = address.port
      server.close((error) => {
        if (error) {
          reject(error)
          return
        }
        resolvePort(port)
      })
    })
  })
}
