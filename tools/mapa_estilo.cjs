// uso: npm i @protomaps/basemaps@5 && node tools/mapa_estilo.cjs
const b=require('@protomaps/basemaps');
const out={};
for(const [k,f] of [['dia','light'],['noche','dark']]){
  let L=b.layers('protomaps',b.namedFlavor(f),{lang:'es'});
  // edificios en 3D: se quitan los planos y se meten «levantados» antes de los letreros
  const bi=L.findIndex(l=>l.id==='buildings');const bl=L[bi];L.splice(bi,1);
  const s=L.findIndex(l=>l.type==='symbol');
  L.splice(s,0,{id:'edificios',type:'fill-extrusion',source:'protomaps','source-layer':'buildings',minzoom:14,filter:bl.filter,
    paint:{'fill-extrusion-color':f==='light'?'#d9d3cb':'#3b4250','fill-extrusion-height':['coalesce',['get','height'],8],
      'fill-extrusion-base':['coalesce',['get','min_height'],0],'fill-extrusion-opacity':0.85}});
  out[k]=L;}
require('fs').writeFileSync(require('path').join(__dirname,'..','web','mapa-estilo.js'),'/* capas del mapa propio del GPS (Protomaps, en castellano), generadas con @protomaps/basemaps 5 (tools: ver gps.js) */\nwindow.MAPA_CAPAS='+JSON.stringify(out)+';\n');
console.log(require('fs').statSync(require('path').join(__dirname,'..','web','mapa-estilo.js')).size);
