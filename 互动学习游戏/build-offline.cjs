'use strict';
const fs=require('fs');
const path=require('path');
const root=__dirname;
const source=path.join(root,'dist');
let html=fs.readFileSync(path.join(source,'index.html'),'utf8');
const css=fs.readFileSync(path.join(source,'styles.css'),'utf8');
const icon=fs.readFileSync(path.join(source,'icon.svg'),'utf8');
const dataIcon='data:image/svg+xml;base64,'+Buffer.from(icon).toString('base64');
html=html.replace('<link rel="stylesheet" href="styles.css">','<style>\n'+css+'\n</style>');
html=html.replaceAll('href="icon.svg"','href="'+dataIcon+'"').replaceAll('src="icon.svg"','src="'+dataIcon+'"');
const scripts=['engines.js','app.js'];
for(const file of scripts){
  // 内联脚本放在 body 末尾，保留原 defer 执行时 DOM 已就绪的语义。
  html=html.replace(new RegExp('\\s*<script defer src="'+file.replace('.','\\.')+'"><\\/script>'),'');
}
const bundle=scripts.map(file=>'<script>\n'+fs.readFileSync(path.join(source,file),'utf8').replace(/<\/script/gi,'<\\/script')+'\n</script>').join('\n');
html=html.replace('</body>',bundle+'\n</body>');
const out=path.join(root,'开始游戏.html');fs.writeFileSync(out,html,'utf8');
console.log(JSON.stringify({file:out,bytes:Buffer.byteLength(html),standalone:true}));
