import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { serve,localDay,eligible,publishedPage,count } from "./worker.mjs";
const sql = new DatabaseSync(":memory:");
const DB = {prepare(q) {
  const s = sql.prepare(q);
  return {run:()=>Promise.resolve(s.run()),bind:(...args)=>({
    run:()=>Promise.resolve(s.run(...args)),
    all:()=>({results:s.all({"?1":args[0]})})
  })};
}};
const host="https://vaimeatapa.fi";
const req = new Request(host+"/arbitrary/?private=example",{headers:{Cookie:"private=example","User-Agent":"example","CF-Connecting-IP":"192.0.2.1"}});
const html=(s,status=200)=>new Response(s,{status,headers:{"Content-Type":"text/html; charset=utf-8"}});
const page=(p="/esseet/Pimeydestä/")=>html('<head><meta name="vaimea-page" content="'+encodeURIComponent(p)+'"><meta name="viewport"></head>');
const env={DB, REPORT_KEY:crypto.randomUUID()};
const rows=()=>sql.prepare("SELECT * FROM loads").all();

test("Helsinki winter and summer dates",()=>{
  assert.equal(localDay(new Date("2026-12-31T22:00:00Z")),"2027-01-01");
  assert.equal(localDay(new Date("2026-06-01T21:00:00Z")),"2026-06-02");
});
test("HTML GET only",()=>{
  for (const status of [301,302,404,500]) assert.equal(eligible(req,html("no",status)),false);
  for (const method of ["POST","HEAD"]) assert.equal(eligible(new Request(host,{method}),page()),false);
  assert.equal(eligible(req,new Response("no")),false);
  assert.equal(eligible(req,page()),true);
});
test("ignore unknown, unmarked and invalid paths",async()=>{
  for(const p of ["//evil","/foo?q=abc","/foo#test","relative","/one\ntwo"])assert.equal(await publishedPage(page(p)),null);
  assert.equal(await publishedPage(html("no marker")),null);
  assert.equal(await publishedPage(page("/")),"/");
});
test("concurrent increments use only published page, day and total",async()=>{
  let tasks=[];
  const ctx={waitUntil:p=>tasks.push(p)};
  await Promise.all(Array.from({length:50},async()=>{
    const r=await serve(req,env,ctx,()=>page());
    assert.match(await r.text(),/vaimea-page/);
  }));
  await Promise.all(tasks);
  assert.equal(rows().length,1);
  assert.deepEqual({...rows()[0]},{page:"/esseet/Pimeydestä/",day:localDay(new Date()),hits:50});
  await count(page("/"),DB,new Date("2020-06-01T12:00Z"));
  assert.equal(rows().length,2);
});
test("database failure preserves page",async()=>{
  let p;
  const r=await serve(req,{DB:null},{waitUntil:t=>p=t},()=>page());
  await p;
  assert.equal(r.status,200);
  assert.match(await r.text(),/vaimea-page/);
});
test("report access, no origin fallback, SQL periods and safe output",async()=>{
  const send=(key,origin=host,config=env)=>{
    const body=new URLSearchParams({key}).toString();
    return serve(new Request(host+"/_tilastot/",{method:"POST",body,headers:{
      Origin:origin,"Content-Type":"application/x-www-form-urlencoded","Content-Length":String(body.length)}}),
      config,{},()=>{throw Error("forwarded");});
  };
  assert.equal((await send("bad")).status,403);
  assert.equal((await send(env.REPORT_KEY,"https://other.invalid")).status,403);
  assert.equal((await send("bad",host,{})).status,404);
  await count(page("/<script>/"),DB,new Date());
  const r=await send(env.REPORT_KEY);
  assert.equal(r.status,200);
  assert.match(r.headers.get("Cache-Control"),/no-store/);
  const s=await r.text();
  assert.match(s,/Pimeydestä/);
  assert.match(s,/Tänään<\/small><strong>51/);
  assert.match(s,/Kaikki<\/small><strong>52/);
  assert.doesNotMatch(s,/<script>|private=example/);
  assert.ok(!s.includes(env.REPORT_KEY));
});
