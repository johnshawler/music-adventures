import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const requests=[];
const shape={course_id:1,course_name:'Band',levels:[{level:1,question_types:['read_notes']}]};
const context={window:{},URLSearchParams,params:new URLSearchParams(''),COURSE_ID:1,CH:{n:1},FRONTEND:'adventures',BACKEND:'https://trainer-test.example/api/',
  Event:class {constructor(type){this.type=type;}},CustomEvent:class {constructor(type,options){this.type=type;this.detail=options.detail;}},dispatchEvent(){},console:{error(){},warn(){}},qtype:x=>x,
  fetch:async(url,options={})=>{
    const body=options.body?JSON.parse(options.body):null; requests.push({url,options,body});
    const response=body?.action==='save'?{ok:true,playthrough:{id:118,revision:3}}:{course_structure:shape,effective_instrument_id:3,playthrough:{id:118,revision:2,summary:{levels:[]}}};
    return {ok:true,json:async()=>response};
  }};
vm.createContext(context);vm.runInContext(readFileSync('src/backend.js','utf8'),context);
const link=context.window.LINK,answer={item_id:7,outcome:'correct'};
await link.anonymous(3);
assert.equal(await link.save({chapter:1,inst:'flute',results:[true]},{level:1,complete:false,questions:[true]},answer),true);
const saved=requests.find(r=>r.body?.action==='save');
assert.deepEqual(saved.body.answer,answer);
assert.equal(saved.body.playthrough_id,118);assert.equal(saved.body.revision,2);
assert.equal(saved.options.credentials,'include');
console.log('Save includes the answer even without a sandbox student ID.');
