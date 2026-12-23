import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const stages = readFileSync(new URL('../src/stages.js', import.meta.url), 'utf8');
const games = ['read-rhythms','fingering','write-notes','read-notes','terms','key-signatures','read-solfege','read-intervals','read-scale-degrees','name-the-key'].map(key => ({key}));
async function route(types, resume = null) {
  const ctx = { params: new URLSearchParams('ch=1'), CH:{n:1}, window:{}, LINK:{levelTypes:async()=>types,session:async()=>({resume})}, qtype:t=>t==='read_keysigs'?'name_keysigs':t, setTimeout, console };
  vm.createContext(ctx); vm.runInContext(stages,ctx);
  return [Array.from(await ctx.playedGames(games)),ctx.window.LEGACY_KEY_CLIMB];
}
assert.deepEqual((await route(['keysig_effect']))[0],[5]);
assert.deepEqual((await route(['name_keysigs']))[0],[9]);
assert.deepEqual((await route(['keysig_effect','name_keysigs']))[0],[5,9]);
const legacy={ids:['ch1-key-signatures-1','ch1-key-signatures-2'],results:[true,null],questions:Array.from({length:10},()=>[])};
legacy.questions[5]=[{activity:'read_keysigs',item_id:123,signature:0,mode:'major',clef:'treble'}];
assert.deepEqual(await route(['keysig_effect','name_keysigs'],legacy),[[5],true]);
const play = readFileSync(new URL('../src/realm-play.js', import.meta.url),'utf8');
const start=play.indexOf('  function shown(g, q)'); const end=play.indexOf('\n  // put a question set',start);
const make = new Function('window','KINDS','qtype','KEYPOS',play.slice(start,end)+'; return shown;');
let shown=make({LEGACY_KEY_CLIMB:false},[,,,,,'keysig_effect',,,, 'name_keysigs'],t=>t==='read_keysigs'?'name_keysigs':t,{treble:0});
assert.equal(shown(5,{activity:'keysig_effect',signature:0,clef:'treble'}).sig,0);
assert.equal(shown(5,{activity:'keysig_effect',signature:-2,clef:'treble'}).sig,-2);
assert.equal(shown(5,{activity:'keysig_effect',signature:2,clef:'treble'}).sig,2);
assert.equal(shown(9,{activity:'name_keysigs',signature:0,clef:'treble'}),null);
assert.equal(shown(9,{activity:'read_keysigs',signature:0,mode:'minor',clef:'treble'}).mode,'minor');
assert.equal(shown(5,{activity:'read_keysigs',signature:0,mode:'major',clef:'treble'}),null);
console.log('Independent key routing and legacy layout passed.');
const fetchSource=play.slice(play.indexOf('  async function fetchSet()'),play.indexOf('\n  // an instrument by its backend id'));
async function fetchFor(played) {
 const BK={asks:0,noInst:true,types:played.map(g=>g===5?'keysig_effect':'name_keysigs')}, requests=[];
 const KINDS=[null,null,null,null,null,'keysig_effect',null,null,null,'name_keysigs'];
 const LINK={savesFinished:async()=>true,questions:async counts=>{requests.push(counts);return Object.entries(counts).flatMap(([activity,n])=>Array.from({length:n},(_,i)=>({activity,item_id:i+1,signature:i-1,mode:activity==='name_keysigs'?'major':undefined,clef:'treble'})));},tell(){}};
 const deps={BK,LINK,STUCK:false,window:{},loadFing:async()=>true,st:{inst:{name:'Flute'}},posOf:g=>played.indexOf(g),asks:()=>true,roundsOf:g=>g===5?2:3,GAMES:games,instIdOf:()=>1,KINDS,shown,PLAYED:played,STAGES:[],gameOf:()=>0,NS:0,CH:{n:1},holdOn:(a,b)=>{throw Error(a+' '+b)},console};
 const fn=new Function(...Object.keys(deps),fetchSource+'; return fetchSet;')(...Object.values(deps)); await fn(); return [requests,BK.qs];
}
for (const [played,expected] of [[[5],{keysig_effect:2}],[[9],{name_keysigs:3}],[[5,9],{keysig_effect:2,name_keysigs:3}]]) {
 const [requests,lists]=await fetchFor(played); assert.deepEqual(requests,[expected]); for (const g of played) assert.equal(lists[g].length,g===5?2:3);
}
const keyLine=play.slice(play.indexOf('  const keyName ='),play.indexOf('\n',play.indexOf('  const keyName =')));
const keyName=new Function("const FIFTHS=['F','C','G','D','A','E','B'];"+keyLine+'; return keyName;')();
assert.equal(keyName(0,'major'),'C'); assert.equal(keyName(0,'minor'),'A');
assert.equal(keyName(-2,'major'),'B♭'); assert.equal(keyName(2,'minor'),'B');
const resumedQuestions=Array.from({length:10},()=>[]);
resumedQuestions[5]=[{activity:'read_keysigs',item_id:101,signature:-2,mode:'major',clef:'treble'},{activity:'read_keysigs',item_id:102,signature:0,mode:'minor',clef:'treble'}];
const BK={resume:{questions:resumedQuestions,results:[true,null]},qs:Array.from({length:10},()=>[])};
const st={began:new Set(),seqs:{keys:[]},bq:Array.from({length:10},()=>[]),stopRes:[],stopMarks:[{c:0,n:0},{c:0,n:0}],tallies:Array.from({length:10},()=>({c:0,n:0})),reach:0};
const oldShown=make({LEGACY_KEY_CLIMB:true},[,,,,,'name_keysigs',,,, 'name_keysigs'],t=>t==='read_keysigs'?'name_keysigs':t,{treble:0});
const resumePart=play.slice(play.indexOf('  function place(sets)'),play.indexOf('  // The game never makes up its own questions'));
const restore=new Function('BK','st','shown','posOf','NP','NS','GAMES','SEQ','gameOf','lapOf','asks','LINK',resumePart+'; return fromBackend;')(BK,st,oldShown,g=>g===5?0:-1,1,2,games,[null,null,null,null,null,'keys'],()=>5,j=>j,()=>true,{tell(){}});
assert.equal(restore(),true); assert.equal(st.bq[5][0].item_id,101); assert.equal(st.bq[5][1].item_id,102); assert.equal(st.bq[5][1].activity,'read_keysigs'); assert.deepEqual(st.stopRes,[true]); assert.equal(st.seqs.keys[1].sig,0);
