import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { deploy, validateBuild, verifyProduction, TARGET } from '../tools/deploy.mjs';
const html=Buffer.from('<html>Tây Đô</html>'),npmCli=fileURLToPath(import.meta.url);
const quiet={log(){},npmCli,validate:async()=>html,verify:async()=>{}};

test('Check-only builds and validates without login or publishing',async()=>{
  const calls=[];
  assert.deepEqual(await deploy({...quiet,checkOnly:true,run:async(_,args)=>{calls.push(args);return 0;}}),{published:false});
  assert.deepEqual(calls,[['tools/prepare-online.mjs']]);
});
test('A build or invalid artifact stops before any Vercel command',async()=>{
  let commands=0;
  await assert.rejects(deploy({...quiet,run:async()=>{commands++;throw Error('build failed');}}),/build failed/);
  assert.equal(commands,1);
  commands=0;
  await assert.rejects(deploy({...quiet,run:async()=>{commands++;return 0;},validate:async()=>{throw Error('bad asset');}}),/bad asset/);
  assert.equal(commands,1);
});
test('Logged-out deployment authenticates, checks existing target, publishes then verifies',async()=>{
  const calls=[];
  const run=async(_,args)=>{const at=args.indexOf('vercel');if(at<0){calls.push('build');return 0;}const command=args.slice(at+1);calls.push(command);return command[0]==='whoami'?1:0;};
  await deploy({...quiet,run,verify:async expected=>{assert.equal(expected,html);calls.push('verify');}});
  assert.deepEqual(calls,['build',['whoami'],['login'],['project','inspect',TARGET.project,'--scope',TARGET.scope],['link','--yes','--project',TARGET.project,'--scope',TARGET.scope],['deploy','--prod','--yes','--scope',TARGET.scope],'verify']);
});
test('Missing access/project prevents linking or creating a deployment',async()=>{
  const calls=[];
  await assert.rejects(deploy({...quiet,run:async(_,args)=>{const at=args.indexOf('vercel');if(at<0)return 0;const cmd=args[at+1];calls.push(cmd);if(cmd==='project')throw Error('not found');return 0;}}),/not found/);
  assert.deepEqual(calls,['whoami','project']);
});
test('Artifact checks reject a damaged file before publishing',async()=>{
  const build=path.resolve('build');await mkdir(build,{recursive:true});
  const directory=await mkdtemp(path.join(build,'deploy-test-'));
  try{
    await mkdir(path.join(directory,'public/assets'),{recursive:true});await mkdir(path.join(directory,'api'));
    await writeFile(path.join(directory,'public/index.html'),html);await writeFile(path.join(directory,'api/online.mjs'),'export default {};');
    await writeFile(path.join(directory,'vercel.json'),JSON.stringify({outputDirectory:'public'}));
    const bytes=Buffer.from('test data'),hash=createHash('sha256').update(bytes).digest('hex').slice(0,16);
    for(const name of ['game','worker','city','people'])await writeFile(path.join(directory,`public/assets/${name}-${hash}.bin`),bytes);
    assert.deepEqual(await validateBuild(directory),html);
    await writeFile(path.join(directory,'public/index.html'),html+'<script src="/assets/missing.js"></script>');
    await assert.rejects(validateBuild(directory),/tham chiếu tệp không tồn tại/);
    await writeFile(path.join(directory,'public/index.html'),html);
    await writeFile(path.join(directory,'api/online.mjs'),"import './missing.mjs';");
    await assert.rejects(validateBuild(directory),/ENOENT/);
    await writeFile(path.join(directory,'api/online.mjs'),'export default {};');
    await writeFile(path.join(directory,`public/assets/city-${hash}.bin`),'broken');
    await assert.rejects(validateBuild(directory),/bị thiếu hoặc hỏng/);
  }finally{
    if(path.dirname(path.resolve(directory))!==build||!path.basename(directory).startsWith('deploy-test-'))throw Error('Unexpected cleanup target');
    await rm(directory,{recursive:true});
  }
});
test('Verify waits for the expected build; HTTP 200 with old HTML is insufficient',async()=>{
  let n=0;
  await verifyProduction(html,{wait:async()=>{},fetcher:async url=>{assert.equal(new URL(url).origin,TARGET.url);return new Response(++n===1?'old page':html);}});
  assert.equal(n,2);
  n=0;
  await assert.rejects(verifyProduction(html,{wait:async()=>{},fetcher:async()=>{n++;return new Response('bad',{status:503});}}),/Đã gửi bản deploy nhưng chưa xác minh/);
  assert.equal(n,4);
});
