import test from 'node:test'
import assert from 'node:assert/strict'
import { X509Certificate, createPrivateKey } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { credentials } from '../scripts/tls.js'

test('temporary HTTPS certificate matches phone URL, key and root and survives restart', t => {
  const folder = mkdtempSync(join(tmpdir(),'learntone-'))
  t.after(()=>rmSync(folder,{recursive:true,force:true}))
  const ip = '192.168.1.25'
  const {key,cert} = credentials(ip,folder)
  const root = new X509Certificate(readFileSync(join(folder,ip,'LearnTone.cer')))
  const leaf = new X509Certificate(cert)
  assert.ok(root.ca)
  assert.ok(leaf.verify(root.publicKey))
  assert.equal(leaf.checkIP(ip),ip)
  assert.ok(leaf.checkPrivateKey(createPrivateKey(key)))
  assert.deepEqual(credentials(ip,folder).cert,cert)
})
