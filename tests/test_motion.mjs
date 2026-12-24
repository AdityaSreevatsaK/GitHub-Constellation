import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {constellationEngine} from '../engine.mjs';

const api=constellationEngine();
const original=JSON.parse(readFileSync(new URL('../fixtures/demo-activity.json',import.meta.url),'utf8'));
const clone=()=>structuredClone(original);
const make=(dates)=>{const p=clone();p.activity=dates.map((day,i)=>({id:'streak-'+i,kind:'commit',repo_full_name:'sample-dev/aurora',occurred_at:day+'T12:00:00Z',url:'https://github.com/example',count:1}));return p;};

test('Comets never connect visually distant cells when a true run crosses Sunday',()=>{
  const svg=api.render(make(['2026-10-16','2026-10-17','2026-10-18','2026-10-19','2026-10-20']),{design:'comet',animated:true});
  const path=svg.match(/data-streak="0"[^>]* d="([^"]+)"/)?.[1];
  assert.ok(path,'true streak metadata');
  assert.ok(path.includes(' M'),'Sunday begins a new sub-path, not a false diagonal');
  assert.ok(svg.includes('data-wrap='),'week boundary has visual endpoint markers');
});

test('A weekend-only streak animates two date-correct endpoint pulses',()=>{
  const svg=api.render(make(['2026-10-17','2026-10-18']),{design:'comet',animated:true});
  assert.equal((svg.match(/data-wrap-pulse=/g)||[]).length,2);
  assert.ok(svg.includes('data-streak="0"'));
  assert.ok(!svg.includes('<animateMotion path="M'),'zero-length week-wrap paths have no motion animation');
});

test('Comet motion timing uses precise, strictly increasing keyTimes',()=>{
  const svg=api.render(make(['2026-10-12','2026-10-13','2026-10-14','2026-10-15']),{design:'comet',animated:true});
  const times=[...svg.matchAll(/<animateMotion[^>]+keyTimes="([^"]+)"/g)];
  assert.ok(times.length);
  for(const [,s] of times){const t=s.split(';').map(Number);assert.equal(t.length,4);assert.equal(t[0],0);assert.equal(t[3],1);assert.ok(t[0]<t[1]&&t[1]<t[2]&&t[2]<t[3]);}
});

test('Starforge arrivals reveal exactly the visible recorded stars; stills never hide them',()=>{
  const p=make(['2026-10-12','2026-10-13','2026-10-20']);
  const animated=api.render(p,{design:'starforge',animated:true});
  const still=api.render(p,{design:'starforge',animated:false});
  assert.equal((animated.match(/data-target=/g)||[]).length,3);
  assert.equal((animated.match(/values='\.25;\.25;1;1'/g)||[]).length,3);
  assert.equal((still.match(/class="data-star"/g)||[]).length,3);
  assert.ok(!still.includes('<animate'));
});

test('Comets keep moving through the loop and only ever travel between adjacent active dates',()=>{
  const stress=JSON.parse(readFileSync(new URL('../fixtures/streak-demo.json',import.meta.url),'utf8'));
  const everyDay=make(Array.from({length:365},(_,i)=>new Date(Date.UTC(2025,10,16+i)).toISOString().slice(0,10)));
  for(const [snapshot,dense] of [[stress,true],[everyDay,true],[make(['2026-10-13','2026-10-14']),false]]){
    const svg=api.render(snapshot,{design:'comet',animated:true});
    const {cells}=api.parse(snapshot);
    // A comet may use the outer half of a slot only where the run really continues over a week wrap.
    const slot=(x,y,edge)=>cells.find(d=>Math.abs(d.x+6.8-x)<.1&&(Math.abs(d.y+6.8-y)<.1||
      (d.row===(edge<0?0:6)&&cells[d.index+edge]?.active&&Math.abs(d.y+6.8+edge*9.7-y)<.1)));
    const flights=[...svg.matchAll(/<use href="#comet-head" opacity="0"><animateMotion path="M(\S+) (\S+) V(\S+)"[^>]+keyTimes="0;([^;]+);([^;]+);1"/g)];
    assert.ok(flights.length);
    const moving=new Set();
    for(const [,x,y0,y1,t0,t1] of flights){
      const from=slot(x,y0,-1),to=slot(x,y1,1);
      assert.ok(from&&to&&from.col===to.col&&from.index<to.index,'comet starts and ends on dates in one week');
      assert.ok(cells.slice(from.index,to.index+1).every(d=>d.active),'no inactive date is crossed');
      for(let i=Math.ceil(t0*1000);i<t1*1000;i++)moving.add(i);
    }
    if(dense)assert.ok(moving.size>=850,`a comet head moves for ${moving.size/10}% of the loop`);
    for(const [,keys] of svg.matchAll(/keyTimes="([^"]+)"/g)){
      const t=keys.split(';').map(Number);
      assert.ok(t[0]===0&&t.at(-1)===1&&t.every((v,i)=>i===0||v>t[i-1]),'browsers drop animations with unordered keyTimes: '+keys);
    }
  }
});

test('A comet supernova flares when its comet arrives, and one outside every run gets no comet',()=>{
  const p=make(['2026-10-13','2026-10-14','2026-10-15','2026-10-20']);
  p.activity[1].count=40;p.activity[3].count=30;
  const svg=api.render(p,{design:'comet',animated:true});
  assert.equal((svg.match(/data-nova=/g)||[]).length,2);
  const ring=svg.match(/data-nova="2026-10-14".*?stroke-width="5"[^>]*><animate attributeName="r"[^>]+keyTimes="0;([^;]+);/)[1];
  const [,t0,t1]=svg.match(/<use href="#comet-head" opacity="0"><animateMotion[^>]+keyTimes="0;([^;]+);([^;]+);1"/).map(Number);
  assert.ok(Math.abs(ring-(t0+t1)/2)<.0002,'the shockwave starts as the head crosses the middle date');
  assert.equal((svg.match(/<use href="#comet-head"/g)||[]).length,1);
});

test('Every animation is ordered for browsers and is switched off by reduced motion',()=>{
  const p=make(['2025-11-20','2026-02-03','2026-02-04','2026-10-13','2026-10-14','2026-10-20','2026-11-15']);
  p.activity[0].count=30;p.activity[4].count=40;p.activity[6].count=35;
  for(const design of ['comet','cartographer','starforge']){
    const svg=api.render(p,{design,animated:true}),open=[];
    const rule=svg.match(/@media\(prefers-reduced-motion:reduce\)\{(.*?)\]\]>/)[1];
    const covered=[...rule.matchAll(/\.([\w-]+)/g)].map(m=>m[1]);
    // Walk the markup so that each animation is checked against the classes of all its ancestors.
    for(const [,close,name,attributes,self] of svg.matchAll(/<(\/?)([a-zA-Z]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g)){
      if(close){open.pop();continue;}
      if(name.startsWith('animate')){
        const target=attributes.includes('attributeName="transform"')||attributes.includes('attributeName="opacity"')||attributes.includes("attributeName='opacity'");
        const hidden=open.some(c=>c.some(v=>v==='shoot'||v==='beam')),reset=target&&open.at(-1).some(v=>covered.includes(v));
        assert.ok(hidden||reset,`${design} keeps moving under reduced motion: <${name}${attributes}>`);
        const keys=attributes.match(/keyTimes=["']([^"']+)/)[1].split(';').map(Number);
        assert.ok(keys[0]===0&&keys.at(-1)===1&&keys.every((v,i)=>i===0||v>keys[i-1]),keys.join(';'));
      }
      if(!self)open.push((attributes.match(/class=["']([^"']*)/)?.[1]??'').split(' '));
    }
  }
});
