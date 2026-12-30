import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { X509Certificate, randomBytes } from 'node:crypto'
import { isIPv4 } from 'node:net'
import path from 'node:path'

// A disposable CA signs exactly one local server certificate. The signing
// key passes through stdin and is never written to disk.
export function credentials(ip, folder = '.local') {
  if (!isIPv4(ip)) throw Error('Expected a local IPv4 address')
  const dir = path.join(folder,ip)
  mkdirSync(dir,{recursive:true, mode:0o700})
  const read = name => readFileSync(path.join(dir,name))
  const run = (args,input) => execFileSync('openssl',args.split(' '),{cwd:dir,input,stdio:['pipe','pipe','pipe']})
  const valid = existsSync(path.join(dir,'server.pem')) &&
    Date.parse(new X509Certificate(read('server.pem')).validTo) > Date.now()+3600000
  if (!valid) {
    const id = randomBytes(6).toString('hex')
    writeFileSync(path.join(dir,'openssl.cnf'),`[req]
distinguished_name=dn
prompt=no
[dn]
CN=LearnTone-${id}
[root]
basicConstraints=critical,CA:TRUE,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
[server]
basicConstraints=critical,CA:FALSE
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
subjectAltName=IP:${ip}
`)
    const ca = run('genrsa 2048')
    run('req -new -x509 -sha256 -days 7 -config openssl.cnf -extensions root -key /dev/stdin -out root.pem',ca)
    run('x509 -in root.pem -outform DER -out LearnTone.cer')
    run('genrsa -out server.key 2048')
    run('req -new -config openssl.cnf -subj /CN='+ip+' -key server.key -out server.csr')
    run('x509 -req -in server.csr -CA root.pem -CAkey /dev/stdin -set_serial 0x'+id+' -days 7 -sha256 -extfile openssl.cnf -extensions server -out server.pem',ca)
  }
  const root = new X509Certificate(read('LearnTone.cer'))
  console.log(root.subject, '— AirDrop only',path.resolve(dir,'LearnTone.cer'))
  return {key:read('server.key'),cert:read('server.pem')}
}
