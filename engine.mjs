/** GitHub-first Constellation v3. Pure offline calendar model and SVG artwork. */
export function constellationEngine() {
  const WIDTH=1200, HEIGHT=390, COLS=53, ROWS=7;
  const X=156, Y=144, STEP=18.55, VSTEP=19.4, CELL=13.6, LOOP=16;
  const kinds=new Set(['commit','pr_opened','pr_merged','issue_opened','release']);
  const themes={
    night:{bg:'#080f23',bg2:'#122640',text:'#f2f6ff',muted:'#a7b9d2',line:'#49617e',tile:'#182a43',tileBorder:'#39516d',future:'#111b30',accent:'#a3e9e4',sub:'#cbd7e9',flame:'#f3bd81',nova:{gold:'#ffc531',core:'#fffbe8',rim:'#ff8f1f',ink:'#142943'},levels:['#448b9c','#4eacc6','#70cfd1','#c7f7e5'],ink:'#142943',comet:{glow:'#ffc857',core:'#fff3cc',rim:'#ffbe4d'},paper:false},
    paper:{bg:'#f9f6eb',bg2:'#e6eee7',text:'#20394b',muted:'#627986',line:'#a0b5b6',tile:'#e2e9e0',tileBorder:'#a9beb9',future:'#f0f0e7',accent:'#087e83',sub:'#3e666c',flame:'#b56a38',nova:{gold:'#ffb01f',core:'#fff8df',rim:'#c73d00',ink:'#3a1500'},levels:['#9ac5c1','#64adaa','#278d94','#12636f'],ink:'#f9f6eb',comet:{glow:'#ff5a1f',core:'#fff1d6',rim:'#d43a00'},paper:true}
  };
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const validName=(v,where)=>{if(typeof v!=='string'||!v.trim()||v.length>180)throw Error('Invalid '+where);return v.trim();};
  const validURL=v=>{if(typeof v!=='string'||v.length>500)throw Error('Invalid URL');let u;try{u=new URL(v);}catch{throw Error('Invalid URL');}if(u.protocol!=='https:'||u.hostname!=='github.com'||u.username||u.password||u.port)throw Error('Only public GitHub URLs supported');return v;};
  const utcMillis=v=>{if(typeof v!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|\+00:00)$/.test(v))throw Error('UTC timestamp required');const t=Date.parse(v);if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==v.slice(0,10))throw Error('Invalid timestamp');return t;};
  const iso=t=>new Date(t).toISOString().slice(0,10);
  const DAY=86400000;
  // A supernova is a day with at least half of the best day's count, and never fewer than NOVA_MIN.
  const NOVA_MIN=10, NOVA_SHARE=.5, NOVA_LIMIT=5;
  /** Highest counts first; equal counts put the earlier date first. */
  function findSupernovae(active) {
    const best=active.reduce((top,day)=>Math.max(top,day.units),0),floor=Math.max(NOVA_MIN,best*NOVA_SHARE);
    return active.filter(day=>day.units>=floor).sort((a,b)=>b.units-a.units||a.index-b.index).slice(0,NOVA_LIMIT);
  }

  /** A separate, validated contract for the official contribution calendar. No fake events. */
  function parseOfficial(snapshot) {
    if(!snapshot||snapshot.schema_version!=='2-official-calendar'||snapshot.source!=='github_contribution_calendar'||snapshot.visibility!=='api_visible')throw Error('Official calendar source required');
    const login=validName(snapshot.user?.login,'user.login');
    if(!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(login)||login.includes('--'))throw Error('Invalid GitHub login');
    if(snapshot.user.url!=='https://github.com/'+login)throw Error('Official profile URL mismatch');
    const dateValue=v=>{if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v))throw Error('Invalid official date');const ms=Date.parse(v+'T00:00:00Z');if(!Number.isFinite(ms)||iso(ms)!==v)throw Error('Invalid official date');return ms;};
    const generated=dateValue(snapshot.as_of);
    if(!Number.isFinite(Date.parse(snapshot.fetched_at))||typeof snapshot.fetched_at!=='string')throw Error('Invalid official collection timestamp');
    const start=generated-(52*7+new Date(generated).getUTCDay())*DAY;
    if(snapshot.window?.from!==iso(start)||snapshot.window?.to!==snapshot.as_of)throw Error('Official calendar range mismatch');
    if(!Array.isArray(snapshot.calendar_days)||snapshot.calendar_days.length!==(generated-start)/DAY+1)throw Error('Incomplete official calendar');
    const levels={NONE:0,FIRST_QUARTILE:1,SECOND_QUARTILE:2,THIRD_QUARTILE:3,FOURTH_QUARTILE:4};
    const byDate=new Map();
    for(let i=0;i<snapshot.calendar_days.length;i++){
      const d=snapshot.calendar_days[i],date=iso(start+i*DAY);
      if(!d||d.date!==date||!Number.isSafeInteger(d.contribution_count)||d.contribution_count<0||d.contribution_count>1e6||!Object.prototype.hasOwnProperty.call(levels,d.contribution_level))throw Error('Invalid official day or incomplete ordered coverage');
      if((d.contribution_count===0)!==(d.contribution_level==='NONE'))throw Error('Official count/level mismatch');
      byDate.set(date,d);
    }
    const cells=[];
    for(let i=0;i<COLS*ROWS;i++){
      const date=iso(start+i*DAY),d=byDate.get(date),units=d?.contribution_count??0,level=d?levels[d.contribution_level]:0;
      cells.push({date,index:i,col:Math.floor(i/7),row:i%7,units,level,
        future:start+i*DAY>generated,events:[],active:units>0,
        x:X+Math.floor(i/7)*STEP,y:Y+(i%7)*VSTEP});
    }
    const active=cells.filter(d=>d.active),streaks=[];let current=[];
    for(const day of active){if(current.length&&day.index!==current.at(-1).index+1){if(current.length>1)streaks.push(current);current=[];}current.push(day);}
    if(current.length>1)streaks.push(current);
    const totalUnits=active.reduce((sum,d)=>sum+d.units,0);
    if(!Number.isSafeInteger(snapshot.displayed_contributions)||snapshot.displayed_contributions!==totalUnits)throw Error('Official displayed total mismatch');
    return {login,source:snapshot.source,metric:'official',generated:iso(generated),start:iso(start),
      end:iso(start+(COLS*ROWS-1)*DAY),cells,active,streaks,supernovae:findSupernovae(active),events:[],visibleEvents:[],totalUnits};
  }

  function parse(snapshot) {
    if(snapshot?.schema_version==='2-official-calendar')return parseOfficial(snapshot);
    if(!snapshot||typeof snapshot!=='object'||Array.isArray(snapshot)||snapshot.schema_version!=='1'||!['demo','github'].includes(snapshot.source))throw Error('Contract-v1 demo/github snapshot required');
    const generated=utcMillis(snapshot.generated_at);
    if(!snapshot.user||typeof snapshot.user!=='object')throw Error('Missing user');
    const login=validName(snapshot.user.login,'user.login');validURL(snapshot.user.url);
    if(!Array.isArray(snapshot.repositories)||snapshot.repositories.length>500||!Array.isArray(snapshot.activity)||snapshot.activity.length>10000)throw Error('Invalid snapshot arrays');
    const repos=new Map();
    for(const item of snapshot.repositories){if(!item||typeof item!=='object')throw Error('Invalid repository');const name=validName(item.full_name,'repository.full_name');if(!/^[^/]+\/[^/]+$/.test(name)||repos.has(name))throw Error('Duplicate or invalid repository');validURL(item.url);if(item.stars!==undefined&&(!Number.isInteger(item.stars)||item.stars<0||item.stars>1e8))throw Error('Invalid repository stars');repos.set(name,{name:validName(item.name??name.split('/')[1],'repository.name'),url:item.url,language:item.language??'Unspecified'});}
    const seen=new Set(),events=[];
    for(const entry of snapshot.activity){if(!entry||typeof entry!=='object')throw Error('Invalid event');const id=validName(entry.id,'event.id');if(seen.has(id))continue;const date=utcMillis(entry.occurred_at);const repo=validName(entry.repo_full_name,'event.repo_full_name');if(date>generated||!kinds.has(entry.kind)||!repos.has(repo)||!Number.isInteger(entry.count)||entry.count<1||entry.count>1e6)throw Error('Invalid event');validURL(entry.url);seen.add(id);events.push({id,when:date,date:iso(date),repo,kind:entry.kind,count:entry.count,url:entry.url});}
    events.sort((a,b)=>a.when-b.when||a.id.localeCompare(b.id));
    const generatedDay=Date.parse(iso(generated)+'T00:00:00Z');
    const sunday=generatedDay-new Date(generatedDay).getUTCDay()*DAY;
    const start=sunday-52*7*DAY;
    const grouped=new Map();
    for(const event of events){const stamp=Date.parse(event.date+'T00:00:00Z');if(stamp>=start&&stamp<=generatedDay){if(!grouped.has(event.date))grouped.set(event.date,[]);grouped.get(event.date).push(event);}}
    const cells=[];
    for(let i=0;i<COLS*ROWS;i++){
      const date=iso(start+i*DAY),dayEvents=grouped.get(date)||[];
      const units=dayEvents.reduce((sum,event)=>sum+event.count,0);
      cells.push({date,index:i,col:Math.floor(i/7),row:i%7,units,level:units===0?0:units===1?1:units<=3?2:units<=6?3:4,future:start+i*DAY>generatedDay,events:dayEvents,active:dayEvents.length>0,x:X+Math.floor(i/7)*STEP,y:Y+(i%7)*VSTEP});
    }
    const active=cells.filter(day=>day.active),streaks=[];let current=[];
    for(const day of active){if(current.length&&day.index!==current.at(-1).index+1){if(current.length>1)streaks.push(current);current=[];}current.push(day);}
    if(current.length>1)streaks.push(current);
    return {login,source:snapshot.source,generated:iso(generated),start:iso(start),end:iso(start+(COLS*ROWS-1)*DAY),cells,active,streaks,supernovae:findSupernovae(active),events,visibleEvents:active.flatMap(d=>d.events),totalUnits:active.reduce((sum,d)=>sum+d.units,0)};
  }
  const n=v=>Number(v).toFixed(1).replace(/\.0$/,'');
  function starPath(cx,cy,r,points=4){let path='';for(let i=0;i<points*2;i++){const a=Math.PI*i/points-Math.PI/2,rad=i%2?r*.33:r;path+=(i?' L':'M')+n(cx+Math.cos(a)*rad)+' '+n(cy+Math.sin(a)*rad);}return path+' Z';}
  const pos=d=>({x:d.x+CELL/2,y:d.y+CELL/2});
  /** Star radius from the real count on a logarithmic scale: 1 gives 4.2, 191 gives 6.3. */
  const starSize=units=>Math.min(7.2,3.9+.32*Math.log2(1+units));
  // Settled supernova stars stay inside one 18.55 by 19.4 slot, so vertical neighbours never overlap.
  const novaSize=units=>Math.min(9.7,starSize(units)+2.6);
  // Comet choreography, in seconds. DAY_* bound the time spent on one date: 0.34s keeps
  // the wave of cell ripples under three per second for each comet.
  const FIRST=.2, SPAN=15.7, TAIL_DAYS=4, DRAIN_DAYS=2.5, DAY_MIN=.34, DAY_MAX=.4, OVERLAP=2.5, FLIGHT_WEEKS=4;
  /** Split runs into flights of week segments and spread them so that comets overlap across the loop. */
  function scheduleFlights(streaks) {
    const flights=[];
    for(const run of streaks){
      const weeks=[];
      for(const day of run){if(weeks.length&&weeks.at(-1)[0].col===day.col)weeks.at(-1).push(day);else weeks.push([day]);}
      for(let i=0;i<weeks.length;i+=FLIGHT_WEEKS)flights.push({weeks:weeks.slice(i,i+FLIGHT_WEEKS)});
    }
    if(!flights.length)return flights;
    // Alternate between the older and newer half so that simultaneous comets are far apart.
    const half=Math.ceil(flights.length/2),order=flights.map((_,i)=>flights[i%2?half+(i-1)/2:i/2]);
    for(const f of order){const days=f.weeks.flat().length;f.tail=Math.min(TAIL_DAYS,days);f.beats=days-1+DRAIN_DAYS;f.moving=days-f.weeks.length||1;}
    const beats=order.reduce((sum,f)=>sum+f.beats,0);
    const step=Math.min(DAY_MAX,Math.max(DAY_MIN,OVERLAP*SPAN/beats));
    // Space starts by head travel alone (not week wraps or tail drain) so that dense data always has a head in motion.
    const last=order.at(-1),lead=order.reduce((sum,f)=>sum+f.moving,0)-last.moving,spread=lead?(SPAN-last.beats*step)/lead:0;
    let before=0;
    for(const f of order){f.step=step;f.start=FIRST+Math.min(before*spread,SPAN-f.beats*step);before+=f.moving;}
    return order;
  }
  /** The second at which a comet head is centred on each date of its flight. */
  function cometArrivals(flights) {
    const arrivals=new Map();
    for(const {weeks,start,step} of flights)weeks.flat().forEach((day,i)=>arrivals.set(day.date,start+i*step));
    return arrivals;
  }
  /** Animated comets: a clipped tapering tail, a glowing head and one ripple per date reached. */
  function cometLayer(flights,p) {
    if(!flights.length)return '';
    const key=t=>(t/LOOP).toFixed(4),timing='dur="16s" repeatCount="indefinite"';
    const fade=(from,full,hold,to)=>`<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;${key(from)};${key(full)};${key(hold)};${key(to)};1" ${timing}/>`;
    const travel=(x,y0,y1,t0,t1)=>`<animateMotion path="M${n(x)} ${n(y0)} V${n(y1)}" ${timing} calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;${key(t0)};${key(t1)};1"/>`;
    const clips=[],tails=[],ripples=[],heads=[];
    for(const {weeks,start,step,tail} of flights){
      let t=start;
      for(const [w,days] of weeks.entries()){
        // At a week wrap the comet leaves through the Saturday slot and re-enters through the Sunday slot.
        const lead=w>0?.5:0,exit=w<weeks.length-1?.5:0;
        const a=pos(days[0]),b=pos(days.at(-1)),arrive=t+(days.length-1)*step,begin=t-lead*step,end=arrive+exit*step,top=a.y-lead*VSTEP,id='comet-'+days[0].date;
        // Each week is its own path, so nothing is ever drawn between a Saturday and the next Sunday.
        if(days.length>1){
          clips.push(`<clipPath id="${id}"><rect x="${n(days[0].x)}" y="${n(days[0].y)}" width="${CELL}" height="${n(b.y-a.y+CELL)}" rx="3.1"/></clipPath>`);
          tails.push(`<g clip-path="url(#${id})"><path d="M-6.8 0A6.8 6.8 0 0 0 6.8 0L1.2 ${n(-tail*VSTEP)}H-1.2Z" fill="url(#comet-tail)" opacity="0">${travel(a.x,top,b.y+DRAIN_DAYS*VSTEP,begin,arrive+DRAIN_DAYS*step)}${fade(begin-.15,begin,arrive,arrive+DRAIN_DAYS*step)}</path></g>`);
          heads.push(`<use href="#comet-head" opacity="0">${travel(a.x,top,b.y+exit*VSTEP,begin,end)}${fade(begin-.15,begin,end,end+.2)}</use>`);
        }else heads.push(`<use href="#comet-head" data-wrap-pulse="${days[0].date}" x="${n(a.x)}" y="${n(a.y)}" opacity="0">${fade(t-.15,t,t+.1,t+.4)}</use>`);
        for(const day of days){const {x,y}=pos(day);
          ripples.push(`<circle cx="${n(x)}" cy="${n(y)}" r="7" opacity="0"><animate attributeName="r" values="7;7;14;14" keyTimes="0;${key(t)};${key(t+.75)};1" ${timing}/><animate attributeName="opacity" values="0;0;.85;0;0" keyTimes="0;${key(t)};${key(t+.2)};${key(t+.75)};1" ${timing}/></circle>`);
          t+=step;
        }
      }
    }
    return `<defs><linearGradient id="comet-tail" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${p.comet.glow}" stop-opacity="0"/><stop offset=".4" stop-color="${p.comet.rim}" stop-opacity=".7"/><stop offset="1" stop-color="${p.comet.rim}"/></linearGradient><radialGradient id="comet-glow"><stop offset=".3" stop-color="${p.comet.glow}" stop-opacity=".85"/><stop offset="1" stop-color="${p.comet.glow}" stop-opacity="0"/></radialGradient><g id="comet-head"><circle r="18" fill="url(#comet-glow)"/><circle r="6.2" fill="${p.comet.core}" stroke="${p.comet.rim}" stroke-width="2.4"/></g>${clips.join('')}</defs>`
      +`<g class="shoot" pointer-events="none">${tails.join('')}<g fill="none" stroke="${p.comet.rim}" stroke-width="1.8">${ripples.join('')}</g>${heads.join('')}</g>`;
  }
  // Supernova effects. All of them are decoration: they start on the day's own star and fade out completely.
  const NOVA_GAP=.3, NOVA_END=15.9;
  // The cartographer's beam crosses one week column in SCAN_WEEK seconds, starting at SCAN_START. It leans back
  // by one column over the seven rows, so it meets every date in true chronological order.
  const SCAN_START=.2, SCAN_WEEK=.245, SCAN_END=SCAN_START+COLS*SCAN_WEEK, LATTICE_MID=Y+3*VSTEP+CELL/2, LEAN=STEP/7/VSTEP;
  const scanMoment=day=>SCAN_START+(day.index+.5)/7*SCAN_WEEK;
  const scanX=(seconds,y=LATTICE_MID)=>X+CELL/2+STEP*((seconds-SCAN_START)/SCAN_WEEK-.5)-(y-LATTICE_MID)*LEAN;
  // Starforge: at most FORGE_CAP ordinary sparks, each FORGE_FLIGHT seconds in the air, launched over FORGE_SEND
  // seconds in volleys. FORGE_BEAT keeps the forge's pulse at two per second.
  const FORGE_CAP=130, FORGE_FLIGHT=1.6, FORGE_SEND=12, FORGE_BEAT=.5;
  /** Animate one attribute through [seconds, value] stops, holding the first and last values for the rest of the loop. */
  function track(attribute,stops) {
    let last=0;
    const keys=stops.map(([seconds])=>(last=Math.min(9999,Math.max(last+1,Math.round(seconds/LOOP*1e4))))/1e4);
    const values=[stops[0][1],...stops.map(stop=>stop[1]),stops.at(-1)[1]].join(';');
    const element=attribute==='scale'||attribute==='rotate'?`<animateTransform attributeName="transform" type="${attribute}"`:`<animate attributeName="${attribute}"`;
    return `${element} values="${values}" keyTimes="0;${keys.join(';')};1" dur="16s" repeatCount="indefinite"/>`;
  }
  /** Light rays: four long spikes on the axes and four shorter ones between them. */
  function raysPath(cx,cy,long,short,waist) {
    let path='';
    for(let i=0;i<16;i++){const a=Math.PI*i/8-Math.PI/2,r=i%2?waist:i%4?short:long;path+=(i?'L':'M')+n(cx+Math.cos(a)*r)+' '+n(cy+Math.sin(a)*r);}
    return path+'Z';
  }
  /** Landing moments in date order. Bursts on neighbouring dates stay NOVA_GAP apart so they read one by one. */
  function spaceBursts(days,moment) {
    const bursts=new Map();let previous=-1;
    for(const day of days){previous=Math.max(moment(day),previous+NOVA_GAP);bursts.set(day.date,previous);}
    return bursts;
  }
  /** Pick `cap` days at even steps through the list, always including the first and the last. */
  function spreadPick(days,cap) {
    return days.length<=cap?days:Array.from({length:cap},(_,i)=>days[Math.round(i*(days.length-1)/(cap-1))]);
  }
  /** Each month tab lights as the beam enters the month and stays lit until the next one takes over. */
  function monthTabs(monthLabels,p) {
    const lit=monthLabels.map(item=>scanMoment({index:item.c*7}));
    return monthLabels.map((item,i)=>{
      const until=lit[i+1]??SCAN_END+.6,x=X+item.c*STEP;
      return `<g class="shoot" opacity="0" pointer-events="none"><rect x="${n(x-5)}" y="114.6" width="${10+item.text.length*7}" height="14" rx="4" fill="${p.accent}"/><text x="${n(x)}" y="125" font-size="9.6" font-weight="800" letter-spacing=".8" fill="${p.ink}">${item.text}</text>${track('opacity',[[lit[i]-.08,0],[lit[i],1],[until,1],[until+.25,0]])}</g>`;
    }).join('');
  }
  /** The survey: scan beam and one ping per ordinary date. */
  function surveyLayer(model,novas,p) {
    const light=p.paper?p.accent:'#eafffb',parts=[];
    parts.push(`<defs><clipPath id="survey-area"><rect x="147" y="126" width="1001" height="162"/></clipPath><linearGradient id="survey-wake"><stop stop-color="${p.accent}" stop-opacity="0"/><stop offset="1" stop-color="${p.accent}" stop-opacity="${p.paper?'.42':'.5'}"/></linearGradient><radialGradient id="ping-glow"><stop stop-color="${p.comet.core}"/><stop offset=".5" stop-color="${p.comet.glow}" stop-opacity=".85"/><stop offset="1" stop-color="${p.comet.glow}" stop-opacity=".1"/></radialGradient><g id="ping"><circle r="10" fill="url(#ping-glow)"/><circle r="10" fill="none" stroke="${p.comet.rim}" stroke-width="2.2"/></g></defs>`);
    const sweep=`<animateTransform attributeName="transform" type="translate" values="${[0,SCAN_START,SCAN_END,LOOP].map(t=>n(scanX(Math.min(SCAN_END,Math.max(SCAN_START,t))))+' '+n(LATTICE_MID)).join(';')}" keyTimes="0;${(SCAN_START/LOOP).toFixed(4)};${(SCAN_END/LOOP).toFixed(4)};1" dur="16s" repeatCount="indefinite"/>`;
    parts.push(`<g class="beam" pointer-events="none" clip-path="url(#survey-area)"><g>${sweep}<g transform="skewX(${(-Math.atan(LEAN)*180/Math.PI).toFixed(2)})"><rect x="-110" y="-77" width="110" height="153" fill="url(#survey-wake)"/><path d="M0 -77V76" stroke="${p.accent}" stroke-opacity=".45" stroke-width="10"/><path d="M0 -80V79" stroke="${light}" stroke-width="3"/></g></g>${track('opacity',[[SCAN_START-.15,0],[SCAN_START,1],[SCAN_END,1],[SCAN_END+.4,0]])}</g>`);
    const pings=model.active.filter(day=>!novas.has(day.date)).map(day=>{
      const {x,y}=pos(day),at=scanMoment(day),reach=Math.min(2,1.3+.08*Math.log2(1+day.units));
      return `<g transform="translate(${n(x)} ${n(y)})"><use href="#ping" opacity="0">${track('scale',[[at,.4],[at+.2,1.1],[at+1,n(reach*10)/10]])}${track('opacity',[[at,0],[at+.03,1],[at+.4,.9],[at+1,0]])}</use></g>`;
    });
    parts.push(`<g class="shoot" pointer-events="none">${pings.join('')}</g>`);
    return parts.join('');
  }
  /** Where the telescope looks: up and down the moving beam, and straight at each supernova as it bursts. */
  function telescopeAim(bursts,novaDays) {
    const aims=novaDays.map(day=>({t:bursts.get(day.date),...pos(day)}));
    for(let i=0,t=SCAN_START;t<SCAN_END-.4;i++,t+=1.3)if(aims.every(aim=>Math.abs(aim.t-t)>.6)){const y=LATTICE_MID+(i%2?3:-3)*VSTEP;aims.push({t,x:scanX(t,y),y});}
    return aims.sort((a,b)=>a.t-b.t);
  }
  function telescope(p,aims) {
    let sight='',turn='';
    if(aims){
      const first=aims[0],last=aims.at(-1),light=p.paper?p.accent:'#eafffb',stops=[];
      // The tube rests at 44 degrees above the horizon, so turns are measured from there.
      const degrees=(x,y)=>n(Math.atan2(y-196,x-71)*180/Math.PI+44)+' 37 31';
      for(let i=0;i<aims.length;i++){
        const a=aims[i],b=aims[i+1];stops.push([a.t,degrees(a.x,a.y)]);
        if(b)for(const f of [.25,.5,.75])stops.push([a.t+f*(b.t-a.t),degrees(a.x+f*(b.x-a.x),a.y+f*(b.y-a.y))]);
      }
      stops.push([last.t+.5,degrees(last.x,last.y)],[LOOP-.1,degrees(first.x,first.y)]);
      turn=track('rotate',stops);
      const follow=['x','y'].map(axis=>track(axis+'2',aims.map(aim=>[aim.t,n(aim[axis])]))).join('');
      const spot=['x','y'].map(axis=>track('c'+axis,aims.map(aim=>[aim.t,n(aim[axis])]))).join('');
      const show=track('opacity',[[first.t-.15,0],[first.t,1],[last.t+.3,1],[last.t+.8,0]]);
      const line=(width,opacity)=>`<line x1="71" y1="196" x2="${n(first.x)}" y2="${n(first.y)}" stroke="${light}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linecap="round">${follow}</line>`;
      sight=`<g class="shoot" pointer-events="none" opacity="0">${line(9,'.2')}${line(1.8,'.85')}<circle cx="${n(first.x)}" cy="${n(first.y)}" r="8" fill="${light}" fill-opacity=".3" stroke="${light}" stroke-width="2">${spot}</circle>${show}</g>`;
    }
    return sight+`<g transform="translate(34 165)" stroke="${p.sub}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M37 38 L19 72 M37 38 L55 72 M19 72 H55"/><path d="M6 76 H68" stroke-opacity=".45"/><g class="aim">${turn}<path d="M12 34 L43 4 L58 20 L27 50 Z" fill="${p.paper?'#d6e6dc':'#203d59'}"/><path d="M7 30 L17 40 M55 13 L65 23" stroke-width="5"/></g><circle cx="37" cy="31" r="7" fill="${p.flame}" stroke="${p.flame}"/><circle cx="37" cy="31" r="2.4" fill="${p.text}"/></g>`;
  }
  /** One flight per picked date, in date order: `launch` and `land` in seconds, and the arc between them. */
  function forgeFlights(model,novas) {
    const picked=[...spreadPick(model.active.filter(day=>!novas.has(day.date)),FORGE_CAP),...model.supernovae].sort((a,b)=>a.index-b.index);
    const step=Math.min(1.2,FORGE_SEND/Math.max(1,picked.length));
    return picked.map((day,j)=>{
      // Sparks leave in the first half of each beat, so the forge visibly fires in volleys.
      const due=j*step,beat=Math.floor(due/FORGE_BEAT+1e-6)*FORGE_BEAT,launch=.05+beat+(due-beat)*.5;
      const {x,y}=pos(day),lift=50+(x-64)*(.08+(j*5%7)*.022);
      return {day,beat,launch,land:launch+FORGE_FLIGHT,path:`M64 230Q${n((64+x)/2)} ${n(Math.min(230,y)-lift)} ${n(x)} ${n(y)}`};
    });
  }
  /** Ordinary and supernova sparks in flight, their landing flashes and the forge's pulse. */
  function forgeLayer(flights,bursts,p) {
    if(!flights.length)return '';
    const {glow,core,rim}=p.comet,sparks=[],flashes=[];
    for(const {day,launch,land,path} of flights){
      const burst=bursts.get(day.date),end=burst??land,start=burst===undefined?launch:Math.max(.05,burst-1.35);
      sparks.push(`<use href="#${burst===undefined?'spark':'nova-spark'}" data-target="${day.date}" opacity="0"><animateMotion path="${path}" rotate="auto" dur="16s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;${(start/LOOP).toFixed(4)};${(end/LOOP).toFixed(4)};1"/>${track('opacity',[[start,0],[start+.08,1],[end,1],[end+.05,0]])}</use>`);
      if(burst!==undefined)continue;
      const {x,y}=pos(day);
      flashes.push(`<g transform="translate(${n(x)} ${n(y)})"><use href="#landing" transform="scale(0)">${track('scale',[[land-.05,0],[land+.08,n(Math.min(1.6,.9+.07*Math.log2(1+day.units)))],[land+.6,0]])}</use></g>`);
    }
    const beats=[...new Set(flights.map(flight=>flight.beat))],pulse=beats.flatMap(beat=>[[beat+.02,17],[beat+.1,34],[beat+.45,17]]);
    return `<defs><radialGradient id="spark-glow"><stop stop-color="${core}"/><stop offset=".35" stop-color="${glow}" stop-opacity=".8"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient><linearGradient id="spark-tail"><stop stop-color="${rim}" stop-opacity="0"/><stop offset="1" stop-color="${rim}"/></linearGradient><g id="spark"><circle r="10" fill="url(#spark-glow)"/><path d="M0 -3.8L-34 0L0 3.8Z" fill="url(#spark-tail)"/><circle r="4.2" fill="${core}" stroke="${rim}" stroke-width="1.6"/></g><g id="landing"><circle r="12" fill="url(#spark-glow)"/><path d="${raysPath(0,0,15,7,2.6)}" fill="${core}" stroke="${rim}" stroke-width=".9"/></g></defs>`
      +`<g class="shoot" pointer-events="none"><circle cx="64" cy="230" r="17" fill="url(#spark-glow)">${track('r',pulse)}</circle>${flashes.join('')}${sparks.join('')}</g>`;
  }
  function novaDefs(design,p,animated) {
    const {gold,core,rim}=p.nova;
    const parts=[`<radialGradient id="nova-halo"><stop stop-color="${gold}" stop-opacity=".9"/><stop offset=".45" stop-color="${gold}" stop-opacity=".45"/><stop offset="1" stop-color="${rim}" stop-opacity="0"/></radialGradient>`];
    if(animated)parts.push(`<radialGradient id="nova-flash"><stop stop-color="${core}"/><stop offset=".22" stop-color="${core}"/><stop offset=".45" stop-color="${gold}" stop-opacity=".9"/><stop offset="1" stop-color="${rim}" stop-opacity="0"/></radialGradient>`);
    if(animated&&design==='comet')parts.push(`<path id="nova-rays" d="${raysPath(0,0,62,30,4.4)}"/>`);
    if(animated&&design==='cartographer')parts.push(`<linearGradient id="nova-sight"><stop stop-color="${gold}" stop-opacity=".15"/><stop offset="1" stop-color="${gold}" stop-opacity=".8"/></linearGradient><path id="nova-lock" d="M-11 -5V-11H-5M5 -11H11V-5M11 5V11H5M-5 11H-11V5"/>`);
    if(animated&&design==='starforge')parts.push(`<linearGradient id="nova-tail"><stop stop-color="${rim}" stop-opacity="0"/><stop offset="1" stop-color="${rim}"/></linearGradient><g id="nova-spark"><circle r="19" fill="url(#nova-flash)"/><path d="M0 -7.5L-52 0L0 7.5Z" fill="url(#nova-tail)"/><circle r="8" fill="${gold}" stroke="${rim}" stroke-width="2"/><circle r="4" fill="${core}"/></g>`);
    return `<defs>${parts.join('')}</defs>`;
  }
  /** One transient burst, centred on its day. `at` is the second at which the comet, beam or spark arrives. */
  function novaBurst(design,day,at,p) {
    const {gold,core,rim}=p.nova,{x,y}=pos(day),end=Math.min(at+1.9,NOVA_END),s=f=>at+f*(end-at);
    const flash=reach=>`<circle r="0" fill="url(#nova-flash)">${track('r',[[at-.12,0],[s(.1),reach],[s(.45),reach*.8],[s(.9),0]])}</circle>`;
    const ring=(delay,reach,width,extra='')=>`<circle r="0" fill="none" stroke="${rim}" stroke-width="${width}" opacity="0"${extra}>${track('r',[[s(delay),5],[s(delay+.22),n(reach*.66)],[s(delay+.62),reach]])}${track('opacity',[[s(delay),0],[s(delay+.03),1],[s(delay+.25),.85],[s(delay+.62),0]])}</circle>`;
    const parts=[];
    if(design==='comet'){
      parts.push(flash(44),ring(0,64,5),ring(.16,44,2.5));
      parts.push(`<use href="#nova-rays" fill="${gold}" stroke="${rim}" stroke-width=".8" opacity="0">${track('scale',[[at-.05,.1],[s(.12),1],[s(.7),.45]])}${track('opacity',[[at-.05,0],[at,1],[s(.3),1],[s(.7),0]])}</use>`);
    }else if(design==='cartographer'){
      parts.push(flash(32),ring(0,22,2.6),ring(.1,38,2,' stroke-dasharray="7 4"'),ring(.2,56,1.6,' stroke-dasharray="2 5"'));
      parts.push(`<use href="#nova-lock" fill="none" stroke="${rim}" stroke-width="1.7" opacity="0">${track('scale',[[at-.6,2.4],[at-.05,1.15],[s(.7),1.15],[s(.9),1.6]])}${track('opacity',[[at-.6,0],[at-.4,1],[s(.7),1],[s(.9),0]])}</use>`);
    }else{
      parts.push(flash(38),ring(0,34,4));
      // Embers arc out and fall while fading, so none ever comes to rest on another date.
      for(let i=0;i<10;i++){
        const side=i%2?1:-1,reach=side*(12+i*4.4),lift=-(30-i*2.1),fall=16+(i*7)%22,go=s(.02+(i%3)*.03),gone=s(.62+(i%4)*.09);
        parts.push(`<path d="M-4 0H2" stroke="${i%3?gold:rim}" stroke-width="${i%3?2.4:3}" stroke-linecap="round" opacity="0"><animateMotion path="M0 0Q${n(reach*.55)} ${n(lift*1.5)} ${n(reach)} ${fall}" rotate="auto" dur="16s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;${(go/LOOP).toFixed(4)};${(gone/LOOP).toFixed(4)};1"/>${track('opacity',[[go,0],[go+.05,1],[go+(gone-go)*.6,1],[gone,0]])}</path>`);
      }
    }
    let sight='';
    if(design==='cartographer'){
      // The telescope's own line of sight, plus a brighter band where the scan beam meets the star.
      const show=track('opacity',[[at-.45,0],[at,1],[s(.35),.8],[s(.75),0]]);
      sight=`<path d="M94 181L${n(x)} ${n(y-6)}V${n(y+6)}Z" fill="url(#nova-sight)" opacity="0">${show}</path><rect x="${n(x-9.3)}" y="132" width="18.6" height="153" fill="${gold}" fill-opacity=".45" opacity="0">${show}</rect>`;
    }
    return `<g class="shoot nova-burst" data-nova="${day.date}" pointer-events="none">${sight}<g transform="translate(${n(x)} ${n(y)})">${parts.join('')}</g></g>`;
  }
  /** The settled supernova star, in each design's own hand. It fits inside one calendar slot. */
  function novaStar(design,day,p) {
    const {x,y}=pos(day),r=novaSize(day.units),{gold,core,rim}=p.nova;
    const star=(radius,points,width)=>`<path d="${starPath(x,y,radius,points)}" fill="${gold}" stroke="${rim}" stroke-width="${width}" stroke-linejoin="round"/>`;
    const heart=radius=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(radius)}" fill="${core}"/>`;
    if(design==='comet')return `<path d="${raysPath(x,y,r,r*.74,r*.46)}" fill="${gold}" stroke="${rim}" stroke-width=".9" stroke-linejoin="round"/>`+heart(r*.3);
    if(design==='cartographer')return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r-1.6)}" fill="none" stroke="${gold}" stroke-width="1.5"/>`+star(r,4,1)+heart(r*.24);
    return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r*.72)}" fill="${rim}"/>`+star(r,6,.7)+heart(r*.4);
  }
  /** Name the best day in the free strip under the lattice, joined to its star through the gutter beside its column. */
  function novaLabel(day,official,p) {
    const month=new Date(day.date+'T00:00:00Z').toLocaleString('en-GB',{month:'short',timeZone:'UTC'}).toUpperCase();
    const text=`${day.units.toLocaleString('en-GB')}${official?'':' RECORDED UNITS'} · ${Number(day.date.slice(8))} ${month}`;
    const {x,y}=pos(day),width=text.length*7.6+14,gutter=day.x+CELL+(STEP-CELL)/2;
    const left=Math.min(1148-width,Math.max(147,gutter-width/2));
    return {
      leader:`<path class="nova-leader" d="M${n(x)} ${n(y)}H${n(gutter)}V290" fill="none" stroke="${p.nova.gold}" stroke-width="1.6"/>`,
      tag:`<g class="nova-label" data-label="${day.date}" pointer-events="none"><rect x="${n(left)}" y="287.5" width="${n(width)}" height="17" rx="8.5" fill="${p.nova.gold}"/><text x="${n(left+width/2)}" y="300.4" text-anchor="middle" font-size="12.5" font-weight="800" letter-spacing=".3" fill="${p.nova.ink}">${text}</text></g>`};
  }
  function render(snapshot,options={}) {
    const model=parse(snapshot),design=options.design??'comet',theme=options.theme??'night',animated=options.animated!==false;
    if(!['comet','cartographer','starforge'].includes(design)||!themes[theme])throw Error('Unknown design/theme');
    const official=model.metric==='official';
    const p=themes[theme],label=options.label|| (official?'GITHUB CALENDAR · '+model.login+' · '+model.generated:model.source==='demo'?'SYNTHETIC DEMO':'PUBLIC EVENT SAMPLE');
    const title={comet:'COMET STREAKS',cartographer:'CELESTIAL CARTOGRAPHER',starforge:'STARFORGE'}[design];
    const subtitle={comet:'An uninterrupted run of active dates becomes a comet.',cartographer:'An observatory maps the recorded days of a coding year.',starforge:'Every recorded day is forged at its true calendar position.'}[design];
    const novaText=model.supernovae.length?` Supernova days, the largest counts: ${model.supernovae.map(d=>`${d.date} (${d.units.toLocaleString('en-GB')})`).join(', ')}.`:'';
    const description=official?`${label}. ${model.active.length} active dates, ${model.totalUnits} API-visible GitHub contributions. Counts are supplied by GitHub GraphQL. Visibility of private activity depends on GitHub settings and API token scope. ${model.streaks.length} consecutive active-day runs.${novaText}`:`${label}. ${model.active.length} active days in a 53-week by 7-day calendar, ${model.visibleEvents.length} unique recorded events, ${model.totalUnits} recorded activity units. Unlit means no event in this sample, not verified zero GitHub contributions. ${model.streaks.length} uninterrupted streaks of two or more UTC dates.${novaText}`;
    const out=[];const add=s=>out.push(s);
    add(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-labelledby="const-title const-desc" data-design="${design}" data-theme="${theme}" data-source="${model.source}" data-cells="371" data-active="${model.active.length}" data-streaks="${model.streaks.length}" data-events="${model.visibleEvents.length}">`);
    add(`<title id="const-title">${esc(title)} · ${esc(theme)} · ${esc(label)}</title><desc id="const-desc">${esc(description)}</desc>`);
    add(`<defs><linearGradient id="back" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${p.bg}"/><stop offset=".7" stop-color="${p.bg2}"/><stop offset="1" stop-color="${p.bg}"/></linearGradient><linearGradient id="ribbon" x1="0" x2="1"><stop stop-color="${p.accent}" stop-opacity=".2"/><stop offset=".55" stop-color="${p.accent}"/><stop offset="1" stop-color="${p.flame}"/></linearGradient><radialGradient id="halo"><stop stop-color="${p.accent}" stop-opacity=".4"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/></radialGradient><filter id="soft"><feGaussianBlur stdDeviation="2.8"/></filter>`);
    add(`<style><![CDATA[text{font-family:system-ui,-apple-system,"Segoe UI",sans-serif}.active-day:focus .focus,.active-day:hover .focus{stroke-width:2.1;stroke-opacity:1}.active-day{cursor:pointer}.ambient{opacity:.5}.beam{opacity:.66}.shoot{opacity:1}@keyframes breathe{0%,100%{opacity:.65}50%{opacity:1}}@keyframes reveal{0%{opacity:.12;transform:scale(.6)}10%,100%{opacity:1;transform:scale(1)}}@keyframes flare{0%,100%{opacity:.75}50%{opacity:1}}.twinkle{animation:breathe 4.4s ease-in-out infinite}.data-star{transform-box:fill-box;transform-origin:center}@media(prefers-reduced-motion:reduce){*{animation:none!important}.beam,.shoot{display:none!important}.data-star${design==='cartographer'&&animated?',.aim':''}{opacity:1!important;transform:none!important}}]]></style></defs>`);
    add(`<rect width="1200" height="390" rx="19" fill="url(#back)"/><rect x="9" y="9" width="1182" height="372" rx="13" fill="none" stroke="${p.line}" stroke-opacity="${p.paper?'.7':'.55'}"/>`);
    if(theme==='night'){
      add(`<ellipse cx="765" cy="160" rx="385" ry="160" fill="url(#halo)" opacity=".24"/><path d="M455 20 C690 -20 970 100 1180 23" fill="none" stroke="${p.accent}" stroke-opacity=".12" stroke-width="35"/>`);
      for(let i=0;i<18;i++){const a=(i*73)%1131+33,b=(i*41)%316+31; if(b>=121&&b<=289&&a>146)continue;add(`<circle cx="${a}" cy="${b}" r="${i%4===0?'1.1':'.65'}" fill="${p.accent}" opacity=".26" class="ambient"/>`);}
    } else {
      add(`<path d="M20 104 H1180 M20 322 H1180" stroke="${p.line}" stroke-opacity=".38"/><circle cx="1134" cy="56" r="31" stroke="${p.line}" fill="none" stroke-opacity=".46"/><circle cx="1134" cy="56" r="24" stroke="${p.line}" fill="none" stroke-dasharray="1 5"/><path d="M1134 17 V95 M1095 56 H1173" stroke="${p.line}" stroke-opacity=".38"/>`);
    }
    // The numbered position of every date is preserved in a fixed Sunday-first lattice.
    add(`<rect x="147" y="132" width="1001" height="153" rx="12" fill="${p.paper?'#ffffff':'#061126'}" fill-opacity="${p.paper?'.38':'.3'}" stroke="${p.line}" stroke-opacity=".24"/>`);
    for(const day of model.cells)add(`<rect class="calendar-cell" x="${n(day.x)}" y="${n(day.y)}" width="${CELL}" height="${CELL}" rx="3.1" data-date="${day.date}" data-units="${day.units}" data-level="${day.level}" data-future="${day.future}" fill="${day.future?p.future:day.level?p.levels[day.level-1]:p.tile}" fill-opacity="${day.future?'.32':day.active?'.82':'.9'}" stroke="${p.tileBorder}" stroke-opacity="${day.future?'.12':'.38'}" stroke-width=".65"/>`);
    // Motion paths run only through consecutive actual dates; a missing day breaks the line.
    if(design==='comet'){
      for(let k=0;k<model.streaks.length;k++){
        const run=model.streaks[k],pts=run.map(d=>pos(d));let path=`M${n(pts[0].x)} ${n(pts[0].y)}`;
        for(let j=1;j<pts.length;j++)path+=` ${run[j].col===run[j-1].col?'L':'M'}${n(pts[j].x)} ${n(pts[j].y)}`;
        // A Saturday-to-Sunday wrap must not draw across unrecorded weekdays.
        for(let j=1;j<run.length;j++)if(run[j].col!==run[j-1].col){const a=pts[j-1],b=pts[j];add(`<circle class='week-wrap' data-wrap='${run[j-1].date}/${run[j].date}' cx='${n(a.x)}' cy='${n(a.y)}' r='3.4' stroke='${p.accent}' stroke-width='1.2' fill='none'/><circle class='week-wrap' cx='${n(b.x)}' cy='${n(b.y)}' r='3.4' stroke='${p.accent}' stroke-width='1.2' fill='none'/>`);}
        add(`<path data-streak="${k}" data-length="${run.length}" data-start="${run[0].date}" data-end="${run.at(-1).date}" d="${path}" fill="none" stroke="${p.accent}" stroke-opacity=".25" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
    }
    // Distinct mechanics for cartographer and starforge are authored below the lattice.
    const monthLabels=[];let last='';for(let c=0;c<COLS;c++){const d=model.cells[c*7].date,month=d.slice(0,7);if(month!==last){const dd=new Date(d+'T00:00:00Z');if(c>0)monthLabels.push({c,text:dd.toLocaleString('en-GB',{month:'short',timeZone:'UTC'}).toUpperCase()});last=month;}}
    const novas=new Set(model.supernovae.map(d=>d.date)),novaDays=[...model.supernovae].sort((a,b)=>a.index-b.index);
    const flights=!animated?[]:design==='comet'?scheduleFlights(model.streaks):design==='starforge'?forgeFlights(model,novas):[];
    const landings=new Map(design==='starforge'?flights.map(flight=>[flight.day.date,flight.land]):[]);
    let bursts=new Map();
    if(design==='comet'&&animated){
      // A supernova outside every run has no comet to wait for, so it blooms at its place in the year.
      const arrivals=cometArrivals(flights);
      for(const day of novaDays)bursts.set(day.date,arrivals.get(day.date)??1.5+day.index/370*12);
    }else if(design==='cartographer'&&animated){
      bursts=spaceBursts(novaDays,scanMoment);
    }else if(animated){
      bursts=spaceBursts(novaDays,day=>landings.get(day.date));
    }
    if(design==='cartographer'){
      // Telescope stays OUTSIDE the contribution positions; only its sight follows the moving scan.
      add(telescope(p,animated&&telescopeAim(bursts,novaDays)));
    }
    if(design==='starforge'){
      add(`<g transform="translate(35 193)" stroke="${p.sub}" stroke-width="2" stroke-linejoin="round" fill="none"><path d="M6 50 L45 50 L55 68 L2 68 Z" fill="${p.paper?'#e3d6c0':'#253c54'}"/><path d="M14 47 L21 25 L38 25 L46 47 Z" fill="${p.paper?'#dccbb3':'#193148'}"/><path d="M19 42 Q28 28 39 42" stroke="${p.flame}" stroke-width="4"/><path d="M28 13 V24 M15 18 L22 26 M41 18 L35 26" stroke="${p.flame}" stroke-width="2"/><path d="M11 70 L7 80 M45 70 L50 80"/><circle cx="28" cy="37" r="3" fill="${p.flame}" stroke="none"/></g>`);
    }
    // Supernova glow, label leader and bursts sit under the stars, so neighbouring dates stay readable.
    const settle=day=>{
      const at=bursts.get(day.date);
      // A comet's star cools while the comet approaches. In the other designs it stays fully gold throughout.
      return design==='comet'&&at!==undefined?track('opacity',[[at-3,1],[at-1,.4],[at,.4],[at+.12,1]]):'';
    };
    if(design==='cartographer'&&animated)add(surveyLayer(model,novas,p));
    const bestLabel=novas.size?novaLabel(model.supernovae[0],official,p):null;
    if(novas.size){
      add(novaDefs(design,p,animated));
      for(const day of novaDays){const {x,y}=pos(day);add(`<circle class="data-star" cx="${n(x)}" cy="${n(y)}" r="19" fill="url(#nova-halo)">${settle(day)}</circle>`);}
      add(bestLabel.leader);
      for(const day of novaDays)if(bursts.has(day.date))add(novaBurst(design,day,bursts.get(day.date),p));
    }
    const small=`font-size="10" font-weight="650" letter-spacing="2.1"`;
    add(`<text x="39" y="39" ${small} fill="${p.accent}">THE CONTRIBUTION SKY  /  03 STUDIES</text>`);
    add(`<text x="39" y="72" font-size="30" font-weight="750" letter-spacing="-.8" fill="${p.text}">${title}</text>`);
    add(`<text x="40" y="94" font-size="12.3" fill="${p.muted}">${esc(subtitle)}</text>`);
    add(`<text x="1163" y="92" text-anchor="end" font-size="11" fill="${p.muted}">53 WEEKS  ·  SUN → SAT  ·  UTC</text>`);
    for(const item of monthLabels)add(`<text x="${n(X+item.c*STEP)}" y="125" font-size="9.6" font-weight="700" letter-spacing=".8" fill="${p.muted}">${item.text}</text>`);
    if(design==='cartographer'&&animated)add(monthTabs(monthLabels,p));
    for(const [r,t] of [[1,'MON'],[3,'WED'],[5,'FRI']])add(`<text x="113" y="${n(Y+r*VSTEP+10.4)}" font-size="9.4" font-weight="700" fill="${p.muted}">${t}</text>`);
    // Observed days: the only star symbols located INSIDE contribution cells.
    for(const day of model.active){const {x,y}=pos(day),colour=p.levels[day.level-1],size=starSize(day.units);
      const details=official?`${day.date}: ${day.units} GitHub API-visible contributions (${['none','first','second','third','fourth'][day.level]} intensity tier)`:`${day.date}: ${day.events.length} recorded events, ${day.units} recorded activity units; ${[...new Set(day.events.map(e=>e.repo))].join(', ')}`;
      const mainURL=official?'https://github.com/'+model.login:day.events[0].url;
      add(`<a class="active-day" href="${esc(mainURL)}" target="_blank" rel="noopener noreferrer" tabindex="0" aria-label="${esc(details)}" data-day="${day.date}" data-units="${day.units}"${novas.has(day.date)?' data-supernova="true"':''} data-detail="${esc(details)}"><title>${esc(details)}</title>`);
      if(novas.has(day.date)){
        add(`<g class="data-star">${novaStar(design,day,p)}${settle(day)}</g>`);
      } else if(design==='comet'){
        add(`<circle class="data-star ${animated?'twinkle':''}" cx="${n(x)}" cy="${n(y)}" r="${n(size*.7)}" fill="${p.paper?p.text:'#f7fffa'}"/><path d="M${n(x)} ${n(y-size)} V${n(y+size)} M${n(x-size)} ${n(y)} H${n(x+size)}" stroke="${colour}" stroke-width="1.25"/>`);
      } else if(design==='cartographer'){
        const at=scanMoment(day),look=`fill="${p.paper?p.text:'#eefaff'}" stroke="${colour}" stroke-width="1.3"`;
        add(animated?`<g transform="translate(${n(x)} ${n(y)})"><path class="data-star" d="${starPath(0,0,size,4)}" ${look}>${track('opacity',[[at-.02,.3],[at+.03,1]])}${track('scale',[[at-.02,1],[at+.1,2],[at+.55,1]])}</path></g>`:`<path class="data-star" d="${starPath(x,y,size,4)}" ${look}></path>`);
        add(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(size+1.4)}" stroke="${colour}" stroke-opacity=".6" stroke-width=".7" fill="none"/>`);
      } else {
        const arrival=landings.get(day.date);
        const reveal=arrival===undefined?'':`<animate attributeName='opacity' values='.25;.25;1;1' keyTimes='0;${(arrival/LOOP).toFixed(4)};${Math.min(.999,(arrival+.07)/LOOP).toFixed(4)};1' dur='16s' repeatCount='indefinite'/>`;
        add(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(size+1.2)}" fill="none" stroke="${colour}" stroke-opacity=".68" stroke-width=".9"/><path class="data-star" d="${starPath(x,y,size,6)}" fill="${p.flame}" stroke="${p.paper?p.text:'#fff5cd'}" stroke-width=".7">${reveal}</path>`);
      }
      add(`<rect class="focus" x="${n(day.x-1)}" y="${n(day.y-1)}" width="${n(CELL+2)}" height="${n(CELL+2)}" rx="3" fill="none" stroke="${p.accent}" stroke-opacity="0"/><rect x="${n(day.x-2)}" y="${n(day.y-2)}" width="${n(CELL+4)}" height="${n(CELL+4)}" fill="transparent"/></a>`);
    }
    if(design==='comet'&&animated)add(cometLayer(flights,p));
    if(design==='starforge'&&animated)add(forgeLayer(flights,bursts,p));
    if(bestLabel)add(bestLabel.tag);
    add(`<path d="M37 307 H1163" stroke="${p.line}" stroke-opacity=".5"/>`);
    if(design==='comet'){
      add(`<text x="40" y="329" ${small} fill="${p.accent}">${model.streaks.length} VERIFIED RUN${model.streaks.length===1?'':'S'}</text>`);
      add(`<text x="40" y="348" font-size="11" fill="${p.muted}">${model.streaks.length?'Comets travel only between adjacent active dates.':'No consecutive days in this sample: no comets invented.'}</text>`);
    }else if(design==='cartographer'){
      add(`<text x="40" y="329" ${small} fill="${p.accent}">THE OBSERVATORY LOG</text><text x="40" y="348" font-size="11" fill="${p.muted}">Surveyed in date order · recorded observations only</text>`);
    }else{
      add(`<text x="40" y="329" ${small} fill="${p.accent}">THE STELLAR FOUNDRY</text><text x="40" y="348" font-size="11" fill="${p.muted}">One finished star for each recorded calendar day</text>`);
    }
    add(`<text x="1157" y="319" text-anchor="end" font-size="10.2" fill="${p.muted}">${official?'GITHUB API CONTRIBUTION LEVEL':'RECORDED ACTIVITY UNITS'}</text>`);
    for(let i=0;i<5;i++){
      const x=840+i*51;add(`<rect x="${x}" y="327" width="12" height="12" rx="2.4" fill="${i===0?p.tile:p.levels[i-1]}" stroke="${p.tileBorder}" stroke-width=".6"/>`);
      add(`<text x="${x+15}" y="337" font-size="9.5" fill="${p.muted}">${(official?['·','Q1','Q2','Q3','Q4']:['·','1','2–3','4–6','7+'])[i]}</text>`);
    }
    add(`<path d="M35 359 H1165" stroke="${p.line}" stroke-opacity=".45"/>`);
    add(`<text x="40" y="375" font-size="9.5" font-weight="750" letter-spacing=".85" fill="${p.accent}">${esc(label.toUpperCase())}</text>`);
    add(`<text x="1160" y="375" text-anchor="end" font-size="9.3" fill="${p.muted}">${official?`${model.active.length} ACTIVE DATES  ·  ${model.totalUnits} API-VISIBLE GITHUB CONTRIBUTIONS  ·  PRIVATE VISIBILITY VARIES`:`${model.active.length} ACTIVE DATES  ·  ${model.visibleEvents.length} EVENTS  ·  UNLIT = NOT IN SAMPLE  ·  NOT GITHUB OFFICIAL COUNTS`}</text>`);
    add('</svg>');
    return out.join('');
  }
  return {parse,render,esc,themes,calendarSize:371,loopSeconds:LOOP};
}
