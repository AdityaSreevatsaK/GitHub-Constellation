/** Validate untrusted action inputs before collection or workspace writes. */
import {appendFileSync} from 'node:fs';
import {resolveOutput,expectedAssets} from './action-output.mjs';
const username=process.env.INPUT_USERNAME||process.env.GITHUB_REPOSITORY_OWNER;
const design=process.env.INPUT_DESIGN||'comet';
const theme=process.env.INPUT_THEME||'night';
const output=process.env.INPUT_OUTPUT_DIR||'constellation';
const gif=process.env.INPUT_GIF??'true';
const consent=process.env.INPUT_ALLOW_USER_TOKEN??'false';
if(!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(username||'')||username.includes('--'))throw Error('Invalid GitHub username');
expectedAssets(design,theme,gif);
if(!['true','false'].includes(consent))throw Error('Invalid allow-user-token option');
if(!process.env.INPUT_TOKEN?.trim())throw Error('GitHub token is required');
if(process.env.INPUT_TOKEN!==process.env.DEFAULT_TOKEN&&consent!=='true')throw Error('Non-default token requires explicit allow-user-token consent');
const target=resolveOutput(process.env.GITHUB_WORKSPACE||process.cwd(),output);
if(!process.env.GITHUB_OUTPUT)throw Error('This helper runs only in a GitHub Action');
appendFileSync(process.env.GITHUB_OUTPUT,'username='+username+'\ndesign='+design+'\ntheme='+theme+'\ngif='+gif+'\noutput_dir='+target+'\n');
console.log('Validated Constellation output path and render options');
