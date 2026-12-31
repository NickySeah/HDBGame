// For hosts that do not serve .glb files: swap each model in dist/3d for a JSON copy.
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
const dir = 'dist/3d/'
for (const f of readdirSync(dir).filter(f => f.endsWith('.glb'))) {
  writeFileSync(dir + f.replace('.glb', '.json'), JSON.stringify({ glb: readFileSync(dir + f).toString('base64') }))
  unlinkSync(dir + f)
}
