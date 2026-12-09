import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,mkdirSync,symlinkSync,rmSync,writeFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

import {publishOutput} from '../action-output.mjs';

function run(input,prepare=()=>{}){
  const root=mkdtempSync(join(tmpdir(),'constellation-action-'));
  const out=join(root,'output.txt');
  try{
    mkdirSync(join(root,'assets'));prepare(root);
    const env={...process.env,GITHUB_WORKSPACE:root,GITHUB_OUTPUT:out,
      GITHUB_REPOSITORY_OWNER:'Account123',INPUT_USERNAME:'Account123',
      INPUT_DESIGN:'comet',INPUT_THEME:'night',INPUT_OUTPUT_DIR:'assets/constellation',INPUT_TOKEN:'repo-token',DEFAULT_TOKEN:'repo-token',...input};
    const result=spawnSync(process.execPath,[fileURLToPath(new URL('../validate-action.mjs',import.meta.url))],{env,encoding:'utf8'});
    return {status:result.status,stderr:result.stderr,
      output:result.status===0?readFileSync(out,'utf8'):''};
  }finally{rmSync(root,{recursive:true,force:true});}
}

test('valid action config emits only safe validated output values',()=>{
  const r=run({});
  assert.equal(r.status,0,r.stderr);
  assert.match(r.output,/username=Account123/);
  assert.match(r.output,/design=comet/);
  assert.match(r.output,/theme=night/);
});
test('unsafe destinations and source options fail before any files are generated',()=>{
  for(const options of [
    {INPUT_USERNAME:'evil/owner'},
    {INPUT_USERNAME:'ab--cd'},
    {INPUT_DESIGN:'random'},
    {INPUT_THEME:'green'},
    {INPUT_OUTPUT_DIR:'../secret'},
    {INPUT_OUTPUT_DIR:'/etc/passwd'},
    {INPUT_OUTPUT_DIR:'assets/../../foo'},
    {INPUT_OUTPUT_DIR:'.git/config'},
    {INPUT_OUTPUT_DIR:'assets\\bad'},
    {INPUT_OUTPUT_DIR:'out\nbad'},
  ]){const r=run(options);assert.notEqual(r.status,0,JSON.stringify(options));}
});

test('reject unsafe paths, GIF options and non-default tokens without consent',()=>{
  for(const input of [{INPUT_GIF:'yes'},{INPUT_ALLOW_USER_TOKEN:'yes'},{INPUT_TOKEN:'private-token'},{INPUT_TOKEN:''},{INPUT_OUTPUT_DIR:'assets/.GIT'},{INPUT_OUTPUT_DIR:'assets/foo\rbar'}])assert.notEqual(run(input).status,0);
  assert.equal(run({INPUT_TOKEN:'private-token',INPUT_ALLOW_USER_TOKEN:'true'}).status,0);
  for(const prepare of [
    root=>symlinkSync(join(root,'missing'),join(root,'assets','constellation')),
    root=>{mkdirSync(join(root,'assets','constellation'));symlinkSync(join(root,'missing'),join(root,'assets','constellation','comet-night.gif'));},
    root=>{mkdirSync(join(root,'assets','constellation'));writeFileSync(join(root,'assets','constellation','README.md'),'unrelated');},
    root=>writeFileSync(join(root,'assets','constellation'),'not a directory'),
  ])assert.notEqual(run({},prepare).status,0);
});
test('complete staged output replaces dedicated assets and incomplete generation preserves previous files',()=>{
  const root=mkdtempSync(join(tmpdir(),'constellation-publish-test-'));
  try{
    const source=join(root,'stage'),out=join(root,'out');mkdirSync(source);mkdirSync(out);
    writeFileSync(join(out,'comet-night.gif'),'previous');
    const options={workspace:root,output:'out',source,design:'comet',theme:'night',gif:'false'};
    writeFileSync(join(source,'comet-night-still.svg'),'new still');
    assert.throws(()=>publishOutput(options),/Incomplete/);
    assert.equal(readFileSync(join(out,'comet-night.gif'),'utf8'),'previous');
    writeFileSync(join(source,'comet-night-animated.svg'),'new animated');
    publishOutput(options);
    assert.deepEqual(readdirSync(out).sort(),['comet-night-animated.svg','comet-night-still.svg']);
    assert.equal(readFileSync(join(out,'comet-night-still.svg'),'utf8'),'new still');
  }finally{rmSync(root,{recursive:true,force:true});}
});
