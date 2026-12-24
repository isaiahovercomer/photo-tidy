/* Large-album scan helpers: a bounded Web Worker pool, a bounded-concurrency runner, batch slicing and the
   background refresh policy. Pure functions with no DOM access, so the same code runs in the page and in node tests. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.AlbumScan=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';

/* Leave one core for the page; never fewer than 2 or more than 4 workers. */
function poolSize(hardwareConcurrency){const n=Number(hardwareConcurrency);return Math.min(4,Math.max(2,(Number.isFinite(n)&&n>0?Math.floor(n):4)-1));}

/* Each worker runs one task at a time; extra tasks wait in a queue and go to the first free worker.
   A worker that errors or times out is dropped; with none left, run() rejects and the caller works on the main thread. */
function createWorkerPool({size,create,timeout=10000}){
  const slots=[],queue=[];let seq=0,closed=false;
  const settle=(task,err,result)=>{clearTimeout(task.timer);if(err)task.reject(err);else task.resolve(result);};
  function drop(slot,err){
    const i=slots.indexOf(slot);if(i<0)return;slots.splice(i,1);
    const task=slot.task;slot.task=null;if(task)settle(task,err);
    try{slot.worker.terminate();}catch(e){/* already gone */}
    if(!slots.length)while(queue.length)settle(queue.shift(),new Error('no workers'));
    pump();
  }
  function makeSlot(){
    const slot={worker:create(),task:null};
    slot.worker.onmessage=e=>{const task=slot.task,data=e&&e.data;if(!task||!data||data.id!==task.id)return;slot.task=null;settle(task,data.error?new Error(data.error):null,data.result);pump();};
    slot.worker.onerror=e=>{if(e&&typeof e.preventDefault==='function')e.preventDefault();drop(slot,new Error('worker error'));};
    return slot;
  }
  function pump(){
    for(const slot of slots.slice()){
      if(slot.task||!queue.length)continue;
      const task=queue.shift();slot.task=task;task.timer=setTimeout(()=>drop(slot,new Error('worker timeout')),timeout);
      try{slot.worker.postMessage(Object.assign({},task.msg,{id:task.id}),task.transfer||[]);}catch(e){drop(slot,e);}
    }
  }
  for(let i=0;i<size;i++){try{slots.push(makeSlot());}catch(e){break;}}
  return{
    get size(){return slots.length;},
    get busy(){return slots.filter(s=>s.task).length;},
    get pending(){return queue.length;},
    run(msg,transfer){
      if(closed||!slots.length)return Promise.reject(new Error('no workers'));
      return new Promise((resolve,reject)=>{queue.push({id:++seq,msg,transfer,resolve,reject,timer:0});pump();});
    },
    terminate(){
      closed=true;
      for(const slot of slots.splice(0)){if(slot.task)settle(slot.task,new Error('terminated'));try{slot.worker.terminate();}catch(e){/* ignore */}}
      while(queue.length)settle(queue.shift(),new Error('terminated'));
    }
  };
}

/* Run task(index, lane) for index 0..count-1 with at most `limit` running at once. Each lane is a fixed slot
   (0..limit-1), so a caller can give every lane its own canvases. Returns how many indexes were started; every
   started task has finished when the promise resolves. */
async function runBounded(count,limit,task,{shouldStop}={}){
  let next=0;const lanes=Math.max(1,Math.min(Math.floor(limit)||1,count));
  const lane=async n=>{while(next<count){if(shouldStop&&shouldStop())return;const i=next++;await task(i,n);}};
  if(count>0)await Promise.all(Array.from({length:lanes},(_,n)=>lane(n)));
  return next;
}

/* One lock: tasks passed to run() go one after another (videos decode one at a time to keep memory steady). */
function createMutex(){let tail=Promise.resolve();return{run(fn){const result=tail.then(()=>fn());tail=result.then(()=>{},()=>{});return result;}};}

/* Which slice of the discovered files the next scan covers. batchSize 0 means everything that is left. */
function batchRange(total,offset,batchSize){
  const start=Math.max(0,Math.min(total,Math.floor(offset)||0)),size=Math.floor(batchSize)||0;
  const end=size>0?Math.min(total,start+size):total;
  return{start,end,count:end-start,remaining:total-end};
}
const BATCH_SIZES=[0,200,500,1000];
const normalizeBatchSize=v=>BATCH_SIZES.includes(+v)?+v:0;
/* The "next batch" button promises at most this many. */
const nextBatchCount=(remaining,batchSize)=>{const size=normalizeBatchSize(batchSize);return size>0?Math.min(size,remaining):remaining;};

function etaSeconds(elapsedMs,done,total){if(!(done>0)||total<=done)return 0;return Math.max(0,Math.round(elapsedMs/done*(total-done)/1000));}

/* Phase badge key: paused wins, then the phase itself. */
function phaseKey(phase,paused){if(!phase)return'';if(paused)return'bgPhasePaused';return phase==='fast'?'bgPhaseFast':'bgPhaseFaces';}

/* Refresh the open view by itself only when nothing the person is doing would be disturbed. */
const REFRESH_EVERY_ITEMS=20,REFRESH_EVERY_MS=3000;
function shouldAutoRefresh({fresh=0,sinceMs=0,lightboxOpen=false,modalOpen=false,typing=false,scrolled=false}={}){
  if(fresh<=0||lightboxOpen||modalOpen||typing||scrolled)return false;
  return fresh>=REFRESH_EVERY_ITEMS||sinceMs>=REFRESH_EVERY_MS;
}

/* Fresh state for one project; reset clears it all. */
function createScanState(){return{phase:null,done:0,total:0,started:0,minimized:false,fresh:0,lastRefresh:0};}

return{poolSize,createWorkerPool,runBounded,createMutex,batchRange,BATCH_SIZES,normalizeBatchSize,nextBatchCount,etaSeconds,phaseKey,shouldAutoRefresh,REFRESH_EVERY_ITEMS,REFRESH_EVERY_MS,createScanState};
});
