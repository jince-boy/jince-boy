import {renderTopLanguages} from '../node_modules/@stats-organization/github-readme-stats-core/build/cards/top-languages.js'
import {dotIcon,label,svg,title,panel,ink,gold,muted} from './visuals.mjs'

const colors=['#839fff','#ffad80','#75d7de','#6fd5a8','#c8a1ff','#5a70a7']
export function analyse({repos,days,login}) {
  const counts=new Map()
  let stars=0
  for (const r of repos) {
    stars += r.stargazerCount
    if (r.nameWithOwner.toLowerCase()===(login+'/'+login).toLowerCase()) continue
    for (const {size,node:{name}} of r.languages.edges) {
      if (size>0) counts.set(name,(counts.get(name)||0)+size)
    }
  }
  const all=[...counts].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]))
  const groups=all.length<=6 ? all : [...all.slice(0,5),['Other',all.slice(5).reduce((a,b)=>a+b[1],0)]]
  const langs=groups.map(([name,size],i)=>({name,size,color:colors[i]})).sort((a,b)=>b.size-a.size)
  const last=days.slice(-365)
  if(!last.length || last.some(({date,contributionCount},i)=>!Number.isInteger(contributionCount) || contributionCount<0 ||
    !Number.isFinite(Date.parse(date)) || (i>0 && Date.parse(date)-Date.parse(last[i-1].date)!==86400000))) throw Error('Incomplete calendar')
  const daily=last.map(d=>d.contributionCount)
  let current=0, longest=0, total=0
  for(const n of daily) { current=n?current+1:0; longest=Math.max(longest,current); total+=n }
  const weeks=[]
  for(let i=daily.length;i>0;i-=7) weeks.unshift(daily.slice(Math.max(0,i-7),i).reduce((a,b)=>a+b,0))
  return {daily,weeks,total,current,longest,stars,langs,languageCount:all.length}
}

function graph(weeks) {
  const high=Math.max(1,...weeks)
  const step=392/weeks.length
  return `<defs><linearGradient id="lastLight" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="136" y2="205"><stop stop-color="#ffba85"/><stop offset=".33" stop-color="#ea91a0"/><stop offset=".67" stop-color="#ad90ed"/><stop offset="1" stop-color="#7596f7"/></linearGradient></defs>
  <path d="M23 139H415M23 161H415M23 183H415" stroke="#334577" stroke-dasharray="4 5"/>
  ${weeks.map((n,i)=>{
    const h=n?Math.max(4,Math.round(n/high*67)):2
    return `<rect x="${(23+i*step).toFixed(1)}" y="${205-h}" width="${(step-1.8).toFixed(1)}" height="${h}" fill="${n?'url(#lastLight)':'#445582'}"/>`
  }).join('')}`
}

function ring(langs,count) {
  if (!langs.length) return label(24,107,'No public language data',16,500,muted)
  // Quantize the chart's segments onto the same pixel grid as the landscape.
  const chart=renderTopLanguages(Object.fromEntries(langs.map(l=>[l.name,l])),{layout:'donut',langs_count:langs.length,card_width:340,hide_border:true,hide_title:true})
  const parts=[...chart.matchAll(/<path\s+data-testid="lang-donut"\s+size="([\d.]+)"/g)].map(m=>Number(m[1]))
  if (langs.length===1) parts.splice(0,parts.length,100)
  if (parts.length!==langs.length) throw Error('Incompatible language renderer')
  const legend=langs.map(({name,color},i)=>{
    const y=77+i*25
    return `<rect x="202" y="${y-10}" width="10" height="10" fill="${color}"/>${label(223,y,name,Math.min(15.5,184/name.length),500,ink)}${label(413,y,parts[i].toFixed(1)+'%',14,550,muted,'text-anchor="end"')}`
  }).join('')
  const pixels=parts.map(()=>'')
  const ends=parts.map((n,i)=>parts.slice(0,i+1).reduce((a,v)=>a+v,0))
  for(let y=-18;y<18;y++) for(let x=-18;x<18;x++){
    const dist=Math.hypot(x+.5,y+.5)
    if(dist<12.6||dist>18) continue
    const t=(100+Math.atan2(x+.5,-y-.5)*50/Math.PI)%100
    const index=ends.findIndex(a=>t<a)
    pixels[index<0?parts.length-1:index]+=`M${100+x*4} ${133+y*4}h4v4h-4Z`
  }
  return `<g shape-rendering="crispEdges">${pixels.map((d,i)=>`<path fill="${langs[i].color}" d="${d}"/>`).join('')}</g>
    ${title(100,139,count,48,ink,'middle',76)}${label(100,157,'Languages',12,500,muted,'text-anchor="middle"')}${legend}`
}

export function dashboard(s,mobile=false) {
  const {current,longest,total,stars,langs,languageCount,weeks}=s
  const shell=panel(438,227)
  const nums=[[24,total,'Contributions'],[156,current,'Day streak'],[263,longest,'Best streak'],[369,stars,'Stars']]
  return svg(mobile?438:892,mobile?468:227,'GitHub activity and most used languages',`
  ${shell}${dotIcon('heart',23,22,'#ff9489',1.24)}${title(55,40,'GitHub Activity',33)}
  ${label(413,37,'365 DAYS',12,650,muted,'text-anchor="end" letter-spacing="1.1"')}
  ${nums.map(([x,v,key])=>title(x,93,v,49,key==='Day streak'?gold:ink,'start',key==='Stars'?54:93)+label(x,115,key,14,500,muted)).join('')}
  ${graph(weeks)}
  <g transform="translate(${mobile?'0 241':'454 0'})">${shell}${dotIcon('code',24,22,'#ffbd89',1.3)}${title(58,40,'Most Used Languages',33)}
    ${ring(langs,languageCount)}
  </g>`)
}

export function calendar(days) {
  const data=days.slice(-365), first=new Date(data[0].date).getUTCDay()
  let months='', cells='', previous=-1, lastX=-30
  for(const [i,d] of data.entries()) {
    const month=new Date(d.date).getUTCMonth(), col=Math.floor((i+first)/7), x=26+col*16
    if (month!==previous && x-lastX>=50 && x<835 && (i>0 || Number(d.date.slice(-2))<11)) {
      months+=label(x,40,'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[month],14,550,muted)
      lastX=x
    }
    previous=month
    const n=d.contributionCount, color=n>10?'#ffd087':n>5?'#f39b9d':n>2?'#a393ea':n?'#6d86d5':'#2a3d68'
    cells+=`<rect x="${x}" y="${54+16*((i+first)%7)}" width="13" height="13" rx="1" fill="${color}"/>`
  }
  return svg(900,201,'Daily GitHub contributions',`${panel(900,201)}${months}${cells}
  <g id="fish"><path fill="#ffae75" d="M0 -6h3v3h4v-3h4v-2h10v2h4v3h3v6h-3v3h-5v2H10V6H7V3H3v3H0Z"/><path fill="#ffe9bb" d="M11 -6h4V6h-4zM17 3h8v3h-8z"/><path fill="#142854" d="M21 -3h3v3h-3z"/><path fill="#72b6ff" d="M31 -6h3v3h-3zm5 -5h3v3h-3z"/></g>`,
  '@keyframes swim{0%{transform:translate(22px,178px)}25%{transform:translate(430px,183px)}50%{transform:translate(834px,178px)}50.01%{transform:translate(862px,178px) scaleX(-1)}75%{transform:translate(450px,183px) scaleX(-1)}100%{transform:translate(53px,178px) scaleX(-1)}}#fish{transform:translate(22px,178px);animation:swim 23s linear infinite}')
}
