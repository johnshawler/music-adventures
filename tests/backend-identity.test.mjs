import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync('src/backend.js','utf8');
const shape={course_id:1,course_name:'Band',levels:[{level:1,question_types:['read_notes']}]};
function fixture(search, role='student') {
  const requests=[], window={};
  const context={window,URLSearchParams,params:new URLSearchParams(search),COURSE_ID:1,CH:{n:1},FRONTEND:'adventures',BACKEND:'https://trainer-test.example/api/',
    Event:class {constructor(type){this.type=type;}},CustomEvent:class {constructor(type,options){this.type=type;this.detail=options.detail;}},dispatchEvent(){},console:{error(){},warn(){}},qtype:x=>x,
    fetch:async(url,options={})=>{
      requests.push({url,options,body:options.body?JSON.parse(options.body):null});
      const path=new URL(url).pathname.split('/').pop();
      if(path==='identity.php') return role==='error'?{ok:false,status:500,json:async()=>({error:'Identity unavailable'})}:{ok:true,json:async()=>({mode:'real',role,name:'Learner'})};
      if(path==='instruments.php') return {ok:true,json:async()=>[{id:7,key:'clarinet'},{id:3,key:'flute'}]};
      if(path==='users.php') return {ok:true,json:async()=>({id:3,name:'Dummy',role:'student'})};
      if(path==='playthrough.php' && options.method==='POST') return {ok:true,json:async()=>({ok:true,playthrough:{id:118,revision:3}})};
      if(path==='playthrough.php') return {ok:true,json:async()=>({course_structure:shape,effective_instrument_id:new URL(url).searchParams.has('instrument_id') ? +new URL(url).searchParams.get('instrument_id') : 3,playthrough:{id:118,revision:2,summary:{levels:[]}}})};
      if(path==='questions.php') return {ok:true,json:async()=>({questions:[{item_id:7,activity:'read_notes',note:'C4'}],effective_instrument_id:3})};
      throw new Error('Unexpected request: '+url);
    }};
  vm.createContext(context);vm.runInContext(source,context);return {link:window.LINK,requests,window};
}
const state={chapter:1,inst:'flute',results:[true]}, progress={level:1,complete:false,questions:[true]},answer={item_id:7,outcome:'correct'};
const real=fixture('');const session=await real.link.session();assert.equal(session.student.name,'Learner');assert.equal(session.student.instrument_id,3);
await real.link.questions({read_notes:1},3);assert.equal(await real.link.save(state,progress,answer),true);
const saved=real.requests.find(r=>r.body?.action==='save');assert.deepEqual(saved.body.answer,answer);assert.equal('student_id' in saved.body,false);assert.equal(saved.body.playthrough_id,118);assert.equal(saved.body.revision,2);
assert.ok(real.requests.every(r=>r.options.credentials==='include'));
const dummy=fixture('sandbox&studentid=3');await dummy.link.session();await dummy.link.save(state,progress,answer);const dummySave=dummy.requests.find(r=>r.body?.action==='save');assert.equal(dummySave.body.student_id,3);assert.deepEqual(dummySave.body.answer,answer);assert.ok(dummySave.url.includes('sandbox'));
const anonymous=fixture('', 'anonymous');assert.equal(await anonymous.link.session(),null);await anonymous.link.anonymous(3);await anonymous.link.save(state,progress,answer);const anonSave=anonymous.requests.find(r=>r.body?.action==='save');assert.deepEqual(anonSave.body.answer,answer);assert.equal(anonSave.options.credentials,'include');
const chosen=fixture('sandbox&studentid=3&instrument=clarinet');
const chosenSession=await chosen.link.session();assert.equal(chosenSession.student.instrument_id,7);
assert.equal(new URL(chosen.requests.find(r=>r.url.includes('playthrough.php')).url).searchParams.get('instrument_id'),'7');
await chosen.link.save(state,progress,answer);assert.equal(chosen.requests.find(r=>r.body?.action==='save').body.instrument_id,7);
const failure=fixture('','error');assert.equal(await failure.link.session(),null);assert.ok(failure.window.HOLD);assert.equal(await failure.link.save(state,progress,answer),false);
console.log('Real, sandbox, anonymous and unavailable identity save checks passed.');
