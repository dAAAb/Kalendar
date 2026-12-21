// Codex connector task. No token or raw episode is passed to Vercel.
// Supply the production deployment ID seen when staging. Only publish a checked preview.
async function vercelTask(tools, { cwd, expected, preview, candidate='dist', verifyOnly=false }) {
  const name='guomin-calendar',live=name+'.vercel.app';
  if(!/^dpl_[a-zA-Z0-9]+$/.test(expected)||! /^(?:dist|materials\/sync\/EP\d+_[\w-]{11}\/stage\/dist)$/.test(candidate))throw Error('Invalid release target');
  const cli=async(cmd,max_output_tokens=180000)=>{
    const r=await tools.exec_command({cmd,workdir:cwd,max_output_tokens});
    if(r.exit_code!==0)throw Error('Local package unreadable');
    return r.output.trim();
  };
  // Read identifiers only from this checkout's ignored Vercel project link.
  const {projectId:project,orgId:teamId,projectName}=JSON.parse(await cli('cat .vercel/project.json'));
  if(!/^prj_[A-Za-z0-9]+$/.test(project)||!/^team_[A-Za-z0-9]+$/.test(teamId)||(projectName&&projectName!==name))
    throw Error('Check the local Vercel project link');
  const api=async(op,args)=>{
    const out=await tools['mcp__codex_apps__vercel_'+op]({teamId,...args});
    if(out.isError)throw Error(op+' failed: '+out.content[0].text.slice(0,200));
    const body=JSON.parse(out.content[0].text);
    return body.result||body;
  };
  const get=async id=>{
    const out=await api('get_deployment',{idOrUrl:id}),d=out.deployment||out;
    if((d.projectId||d.project?.id)!==project)throw Error('Unexpected Vercel project');
    return d;
  };
  const list=async id=>(await api('list_deployment_files',{id})).files;
  const files=JSON.parse(await cli('node scripts/files.mjs '+candidate));
  const matches=remote=>remote.length===files.length && files.every(f=>remote.some(r=>r.path==='src/'+f.file&&r.uid===f.sha));
  const current=await get(live),remote=await list(current.id);
  if(matches(remote)&&current.readyState==='READY')return {state:'live',id:current.id,files:files.length,unchanged:true};
  if(current.id!==expected||current.readyState!=='READY')throw Error('Live deployment changed. Reconcile before publishing.');
  if(verifyOnly)throw Error('Public files differ from candidate');
  if(candidate!=='dist'){
    const baseline=JSON.parse(await cli('node scripts/files.mjs'));
    if(baseline.length!==remote.length||!baseline.every(f=>remote.some(r=>r.path==='src/'+f.file&&r.uid===f.sha)))
      throw Error('Live files do not match the local baseline. Check for an intervening edit.');
  }
  if(preview){
    const d=await get(preview);
    if(d.target==='production'||d.readyState!=='READY'||!matches(await list(d.id)))throw Error('Preview failed validation');
  }else{
    const existing=new Set(remote.map(r=>r.uid));
    const pending=files.filter(f=>!existing.has(f.sha)&&existing.add(f.sha));
    await Promise.all(Array.from({length:3},async()=>{
      while(pending.length){
        const {file,size,sha}=pending.shift();
        if(!/^[a-z0-9._/-]+$/i.test(file)||file.includes('..'))throw Error('Unexpected static file');
        let content='';
        for(let n=0;n*720000<size;n++)
          content+=await cli('dd if='+candidate+'/'+file+' bs=720000 count=1 skip='+n+' 2>/dev/null | base64',1400000);
        if(content.length!==4*Math.ceil(size/3))throw Error('Incomplete read of '+file);
        const result=await api('upload_file',{requestBody:content,contentLength:size,xVercelDigest:sha});
        if(!result.uploaded)throw Error('Failed upload: '+file);
      }
    }));
  }
  if((await get(live)).id!==expected)throw Error('Live deployment changed');
  if(candidate!=='dist'){
    const fresh=await cli(`node --input-type=module -e "import {read,taipeiDay} from './scripts/watch.mjs';console.log(read('${candidate}/../release.json').homeDate===taipeiDay())"`);
    if(fresh!=='true')throw Error('A new day has started in Taipei. Rebuild and retest the episode before publishing.');
  }
  const created=await api('create_deployment',{forceNew:'1',requestBody:{project,name,files,projectSettings:{framework:null},...(preview?{target:'production'}:{})}});
  const d=created.deployment||created;
  if(!d.id)throw Error('Deployment creation failed');
  for(let i=0;i<60;i++){
    const status=await get(d.id);
    if(['ERROR','CANCELED'].includes(status.readyState))throw Error('Deployment failed '+d.id);
    if(status.readyState==='READY'&&(!preview||(await get(live)).id===d.id)){
      if(!matches(await list(d.id)))throw Error('Unexpected source files: '+d.id);
      return {state:preview?'live':'preview',id:d.id,files:files.length,url:'https://'+(preview?live:status.url)};
    }
    await new Promise(resolve=>setTimeout(resolve,1500));
  }
  throw Error('Check deployment status: '+d.id);
}
