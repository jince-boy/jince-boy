import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import opentype from 'opentype.js'
const type=opentype.loadSync(fileURLToPath(new URL('../node_modules/@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff',import.meta.url)))
const art = Object.fromEntries(['desktop','transfer','whim','coffee'].map(k=>[k,readFileSync(new URL(k+'.svg',import.meta.url),'utf8').replace(/<title>.*?<\/title>/,'')]))
export const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const ink='#fff1ce', muted='#becdee', gold='#ffbf75', violet='#adadff'
export const label = (x,y,s,px,weight=500,color=ink,other='') =>
  `<text x="${x}" y="${y}" font-size="${px}" font-weight="${weight}" fill="${color}" ${other}>${escape(s)}</text>`
export function title(x,y,value,size,color=ink,anchor='start',max=400) {
  const str=String(value)
  const px=Math.min(size,max*size/Math.max(type.getAdvanceWidth(str,size),1))
  const width=type.getAdvanceWidth(str,px)
  const left=x-(anchor==='middle'?width/2:anchor==='end'?width:0)
  const path=type.getPath(str,left,y,px).toPathData(2)
  return `<path fill="${color}" d="${path}"><title>${escape(str)}</title></path>`
}
export function svg(w,h,name,content,css='') {
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
<title>${escape(name)}</title>
<style>text{font-family:"Segoe UI",Arial,"Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums}
@keyframes float{50%{transform:translateY(-3px)}}
@keyframes glimmer{0%,100%{opacity:.43}50%{opacity:1}}
.star{animation:glimmer 3s steps(6) infinite}.float{animation:float 4.6s steps(4) infinite}
${css}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>
${content}
</svg>\n`
}
export function corners(w,h,k=4) {
 return `M${3*k} 0H${w-3*k}v${k}h${2*k}v${2*k}h${k}V${h-3*k}h-${k}v${2*k}h-${2*k}v${k}H${3*k}v-${k}H${k}v-${2*k}H0V${3*k}h${k}V${k}h${2*k}Z`
}
export function panel(w,h,fill='#17264c',edge='#34487a') {
  return `<path d="${corners(w,h)}" fill="${edge}"/><path d="${corners(w-4,h-4)}" transform="translate(2 2)" fill="${fill}"/>`
}
export function sparkle(x,y,k=2,c=gold) {
 return `<path class="star" style="animation-delay:-${x%7*.4}s" transform="translate(${x} ${y}) scale(${k})" fill="${c}" d="M0 -4h1v2h1v1h2v1H2v1H1v2H0V1h-1V0h-2v-1h2v-1h1Z"/>`
}
export function dotIcon(name,x,y,c=gold,scale=1) {
 const paths={
  star:'M6 0h3v4h2v1h4v2h-2v2h-2v2h1v4H9v-2H6v2H3v-4h1V9H2V7H0V5h4V4h2Z',
  fork:'M1 0h5v5H5v2h6V5h-1V0h5v5h-2v4H9v2h1v5H5v-5h2V9H3V5H1Z',
  arrow:'M3 1h12v12h-3V6h-2v2H8v2H6v2H4v2H1v-3h2V9h2V7h2V5h2V4H3Z',
  heart:'M2 1h4v2h2v2h1V3h2V1h4v2h2v6h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V3h2Z',
  code:'M4 2h3v3H5v2H3v2h2v2h2v3H4v-2H2v-2H0V6h2V4h2ZM10 2h3v2h2v2h2v4h-2v2h-2v2h-3v-3h2V9h2V7h-2V5h-2Z'
 }
 return `<path transform="translate(${x} ${y}) scale(${scale})" fill="${c}" d="${paths[name]}"/>`
}
function scene(lang) {
 if(/^(JavaScript|TypeScript|HTML|CSS|Swift|Dart)$/i.test(lang))return ['desktop','#293e84','#796caf','#ffad8c','#4851a0','#91bdff']
 if(/^(Vue|Go|Kotlin|Svelte)$/i.test(lang))return ['transfer','#243e7d','#546eb5','#f8ae9f','#425d9d','#8be5e0']
 if(/^(Java|PHP|Rust|C#|C\+\+)$/i.test(lang))return ['whim','#343575','#946da7','#ffa776','#585199','#c7afff']
 return ['coffee','#38346c','#aa709a','#ffb26a','#664b8a','#ffd19a']
}
function ridge(points,fill){
 const parts=points.map((y,i)=>`H${i*4}V${y}`).join('')
 return `<path d="M0 124${parts}V124Z" fill="${fill}"/>`
}
function backdrop(palette,slot) {
 const [,top,mid,sun,far]=palette
 // Three separate clickable images sample one continuous mountain skyline.
 const range=(base,amp,offset)=>Array.from({length:71},(_,i)=>{
   const t=i+70*(slot%3)
   return Math.round((base+amp*Math.sin(t*.145+offset)+2*Math.sin(t*.83)+4*Math.cos(t*.29+offset))/3)*3
 })
 return `<defs>
  <linearGradient id="horizon" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".7" stop-color="${mid}"/><stop offset="1" stop-color="${sun}"/></linearGradient>
  <clipPath id="mountains"><path d="${corners(276,146)}" transform="translate(2 2)"/></clipPath>
 </defs>
 <g clip-path="url(#mountains)">
 <rect width="280" height="87" fill="url(#horizon)"/>
 ${[[17,44],[90,25],[37,16],[67,58],[189,48],[209,19],[244,48]].map(([x,y],i)=>`<rect x="${x}" y="${12+((y-12+slot*11*(i+1))%48)}" width="2.4" height="2.4" fill="#ffedc6"/>`).join('')}
 ${sparkle(66-9*(slot%3),[32,48,24][slot%3],1.8,'#ffeba7')}${sparkle(211+4*(slot%3),[51,30,43][slot%3],1.6,'#fff3de')}
 ${ridge(range(81,8,1.4),far)}${ridge(range(91,6,4.2),'#2c3972')}${ridge(range(100,4,2.2),'#192952')}
 <rect y="105" width="280" height="24" fill="#192952"/>
 </g>`
}
export function project(r,mini=false,slot=0) {
 const lang=r.primaryLanguage?.name||'Repository', palette=scene(lang)
 const [sprite,,,,,tone]=palette
 const w=280,h=mini?236:180
 const name=r.name.length>22?r.name.slice(0,21)+'…':r.name
 const format=n=>new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:0}).format(n)
 const spriteImage=art[sprite].replace('<svg ',sprite==='coffee'?'<svg x="106" y="23" width="68" height="68" ':'<svg x="86" y="6" width="108" height="96" ')
 return svg(w,h,r.nameWithOwner,`${panel(w,h,'#192952','#364c81')}${backdrop(palette,slot)}
 <g class="float">${spriteImage}</g>${dotIcon('arrow',247,16,ink,1.05)}
 ${title(mini?140:18,mini?154:133,name,mini?46:35,ink,mini?'middle':'start',246)}
 ${mini ? title(140,205,lang,37,tone,'middle',242):
   `<rect x="19" y="151" width="9" height="9" fill="${tone}"/>${label(37,161,lang,Math.min(15,182/lang.length),500,muted)}
    ${dotIcon('star',161,148,gold,.9)}${label(182,161,format(r.stargazerCount),14,600,ink)}
    ${dotIcon('fork',218,148,'#aabfea',.9)}${label(239,161,format(r.forkCount),14,600,ink)}`}`)
}
