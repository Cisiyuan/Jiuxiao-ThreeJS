// Build the portable, completely self-contained WebGL2 page.
const {execFileSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve('site');
if(!process.env.ESBUILD){
  require('esbuild').buildSync({entryPoints:['site/js/main.js'],bundle:true,format:'esm',target:'es2022',minify:true,alias:{three:path.join(root,'lib','three.module.js')},outfile:'runtime.mjs'})
}else execFileSync(process.env.ESBUILD,['site/js/main.js','--bundle','--format=esm','--target=es2022','--minify','--alias:three='+path.join(root,'lib','three.module.js'),'--outfile=runtime.mjs'],{stdio:'inherit'})
let js=fs.readFileSync('runtime.mjs','utf8')
const data={}
for(let x of fs.readdirSync('site/data')){
 if(x==='sky.hdr'||x.endsWith('.txt'))continue
 const f='site/data/'+x;
 data[x]='data:'+(!/\.jpe?g$/.test(x)?'application/octet-stream':'image/jpeg')+';base64,'+fs.readFileSync(f).toString('base64')
}
const legal=fs.readFileSync('site/lib/LICENSE','utf8')+'\nEnvironment and geological textures via Poly Haven • CC0. See credits in the source archive.\nhttps://polyhaven.com/a/kloppenheim_06_puresky\nhttps://polyhaven.com/a/marble_cliff_02\nhttps://polyhaven.com/a/marble_cliff_04\nhttps://polyhaven.com/a/stone_wall'
let html=fs.readFileSync('site/index.html','utf8').replace(/<script type="importmap">[^]*?<\/script>/,'')
html=html.replace('<script type="module" src="./js/main.js"></script>',()=>'<script>window.__packed='+JSON.stringify(data)+'</script>\n<script type="module">\n/*'+legal+'*/\n'+js.replace(/<\/script/gi,'<\\/script')+'\n</script>')
fs.writeFileSync('打开漫游.html',html)
console.log('bundled',html.length, Object.keys(data).length)