import { copyFile, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
await mkdir('public/notices', { recursive: true })
for (const name of ['react', 'react-dom', 'scheduler', 'chess.js', '@capacitor/core', '@capacitor/android', '@capacitor/app', '@capacitor/preferences']) {
  const packageDir = dirname(require.resolve(name + '/package.json'))
  await copyFile(join(packageDir, 'LICENSE'), 'public/notices/' + name.replace('@capacitor/', 'capacitor-') + '.txt')
}
