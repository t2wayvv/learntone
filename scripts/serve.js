import { readFile } from 'node:fs/promises'
const types = {html:'text/html',css:'text/css',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png',jpg:'image/jpeg'}
export async function serve(req,res) {
  const url = req.url.split('?')[0]
  const file = url === '/' ? '/index.html' : url
  const type = types[file.split('.').pop()]
  if (/^\/[\w-]+\.\w+$/.test(file) && type) {
    try {
      const body = await readFile(new URL('../public'+file,import.meta.url))
      res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'})
      return res.end(body)
    } catch { /* Missing asset */ }
  }
  res.writeHead(404).end()
}
