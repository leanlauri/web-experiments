import { spawn } from 'node:child_process'
import { createServer } from 'vite'

const worker = spawn('wrangler', ['dev', '--port', '8806', '--assets', 'public'], { stdio: 'inherit' })
const client = await createServer({ server: { host: '127.0.0.1' } })
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    worker.kill(signal)
    client.close()
  })
}
worker.once('exit', (code) => {
  if (code) console.warn('Cloudflare stopped. Local Practise is still available.')
})
await client.listen()
client.printUrls()
