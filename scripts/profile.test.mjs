import assert from 'node:assert/strict'
import test from 'node:test'
import {render,save} from './sync.mjs'
import {fetchProfile} from './github.mjs'
import {analyse} from './stats.mjs'
import {existsSync,readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {join} from 'node:path'

const template='intro\n<!-- profile:start -->\nold\n<!-- profile:end -->\nfooter'
const repo = name => ({name,nameWithOwner:'example/'+name,isPrivate:false,stargazerCount:2,forkCount:1,primaryLanguage:null})
const days=[0,1,3,8,0,4,5].map((contributionCount,i)=>({date:'2026-01-0'+(i+1),contributionCount}))
const base={login:'example',repos:[],days,pins:[repo('first'),repo('second')]}
test('ordering, replacement and empty pins',()=>{
  const a=render(base,template)
  const b=render({...base,pins:[repo('second'),repo('first')]},a.markdown)
  assert.ok(b.markdown.indexOf('example/second')<b.markdown.indexOf('example/first'))
  assert.match(b.files.get('pin-2.svg'),/<title>example\/first<\/title>/)
  assert.match(b.files.get('pin-1-small.svg'),/<title>example\/second<\/title>/)
  const c=render({...base,pins:[]},b.markdown)
  assert.doesNotMatch(c.markdown,/example\/(first|second)/)
  assert.ok(c.markdown.startsWith('intro') && c.markdown.endsWith('footer'))
  assert.deepEqual(c,render({...base,pins:[]},c.markdown))
})
test('incomplete or private records cannot become profile cards',()=>{
  assert.throws(()=>render({...base,pins:[{...repo('secret'),isPrivate:true}]},template))
  assert.throws(()=>render({...base,days:[]},template))
  assert.throws(()=>render(base,'missing markers'))
})
test('streaks and byte counts',()=>{
  const s=analyse({...base,repos:[{nameWithOwner:'example/project',stargazerCount:7,languages:{edges:[{node:{name:'Go'},size:33}]}}]})
  assert.deepEqual([s.longest,s.current,s.total,s.stars,s.langs[0].size],[3,2,21,7,33])
})
test('GraphQL pagination and pin order',async()=>{
 const response=await fetchProfile('example',async(q,{cursor})=>q.includes('query Profile')?
   {login:'example',pinnedItems:{nodes:base.pins},contributionsCollection:{contributionCalendar:{weeks:[{contributionDays:days}]}}}:
   {repositories:{nodes:[{languages:{pageInfo:{hasNextPage:false}}}],pageInfo:{hasNextPage:cursor===null,endCursor:'c'}}})
 assert.deepEqual(response.pins,base.pins)
 assert.equal(response.repos.length,2)
})
test('unpinning discards only generated files',{skip:!process.env.PROFILE_TEST_DIR},()=>{
 const tmp=mkdtempSync(join(process.env.PROFILE_TEST_DIR,'fixture-'))
 writeFileSync(join(tmp,'README.md'),template)
 save({...base,pins:Array.from({length:6},(_,i)=>repo('demo'+i))},tmp)
 assert.ok(existsSync(join(tmp,'profile/pin-6-small.svg')))
 writeFileSync(join(tmp,'profile/keep.svg'),'custom')
 save({...base,pins:[repo('replacement')]},tmp)
 assert.ok(!existsSync(join(tmp,'profile/pin-6-small.svg')))
 assert.ok(!existsSync(join(tmp,'profile/pin-2.svg')))
 assert.equal(readFileSync(join(tmp,'profile/keep.svg'),'utf8'),'custom')
 assert.match(readFileSync(join(tmp,'README.md'),'utf8'),/example\/replacement/)
})
