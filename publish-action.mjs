import {publishOutput} from './action-output.mjs';
publishOutput({workspace:process.env.GITHUB_WORKSPACE,output:process.env.INPUT_OUTPUT_DIR||'constellation',
  source:process.env.STAGED_ASSETS,design:process.env.DESIGN,theme:process.env.THEME,gif:process.env.GIF});
console.log('Published complete staged Constellation assets to the workspace');
