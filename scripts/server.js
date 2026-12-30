import http from 'node:http'
import https from 'node:https'
import { networkInterfaces } from 'node:os'
import { serve } from './serve.js'
import { credentials } from './tls.js'

const phone = process.argv.includes('--phone')
const host = phone ? process.env.LAN_IP || networkInterfaces().en0?.find(i => i.family === 'IPv4')?.address : '127.0.0.1'
if (!host) throw Error('Set LAN_IP to your Wi-Fi IPv4 address and retry npm run phone')
const server = phone ? https.createServer(credentials(host),serve) : http.createServer(serve)
server.listen(4173,host,() => console.log(`${phone?'https':'http'}://${host}:4173/`))
