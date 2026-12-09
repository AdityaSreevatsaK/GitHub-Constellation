/** Dedicated output directories: never write through caller-owned symlinks. */
import {lstatSync,realpathSync,readdirSync,mkdirSync,mkdtempSync,copyFileSync,renameSync,rmSync,constants} from 'node:fs';
import {resolve,relative,isAbsolute,sep,dirname,join} from 'node:path';

const assetName=/^(comet|cartographer|starforge)-(night|paper)(?:-(?:still|animated)\.svg|\.gif)$/;
function stat(path) {
  try { return lstatSync(path); } catch (e) { if(e.code==='ENOENT')return null; throw e; }
}
export function resolveOutput(workspacePath,output) {
  const workspace=realpathSync(workspacePath);
  if(typeof output!=='string'||!output||output.length>180||/[\x00-\x1f\x7f\\:]/.test(output)||isAbsolute(output))throw Error('Invalid output path');
  const parts=output.split('/');
  if(parts.some(p=>!p||p==='.'||p==='..'||p.toLowerCase()==='.git'))throw Error('Unsafe output path');
  const target=resolve(workspace,output),rel=relative(workspace,target);
  if(!rel||rel.startsWith('..'+sep)||rel==='..'||isAbsolute(rel))throw Error('Output must be inside workspace');
  let prefix=workspace;
  for(const part of parts){
    prefix=resolve(prefix,part);
    const entry=stat(prefix);
    if(entry&&(entry.isSymbolicLink()||!entry.isDirectory()))throw Error('Output path must contain only real directories');
  }
  if(stat(target)){
    for(const name of readdirSync(target)){
      const entry=stat(join(target,name));
      if(!assetName.test(name)||!entry?.isFile()||entry.isSymbolicLink())throw Error('Output directory must contain only regular Constellation assets');
    }
  }
  return target;
}
export function expectedAssets(design,theme,gif){
  if(!['all','comet','cartographer','starforge'].includes(design)||!['both','night','paper'].includes(theme)||!['true','false'].includes(gif))throw Error('Invalid render options');
  const names=[];
  for(const d of design==='all'?['comet','cartographer','starforge']:[design])
    for(const t of theme==='both'?['night','paper']:[theme]){
      names.push(d+'-'+t+'-still.svg',d+'-'+t+'-animated.svg');
      if(gif==='true')names.push(d+'-'+t+'.gif');
    }
  return names.sort();
}
export function publishOutput({workspace,output,source,design,theme,gif}){
  let target=resolveOutput(workspace,output);
  const expected=expectedAssets(design,theme,gif);
  const sourceStat=stat(source);
  if(!sourceStat?.isDirectory()||sourceStat.isSymbolicLink())throw Error('Invalid staged output');
  const names=readdirSync(source).sort();
  if(names.length!==expected.length||names.some((name,i)=>name!==expected[i]))throw Error('Incomplete or unexpected staged output');
  for(const name of names){
    const entry=stat(join(source,name));
    if(!entry?.isFile()||entry.isSymbolicLink()||entry.size===0)throw Error('Invalid staged asset');
  }
  mkdirSync(dirname(target),{recursive:true});
  target=resolveOutput(workspace,output);
  const transaction=mkdtempSync(join(dirname(target),'.constellation-publish-'));
  const fresh=join(transaction,'new'),backup=join(transaction,'old');
  let backedUp=false,retainBackup=false;
  try{
    mkdirSync(fresh);
    for(const name of expected)copyFileSync(join(source,name),join(fresh,name),constants.COPYFILE_EXCL);
    target=resolveOutput(workspace,output);
    if(stat(target)){renameSync(target,backup);backedUp=true;}
    try{renameSync(fresh,target);}
    catch(error){
      if(backedUp){
        try{renameSync(backup,target);backedUp=false;}
        catch{retainBackup=true;throw Error('Output replacement failed; previous assets retained at '+backup);}
      }
      throw error;
    }
  }finally{if(!retainBackup)rmSync(transaction,{recursive:true,force:true});}
}
