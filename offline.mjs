import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
const js=['game','won','icons','scene','view','experiment','dashboard','ui'].map(n=>read('lib/'+n+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
new Function(js)
mkdirSync('outputs',{recursive:true})
writeFileSync('outputs/RANK-CITY.html','<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RANK CITY</title><style>'+read('app/style.css')+read('app/shell.css')+'</style><body><main></main><script type="module">'+js+'\nstart(document.querySelector("main"))</script></body></html>')
