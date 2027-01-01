import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdir,mkdtemp,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {git,integrate,publishMain,updateLocal,release} from '../tools/sync-main.mjs';
const build=path.resolve('build');
async function fixture(t,{conflict=false}={}){
 await mkdir(build,{recursive:true});const dir=await mkdtemp(path.join(build,'sync-test-')),repo=path.join(dir,'repo'),remote=path.join(dir,'origin.git');
 await mkdir(repo);await git(['init','--initial-branch=main'],repo);await git(['config','user.name','Test Sync'],repo);await git(['config','user.email','test@localhost'],repo);
 await writeFile(path.join(repo,'.gitignore'),'build/\n');await writeFile(path.join(repo,'common.txt'),'base\n');await git(['add','.'],repo);await git(['commit','-m','base'],repo);
 await git(['init','--bare','--initial-branch=main',remote],repo);await git(['remote','add','origin',remote],repo);await git(['push','-u','origin','main'],repo);
 const base=(await git(['rev-parse','HEAD'],repo)).text;
 for(const [branch,file,value]of [['feat/a',conflict?'common.txt':'a.txt','A\n'],['feat/b',conflict?'common.txt':'b.txt','B\n']]){
   await git(['switch','-c',branch,'main'],repo);await writeFile(path.join(repo,file),value);await git(['add',file],repo);await git(['commit','-m',branch],repo);await git(['push','origin',branch],repo);
 }
 await git(['switch','-c','dev-thien','main'],repo);
 t.after(async()=>{if(path.dirname(path.resolve(dir))!==build||!path.basename(dir).startsWith('sync-test-'))throw Error('Unexpected cleanup target');await rm(dir,{recursive:true,maxRetries:3,retryDelay:100});});
 return {repo,remote,base};
}
const mainOid=async repo=>(await git(['ls-remote','origin','refs/heads/main'],repo)).text.split('\t')[0];
test('Merge every unmerged remote branch in isolation; publish only after explicit publish step',async t=>{
 const f=await fixture(t),state=await integrate({repo:f.repo,log(){}});
 assert.deepEqual(state.merged,['origin/feat/a','origin/feat/b']);
 assert.equal(await mainOid(f.repo),f.base);assert.equal((await git(['rev-parse','HEAD'],f.repo)).text,f.base);
 assert.equal((await git(['show',state.commit+':a.txt'],f.repo)).text,'A');assert.equal((await git(['show',state.commit+':b.txt'],f.repo)).text,'B');
 await publishMain(state);assert.equal(await mainOid(f.repo),state.commit);
 assert.equal(await updateLocal(state,()=>{}),true);assert.equal((await git(['branch','--show-current'],f.repo)).text,'dev-thien');
 assert.equal((await git(['rev-parse','main'],f.repo)).text,state.commit);assert.equal((await git(['rev-parse','HEAD'],f.repo)).text,state.commit);
});
test('Conflict preserves working files and never changes remote main',async t=>{
 const f=await fixture(t,{conflict:true});await assert.rejects(integrate({repo:f.repo,log(){}}),/conflict: common.txt/);
 assert.equal(await mainOid(f.repo),f.base);assert.equal((await git(['status','--porcelain'],f.repo)).text,'');
});
test('Uncommitted edits are preserved and block automatic merging',async t=>{
 const f=await fixture(t);await writeFile(path.join(f.repo,'common.txt'),'unfinished\n');
 await assert.rejects(integrate({repo:f.repo,log(){}}),/chưa commit/);assert.equal(await mainOid(f.repo),f.base);
 assert.match((await git(['diff'],f.repo)).text,/unfinished/);
});
test('Remote movement during tests blocks publishing a stale integration',async t=>{
 const f=await fixture(t),state=await integrate({repo:f.repo,log(){}});
 await git(['push','origin','feat/a:main'],f.repo);const changed=await mainOid(f.repo);
 await assert.rejects(publishMain(state),/cập nhật mới/);assert.equal(await mainOid(f.repo),changed);
});
test('A failed build prevents main push and production deploy',async t=>{
 const f=await fixture(t),calls=[];
 await assert.rejects(release({repo:f.repo,log(){},run:async(_,args)=>{calls.push(args);if(args[0]==='tools/deploy.mjs')throw Error('build failed');}}),/build failed/);
 assert.equal(await mainOid(f.repo),f.base);assert.equal(calls.some(args=>args[0]==='tools/deploy.mjs'&&args.length===1),false);
});
test('Check-only runs build/tests but does not push, deploy or switch the active branch',async t=>{
 const f=await fixture(t),calls=[];const state=await release({checkOnly:true,repo:f.repo,log(){},run:async(_,args)=>{calls.push(args);return 0;}});
 assert.equal(await mainOid(f.repo),f.base);assert.equal((await git(['branch','--show-current'],f.repo)).text,'dev-thien');
 assert(calls.some(args=>args[0]==='test/web-start.mjs'));assert(calls.some(args=>args[0]==='test/nhiem-vu.mjs'));
 assert.equal(calls.some(args=>args[0]==='tools/deploy.mjs'&&args.length===1),false);assert(state.commit);
});
