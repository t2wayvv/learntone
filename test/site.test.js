import test from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { serve } from '../scripts/serve.js'

async function request(url) {
  const response = {
    writeHead(status, headers) { this.status=status; this.headers=headers; return this },
    end(body) { this.body=body }
  }
  await serve({url},response)
  return response
}

test('service worker can precache all local resources through the static handler', async () => {
  const worker = await request('/sw.js')
  const listeners = {}
  let files
  runInNewContext(worker.body.toString(),{
    self:{addEventListener:(name,fn)=>{listeners[name]=fn}},
    caches:{open:async()=>({addAll:list=>{files=list}})}
  })
  await listeners.install({waitUntil:promise=>promise})
  for (const file of files) {
    const response = await request(file.slice(1))
    assert.equal(response.status,200,file)
    assert.ok(response.body.length)
  }
  const manifest = JSON.parse((await request('/manifest.webmanifest')).body)
  assert.equal(manifest.display,'standalone')
  assert.ok(files.includes(manifest.start_url))
  for (const icon of manifest.icons) assert.ok(files.includes('./'+icon.src))
  assert.equal((await request('/../.local/server.key')).status,404)
})
