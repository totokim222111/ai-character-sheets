/** Create a self-contained offline WebGL reviewer and a machine-readable inventory. */
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import validator from 'gltf-validator'

const [source, output, ...flags] = process.argv.slice(2)
if (!source || !output || flags.some(k=>!['--replace','--game'].includes(k))) {
  throw Error('node review.mjs MODEL.glb OUT_DIR [--game] [--replace]')
}
const root = path.dirname(fileURLToPath(import.meta.url))
const assets = path.resolve(root,'../assets')
const req = createRequire(import.meta.url)
const three = path.dirname(path.dirname(req.resolve('three')))
const glb = fs.readFileSync(source)
if (glb.length < 24 || glb.toString('ascii',0,4)!=='glTF' ||
    glb.readUInt32LE(4)!==2 || glb.readUInt32LE(8)!==glb.length ||
    glb.toString('ascii',16,20)!=='JSON') throw Error('Invalid GLB header or length')
const spec = JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
for (const item of [...spec.buffers||[],...spec.images||[]]) {
  if (item.uri && !/^data:/i.test(item.uri)) throw Error('External URI found. Embed all images and buffers.')
}
for (const k of spec.extensionsUsed||[]) {
  if (/draco_mesh_compression|meshopt_compression|texture_basisu/.test(k))
    throw Error('Decode '+k+' locally first. Keep the compressed runtime file separate.')
}
const {issues} = await validator.validateBytes(glb, {maxIssues:0})
const messages = issues.messages.filter(m=>m.severity<2)
if (issues.truncated) throw Error('Validator output truncated')
if (issues.numErrors) throw Error(JSON.stringify(messages.filter(m=>m.severity===0).slice(0,5)))
const primitives = (spec.meshes||[]).flatMap(m=>m.primitives)
const info = {
  file:path.basename(source), sha256:createHash('sha256').update(glb).digest('hex'),
  bytes:glb.length, errors:issues.numErrors, warnings:issues.numWarnings, messages,
  triangles:primitives.reduce((sum,p)=>{
    const n=spec.accessors[p.indices??p.attributes.POSITION].count
    return sum + ((p.mode??4)===4 ? n/3 : [5,6].includes(p.mode) ? n-2 : 0)
  },0),
  skinnedPrimitives:primitives.filter(p=>p.attributes.JOINTS_0!=null && p.attributes.WEIGHTS_0!=null).length,
  joints:[...new Set((spec.skins||[]).flatMap(s=>s.joints))].map(i=>spec.nodes[i].name??('#'+i)),
  materials:(spec.materials||[]).length,
  clips:(spec.animations||[]).map((a,i)=>({
    name:a.name||'Clip '+(i+1), channels:a.channels.length,
    seconds:Math.max(...a.samplers.map(s=>spec.accessors[s.input].max[0]))
  })),
  targets:[...new Set((spec.meshes||[]).flatMap(m=>m.extras?.targetNames||[]))],
  scope:'Declared mesh topology, named targets, skin attributes and glTF validation. No pose or collision claims.'
}
if (!info.triangles) throw Error('No triangles in model')
if (flags.includes('--game')) {
  const problems=[]
  if (!info.joints.length) problems.push('no skin joints')
  if (!info.skinnedPrimitives) problems.push('no joint and weight attributes')
  if (!info.clips.length) problems.push('no animation clips')
  if (!info.targets.length) problems.push('no named morph targets')
  if (issues.numWarnings) {
    for (const code of new Set(messages.map(m=>m.code))){
      const items=messages.filter(m=>m.code===code)
      problems.push(code+' x '+items.length+' at '+items[0].pointer+' — '+items[0].message)
    }
  }
  if (problems.length) throw Error('Game preflight failed. '+problems.join(' / ')+' Run without --game for inventory.json.')
}
const compiled = await build({entryPoints:[path.join(assets,'player.js')],nodePaths:[path.join(root,'node_modules')],
  write:false, bundle:true,format:'iife',minify:true,legalComments:'none',target:'es2020'})
const js = compiled.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const notice = fs.readFileSync(path.join(three,'LICENSE'),'utf8').replaceAll('--','- -')
const layout = fs.readFileSync(path.join(assets,'review.html.in'),'utf8')
const [page,end] = layout.split('<!-- MODEL -->')
if (!page || !end || !end.includes('<!-- PLAYER -->')) throw Error('Invalid template')
const base = path.resolve(output)
const items = ['review.html','index.html','inventory.json'].map(name=>path.join(base,name))
if (!flags.includes('--replace') && items.some(p=>fs.existsSync(p)))
  throw Error('Review already exists. Use a new output folder or --replace to rebuild these three files.')
fs.mkdirSync(base,{recursive:true})
const temp=items[0]+'.'+process.pid+'.tmp'
fs.writeFileSync(temp,page)
const chunk=3*1024*1024
for(let i=0;i<glb.length;i+=chunk)
  fs.appendFileSync(temp,glb.subarray(i,i+chunk).toString('base64'))
fs.appendFileSync(temp,end.replace('<!-- PLAYER -->',()=>'<script>'+js+'</script>')+'\n<!-- '+notice+' -->\n')
fs.renameSync(temp,items[0])
fs.writeFileSync(items[1],'<meta charset="utf-8"><a href="./review.html">3D 리뷰 열기</a><script>location.replace("./review.html"+location.search+location.hash)</script>\n')
fs.writeFileSync(items[2],JSON.stringify(info,null,2)+'\n')
console.log(items[0],info.triangles+' triangles',info.joints.length+' joints',info.clips.length+' clips',info.warnings+' warnings')
