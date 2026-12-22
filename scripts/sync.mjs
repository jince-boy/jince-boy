import {readFileSync,writeFileSync,mkdirSync,readdirSync,unlinkSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {fetchProfile} from './github.mjs'
import {analyse,calendar,dashboard} from './stats.mjs'
import {project,escape} from './visuals.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const start='<!-- profile:start -->', end='<!-- profile:end -->'
const picture=(name,alt,width)=>`<picture><source media="(max-width: 700px)" srcset="./profile/${name}-small.svg"><img width="${width}%" src="./profile/${name}.svg" alt="${escape(alt)}"></picture>`

export function render(data,readme) {
  if(readme.split(start).length!==2 || readme.split(end).length!==2 || readme.indexOf(start)>readme.indexOf(end))
    throw Error('Restore the profile markers before updating')
  if(!/^[\w-]+$/.test(data.login) || !Array.isArray(data.pins) || data.pins.length>6)
    throw Error('Invalid user or pinned repository list')
  const s=analyse(data), files=new Map()
  const cards=data.pins.map((r,i)=>{
    if(r.isPrivate!==false || !/^[\w-]+\/[\w.-]+$/.test(r.nameWithOwner) ||
       !r.nameWithOwner.endsWith('/'+r.name) || !Number.isInteger(r.stargazerCount) ||
       !Number.isInteger(r.forkCount)) throw Error('Invalid repository metadata')
    const id='pin-'+(i+1)
    files.set(id+'.svg',project(r,false,i))
    files.set(id+'-small.svg',project(r,true,i))
    const alt=`${r.nameWithOwner} · ${r.primaryLanguage?.name||'Repository'} · ${r.stargazerCount} stars · ${r.forkCount} forks`
    return `<a href="https://github.com/${r.nameWithOwner}" title="${escape(alt)}">${picture(id,alt,32)}</a>`
  })
  files.set('activity.svg',dashboard(s))
  files.set('activity-small.svg',dashboard(s,true))
  files.set('calendar.svg',calendar(data.days))
  const totalBytes=s.langs.reduce((sum,l)=>sum+l.size,0)
  const langs=s.langs.map(l=>l.name+' '+(l.size/totalBytes*100).toFixed(1)+'%').join(', ')
  const stats=`近 365 天贡献 ${s.total} 次，当前连续 ${s.current} 天，最长连续 ${s.longest} 天，获 ${s.stars} Stars。${langs}`
  const sections=[]
  for(let i=0;i<cards.length;i+=3)
    sections.push(`<p align="center">${cards.slice(i,i+3).join(' ')}</p>`)
  sections.push(`<a href="https://github.com/${data.login}?tab=repositories&amp;sort=stargazers" title="按 Star 排序查看仓库 · ${escape(stats)}">${picture('activity',stats,100)}</a>`)
  const markdown=readme.slice(0,readme.indexOf(start)+start.length)+'\n'+sections.join('\n\n')+'\n'+readme.slice(readme.indexOf(end))
  return {files,markdown}
}

export function save(data,base=root) {
  const file=join(base,'README.md'), dir=join(base,'profile')
  const {files,markdown}=render(data,readFileSync(file,'utf8'))
  mkdirSync(dir,{recursive:true})
  for(const [path,content] of files) writeFileSync(join(dir,path),content)
  for(const path of readdirSync(dir)) {
    if(/^pin-[1-6](-small)?\.svg$/.test(path) && !files.has(path)) unlinkSync(join(dir,path))
  }
  writeFileSync(file,markdown)
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const data=await fetchProfile(process.env.GITHUB_REPOSITORY_OWNER || 'jince-boy')
  save(data)
  console.log('Updated widgets for',data.login,'with',data.pins.length,'pinned repositories')
}
