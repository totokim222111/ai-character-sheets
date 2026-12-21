import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import * as esbuild from 'esbuild'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const THREE=path.resolve(path.dirname(createRequire(import.meta.url).resolve('three')),'..')
const root='../../', info=JSON.parse(fs.readFileSync(root+'compare/manifest.json'))
const folder=process.argv.includes('--dest') && process.argv[process.argv.indexOf('--dest')+1]
 ? path.resolve(process.argv[process.argv.indexOf('--dest')+1]) : 'offline'
const offline=process.argv.includes('--offline')
if(offline)fs.mkdirSync(folder+'/data',{recursive:true})
// With --offline --fit-from, read the four old GLBs from a flat snapshot directory.
const fitRevision='9cc7799752c63444a8ac029b1b072d2aa5d5221a'
const balanceRevision='0f4ec1deecde9b8163f0d5c279c5f96de52676bf'
const balance=offline && process.argv.includes('--balance-from')
const before='https://raw.githubusercontent.com/totokim222111/ai-character-sheets/'+(balance?balanceRevision:fitRevision)+'/3d-models/'
const flag=balance?'--balance-from':'--fit-from'
const snapshot=offline && process.argv.includes(flag) ? path.resolve(process.argv[process.argv.indexOf(flag)+1]) : null
const files=Array.from(balance?Object.keys(info.files):'nNjJ',k=>info.files[k].file)
const items=snapshot?[...files.flatMap(f=>[before+f,f]),...(balance?[]:['motions/dots-verified/chatjip-v1-locomotion.glb'])]:[...new Set([...Object.values(info.files).flatMap(m=>[m.baseline,m.file]),...['chatjip-v1-locomotion','gemhwang-v4-stand','gemhwang-v4-gait','gemhwang-v4-gestures'].map(n=>'motions/dots-verified/'+n+'.glb')])]
const mapping=Object.fromEntries(items.map((v,i)=>[v,'m'+i]))
if(offline)for(const [file,k] of Object.entries(mapping)){
 const content=fs.readFileSync(snapshot && file.startsWith(before) ? path.join(snapshot,path.basename(file)) : root+file)
 fs.writeFileSync(folder+'/data/'+k+'.js','window.load'+k+'("'+content.toString('base64')+'");')
}
const wasm=THREE+'/examples/jsm/libs/basis/basis_transcoder.'
const js=fs.readFileSync(wasm+'js').toString('base64'),bin=fs.readFileSync(wasm+'wasm').toString('base64')
const licenses=['../MIT.txt','../KTX-LICENSES.txt',THREE+'/examples/jsm/libs/basis/README.md','../APACHE-2.0.txt'].map(f=>fs.readFileSync(f,'utf8').trim()).join('\n\n')
const plugin={name:'inline-basis',setup(build){build.onLoad({filter:/KTX2Loader\.js$/},async({path})=>{
 let contents=fs.readFileSync(path,'utf8').replace(/const WASM_BIN_URL = .+;/,"const WASM_BIN_URL = 'data:application/wasm;base64,"+bin+"';").replace(/const WASM_JS_URL = .+;/,"const WASM_JS_URL = 'data:text/javascript;base64,"+js+"';")
 return {contents,loader:'js'}
})}}
for (const page of (offline?[balance?'balance':snapshot?'fit':'viewer']:['viewer','motion','fit','balance'])){
 const name=page==='viewer'?'viewer':'motion'
 const res=await esbuild.build({absWorkingDir:process.cwd(),entryPoints:[name+'.js'],write:false,plugins:[plugin],minify:true,bundle:true,platform:'browser',format:'iife',target:'es2022',define:{BALANCE:String(page==='balance'),FIT:String(page==='fit'),FIT_REF:JSON.stringify(page==='balance'?balanceRevision:fitRevision),OFFLINE:String(offline),DATAFILES:JSON.stringify(mapping)}})
 const output=fs.readFileSync(name+'.html','utf8').replace('/*SCRIPT*/',()=>res.outputFiles[0].text.replaceAll('</script','<\\/script'))+'\n<!--\n'+licenses.replaceAll('-->','—>').replace(/[ \t]+$/gm,'')+'\n-->\n'
 fs.writeFileSync(offline?folder+(balance?'/balance.html':snapshot?'/compare.html':'/캐릭터 비교.html'):root+'compare/'+(page==='viewer'?'index':page)+'.html',output.replaceAll("\t","  ").replace(/[ \t]+$/gm,''))
}
console.log(offline?'Offline viewer':'Web viewer',items.length,'assets')
