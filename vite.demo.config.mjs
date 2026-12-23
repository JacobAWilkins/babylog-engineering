import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('./', import.meta.url))
const allowed =
  /^(demo\/(index\.html|main\.jsx|theme\.css|model\.js)|src\/sync\/retry\.js|node_modules\/(react|react-dom|scheduler|react-icons)\/.*)$/
export default defineConfig({
  root: 'demo',
  publicDir: false,
  envDir: false,
  envPrefix: '__NO_DEMO_ENV__',
  base: './',
  server: { host: '127.0.0.1', open: false },
  build: { outDir: '../dist-demo', emptyOutDir: true, sourcemap: false, modulePreload: false },
  plugins: [
    react(),
    {
      name: 'isolated-demo',
      apply: 'build',
      transformIndexHtml(html) {
        return html.replace(
          '<head>',
          `<head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">`,
        )
      },
      generateBundle() {
        let adapter = false
        for (const id of this.getModuleIds()) {
          const name = id.replace(/^\0/, '').split('?')[0]
          if (
            /^(commonjsHelpers.js|vite\/modulepreload-polyfill.js|vite\/preload-helper.js)$/.test(
              name,
            )
          )
            continue
          if (!name.startsWith(root) || !allowed.test(name.slice(root.length)))
            this.error('Forbidden demo import: ' + name)
          if (name === root + 'demo/model.js') adapter = true
        }
        if (!adapter) this.error('Missing memory adapter')
      },
    },
  ],
})
