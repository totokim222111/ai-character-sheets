import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import * as esbuild from 'esbuild'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const THREE=path.resolve(path.dirname(createRequire(import.meta.url).resolve('three')),'..')
const root='../../', info=JSON.parse(fs.readFileSync(root+'compare/manifest.json'))
// Only the main viewer follows the newest Jipi files. Dated comparisons stay as recorded.
const models={...info.files,...JSON.parse(fs.readFileSync(root+'compare/latest.json')).files}
const folder=process.argv.includes('--dest') && process.argv[process.argv.indexOf('--dest')+1]
 ? path.resolve(process.argv[process.argv.indexOf('--dest')+1]) : 'offline'
const offline=process.argv.includes('--offline')
if(offline)fs.mkdirSync(folder+'/data',{recursive:true})
// A snapshot folder holds the previous GLBs with their original basenames.
const comparisons={
  motion:{revision:'6c1dfa28e2a16fabac75a98dee96f16e6e98c632'},
  rebound:{revision:'b8c2b18f4e01e9217ab9fc3a53d1dc1e3de556ae'},
  fit:{revision:'9cc7799752c63444a8ac029b1b072d2aa5d5221a', keys:[...'nNjJ']},
  balance:{revision:'0f4ec1deecde9b8163f0d5c279c5f96de52676bf'},
  contour:{revision:'8c564f87b5151478c28639c8a194a723251e4b45'},
}
const selected=Object.keys(comparisons).filter(k=>process.argv.includes('--'+k+'-from'))
if(selected.length>1)throw Error('Choose a single snapshot to compare')
const single=offline && selected[0]
const spec=comparisons[single]
const flag='--'+single+'-from'
const snapshot=single?path.resolve(process.argv[process.argv.indexOf(flag)+1]):null
const before=single?'https://raw.githubusercontent.com/totokim222111/ai-character-sheets/'+spec.revision+'/3d-models/':''
const files=(spec?.keys||Object.keys(info.files)).map(k=>info.files[k].file)
const items=snapshot?[...files.flatMap(f=>[before+f,f])]:[...new Set([...Object.values(models).flatMap(m=>[m.baseline,m.file]),...['gemhwang-v4-stand','gemhwang-v4-gait','gemhwang-v4-gestures'].map(n=>'motions/dots-verified/'+n+'.glb')])]
const mapping=Object.fromEntries(items.map((v,i)=>[v,'m'+i]))
if(offline)for(const [file,k] of Object.entries(mapping)){
 const content=fs.readFileSync(snapshot && file.startsWith(before) ? path.join(snapshot,path.basename(file)) : root+file)
 fs.writeFileSync(folder+'/data/'+k+'.js','window.load'+k+'("'+content.toString('base64')+'");')
}
const wasm=THREE+'/examples/jsm/libs/basis/basis_transcoder.'
const js=fs.readFileSync(wasm+'js').toString('base64'),bin=fs.readFileSync(wasm+'wasm').toString('base64')
const licenses=['../MIT.txt','../KTX-LICENSES.txt',THREE+'/examples/jsm/libs/basis/README.md','../APACHE-2.0.txt'].map(f=>fs.readFileSync(f,'utf8').trim()).join('\n\n')
// Keep the reference simulation pinned to the same commit as the old assets.
// A shallow checkout can supply the archived module alongside the old GLBs.
const history={name:'rebound-reference',setup(build){
 build.onResolve({filter:/^previous-physics$/},()=>({path:'previous-physics',namespace:'reference'}))
 build.onLoad({filter:/.*/,namespace:'reference'},()=>{
   if(build.initialOptions.define.REBOUND!=='true')return {contents:'export const createCharacterPhysics=null',loader:'js'}
   const from=process.argv.indexOf('--previous-physics')
   const p=from>=0?path.resolve(process.argv[from+1]):snapshot&&path.join(snapshot,'character-physics.mjs')
   const contents=p&&fs.existsSync(p)?fs.readFileSync(p,'utf8'):
     execFileSync('git',['show',comparisons.rebound.revision+':3d-models/physics/character-physics.mjs'],{encoding:'utf8',windowsHide:true})
   return {contents,loader:'js'}
 })
}}
const plugin={name:'inline-basis',setup(build){build.onLoad({filter:/KTX2Loader\.js$/},async({path})=>{
 let contents=fs.readFileSync(path,'utf8').replace(/const WASM_BIN_URL = .+;/,"const WASM_BIN_URL = 'data:application/wasm;base64,"+bin+"';").replace(/const WASM_JS_URL = .+;/,"const WASM_JS_URL = 'data:text/javascript;base64,"+js+"';")
 return {contents,loader:'js'}
})}}
for (const page of (offline?[single||'viewer']:['viewer',...Object.keys(comparisons)])){
 const name=page==='viewer'?'viewer':'motion'
 const res=await esbuild.build({absWorkingDir:process.cwd(),entryPoints:[name+'.js'],write:false,plugins:[plugin,history],minify:true,bundle:true,platform:'browser',format:'iife',target:'es2022',define:{REBOUND:String(page==='rebound'),CONTOUR:String(page==='contour'),BALANCE:String(page==='balance'),FIT:String(page==='fit'),COMPARISON_REF:JSON.stringify(comparisons[page]?.revision||'6c1dfa28e2a16fabac75a98dee96f16e6e98c632'),OFFLINE:String(offline),DATAFILES:JSON.stringify(mapping)}})
 const output=fs.readFileSync(name+'.html','utf8').replace('/*SCRIPT*/',()=>res.outputFiles[0].text.replaceAll('</script','<\\/script'))+'\n<!--\n'+licenses.replaceAll('-->','—>').replace(/[ \t]+$/gm,'')+'\n-->\n'
 fs.writeFileSync(offline?folder+(single?(single==='fit'?'/compare.html':'/'+single+'.html'):'/캐릭터 비교.html'):root+'compare/'+(page==='viewer'?'index':page)+'.html',output.replaceAll("\t","  ").replace(/[ \t]+$/gm,''))
}
console.log(offline?'Offline viewer':'Web viewer',items.length,'assets')
