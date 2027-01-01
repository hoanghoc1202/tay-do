// npm run release: merge remote branches -> build/test -> push main -> deploy.
// npm run release:check: isolated merge/build/test only, without publishing.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, access } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runCommand } from './deploy.mjs';
const exec = promisify(execFile), ROOT = fileURLToPath(new URL('../', import.meta.url));

export async function git(args, cwd = ROOT, allowed = [0]) {
  try { return { code: 0, text: (await exec('git', args, { cwd, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, windowsHide: true })).stdout.trim() }; }
  catch (error) {
    if (allowed.includes(error.code)) return { code: error.code, text: error.stdout?.trim() || '' };
    throw new Error((error.stderr || error.stdout || error.message).trim());
  }
}
const ancestor = async (a,b,cwd) => (await git(['merge-base','--is-ancestor',a,b],cwd,[0,1])).code===0;
export async function remoteHeads(repo) {
  const rows=(await git(['for-each-ref','--format=%(refname:short) %(objectname) %(symref)','refs/remotes/origin'],repo)).text;
  return rows.split('\n').filter(Boolean).map(row=>row.split(' ')).filter(([name,,symbol])=>!symbol&&name!=='origin/HEAD').map(([name,oid])=>({name,oid})).sort((a,b)=>a.name.localeCompare(b.name));
}

export async function integrate({repo=ROOT,log=console.log}={}) {
  if((await git(['status','--porcelain'],repo)).text)throw new Error('Có thay đổi chưa commit. Hãy commit hoặc cất chúng trước khi đồng bộ.');
  const sourceHead=(await git(['rev-parse','HEAD'],repo)).text;
  const sourceBranch=(await git(['symbolic-ref','--quiet','--short','HEAD'],repo,[0,1])).text;
  await git(['fetch','origin','--prune'],repo);
  const heads=await remoteHeads(repo),main=heads.find(h=>h.name==='origin/main');
  if(!main)throw new Error('Không có origin/main.');
  const tag=Date.now()+'-'+randomBytes(3).toString('hex'),branch='release/sync-'+tag,work=path.join(repo,'build','release-'+tag);
  await mkdir(path.dirname(work),{recursive:true});
  await git(['worktree','add','-b',branch,work,main.oid],repo);
  const state={repo,work,branch,heads,main:main.oid,sourceHead,sourceBranch,merged:[],skipped:[]};
  try {
    for(const head of heads) {
      if(head.name==='origin/main')continue;
      if(await ancestor(head.oid,'HEAD',work)){state.skipped.push(head.name);continue;}
      log('Merge '+head.name+' vào bản main thử nghiệm…');
      try{await git(['-c','user.name=Tay Do Sync','-c','user.email=sync@tay-do.local','merge','--no-ff','-m','Merge '+head.name+' into main',head.oid],work);}
      catch(error){const files=(await git(['diff','--name-only','--diff-filter=U'],work)).text;throw new Error('Không merge được '+head.name+(files?' — conflict: '+files.replaceAll('\n',', '):'')+'. '+error.message);}
      state.merged.push(head.name);
    }
    state.commit=(await git(['rev-parse','HEAD'],work)).text;
    return state;
  }catch(error){throw new Error(error.message+'\nBản thử được giữ tại: '+work+'\nMain chưa bị thay đổi.',{cause:error});}
}

export async function publishMain(state) {
  await git(['fetch','origin','--prune'],state.repo);
  if(JSON.stringify(await remoteHeads(state.repo))!==JSON.stringify(state.heads))throw new Error('Các nhánh remote vừa có cập nhật mới. Chạy lại để merge và kiểm tra bản mới nhất; chưa push main.');
  if((await git(['status','--porcelain'],state.work)).text)throw new Error('Bản thử có thay đổi chưa commit. Chưa push main.');
  await git(['push','origin','HEAD:refs/heads/main'],state.work);
}

export async function updateLocal(state,log=console.log) {
  // Advance local main only if it has no commits of its own and is not checked out.
  const trees=(await git(['worktree','list','--porcelain'],state.repo)).text;
  const old=(await git(['rev-parse','--verify','refs/heads/main'],state.repo,[0,128])).text;
  if(old&&!trees.includes('branch refs/heads/main\n')&&!trees.endsWith('branch refs/heads/main')&&await ancestor(old,state.commit,state.repo))
    await git(['update-ref','refs/heads/main',state.commit,old],state.repo);
  const current=(await git(['rev-parse','HEAD'],state.repo)).text;
  const branch=(await git(['symbolic-ref','--quiet','--short','HEAD'],state.repo,[0,1])).text;
  if(current!==state.sourceHead||branch!==state.sourceBranch||(await git(['status','--porcelain'],state.repo)).text||!await ancestor(current,state.commit,state.repo)){
    log('Giữ nguyên thư mục đang làm vì có thay đổi hoặc commit riêng. Bản main đã được push.');return false;
  }
  await git(['merge','--ff-only',state.commit],state.repo);return true;
}

export async function release({checkOnly=false,repo=ROOT,run=runCommand,log=console.log}={}) {
  const state=await integrate({repo,log});
  log('Các nhánh được ghép: '+(state.merged.join(', ')||'không có commit còn thiếu'));
  const npmCli=process.env.npm_execpath||path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js');
  try{
    await run(process.execPath,[npmCli,'ci','--no-audit','--no-fund'],{cwd:state.work});
    await run(process.execPath,['tools/deploy.mjs','--check'],{cwd:state.work});
    const tests=['deploy','sync-main','assets','mobile-session','mau-va-may-bay','phan-don-online','san-bay-hoat-dong'];
    const files=[];for(const test of tests){const file='test/'+test+'.mjs';try{await access(path.join(state.work,file));files.push(file);}catch{}}
    await run(process.execPath,['--test',...files],{cwd:state.work});
    await run(process.execPath,['test/web-start.mjs'],{cwd:state.work});
    await run(process.execPath,['test/nhiem-vu.mjs'],{cwd:state.work});
    await run(process.execPath,['test/do-muot.mjs','ultra','20'],{cwd:state.work});
    if(checkOnly){log('Merge, build và chạy thử đạt. Chưa push hoặc deploy. Bản thử: '+state.work);return state;}
    await publishMain(state);
    const updated=await updateLocal(state,log);
    if(updated)await run(process.execPath,['build.mjs'],{cwd:repo});
    await run(process.execPath,['tools/deploy.mjs'],{cwd:state.work});
    // Only remove the worktree created by this run after every step succeeds.
    if(path.dirname(path.resolve(state.work))!==path.resolve(repo,'build')||!path.basename(state.work).startsWith('release-'))throw new Error('Đường dẫn dọn bản thử không hợp lệ.');
    await git(['worktree','remove',state.work],repo);
    await git(['branch','-d',state.branch],repo,[0,1]);
    log('Đã ghép các nhánh vào main, chạy thử và deploy.');return state;
  }catch(error){throw new Error(error.message+'\nGiữ bản thử tại: '+state.work,{cause:error});}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  try{const args=process.argv.slice(2);if(args.some(a=>a!=='--check'))throw new Error('Chỉ hỗ trợ --check.');await release({checkOnly:args.includes('--check')});}
  catch(error){console.error('Đồng bộ dừng: '+error.message);process.exitCode=1;}
}
