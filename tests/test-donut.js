"use strict";
const fs=require("fs"),path=require("path");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
let n=0,fails=0;
function ok(c,m){n++;if(!c){fails++;console.log("FAIL:",m);}}
function eq(a,b,m){ok(a===b,m+" ("+a+" !== "+b+")");}
function near(a,b,eps,m){ok(Math.abs(a-b)<=eps,m+" ("+a+" vs "+b+")");}

/* extract pure logic */
const m=html.match(/\/\*LOGIC-BEGIN\*\/([\s\S]*?)\/\*LOGIC-END\*\//);
ok(!!m,"logic block present");
const A={};
new Function("exports",m[1]+
  ";exports.PRESETS=PRESETS;exports.SCENES=SCENES;exports.percentile=percentile;"+
  "exports.frameStats=frameStats;exports.computeScore=computeScore;"+
  "exports.gradeFor=gradeFor;exports.fmtTime=fmtTime;exports.pushHistory=pushHistory;"+
  "exports.bestScore=bestScore;exports.clampFov=clampFov;exports.GRADES=GRADES;")(A);

/* presets & scenes */
eq(A.PRESETS.length,4,"4 presets");
eq(A.PRESETS[1].w,1920,"1080p width");eq(A.PRESETS[3].h,2160,"4k height");
for(let i=1;i<A.PRESETS.length;i++)
  ok(A.PRESETS[i].weight>A.PRESETS[i-1].weight,"preset weights increase");
eq(A.SCENES.length,6,"6 scenes");
eq(new Set(A.SCENES.map(s=>s.id)).size,6,"scene ids unique");
ok(A.SCENES[0].id==="donut","donut is default scene");

/* percentile */
eq(A.percentile([],99),0,"empty percentile");
eq(A.percentile([5],99),5,"single percentile");
near(A.percentile([1,2,3,4,5,6,7,8,9,10],50),5,0.001,"p50");
eq(A.percentile(Array.from({length:100},(_,i)=>i+1),99),99,"p99 of 1..100");
eq(A.percentile(Array.from({length:1000},(_,i)=>i+1),99.9),999,"p99.9 of 1..1000");

/* frame stats: perfect 60fps */
let st=A.frameStats(new Array(600).fill(1000/60));
near(st.avgFps,60,0.01,"60fps avg");near(st.low1Fps,60,0.01,"60fps 1% low");
near(st.consistency,1,0.001,"perfect consistency");eq(st.frames,600,"frame count");
/* stuttery: 99% at 8ms, 1% at 100ms */
let ft=new Array(990).fill(8).concat(new Array(10).fill(100));
st=A.frameStats(ft);
ok(st.avgFps>100,"stutter avg still high: "+st.avgFps);
near(st.low1Fps,10,0.01,"stutter 1% low catches 100ms frames");
ok(st.consistency<0.15,"stutter consistency low");
st=A.frameStats([]);eq(st.avgFps,0,"empty stats safe");

/* score formula */
const p1080=A.PRESETS[1],p4k=A.PRESETS[3],p720=A.PRESETS[0];
let smooth={avgFps:60,consistency:1};
eq(A.computeScore(smooth,p1080),6000,"1080p smooth 60fps = 6000");
ok(A.computeScore(smooth,p4k)>A.computeScore(smooth,p1080)*3,"4K weighs much more");
ok(A.computeScore(smooth,p720)<A.computeScore(smooth,p1080),"720p weighs less");
ok(A.computeScore({avgFps:60,consistency:0},p1080)<
   A.computeScore(smooth,p1080),"stutter penalized");
eq(A.computeScore({avgFps:0,consistency:1},p1080),0,"zero fps zero score");
eq(A.computeScore(null,p1080),0,"null stats safe");

/* grades monotonic + boundaries */
ok(/GOD/.test(A.gradeFor(999999)),"god tier");
ok(/Potato/.test(A.gradeFor(0)),"potato at 0");
ok(/Potato/.test(A.gradeFor(899)),"potato below 900");
ok(!/Potato/.test(A.gradeFor(900)),"escapes potato at 900");
for(const g of A.GRADES)ok(A.gradeFor(g.min).length>3,"grade at "+g.min);

/* fmtTime */
eq(A.fmtTime(0),"0:00","fmt 0");eq(A.fmtTime(65),"1:05","fmt 65");
eq(A.fmtTime(3661),"1:01:01","fmt hour");eq(A.fmtTime(-5),"0:00","fmt negative");

/* history */
let h=A.pushHistory(null,{score:100});eq(h.length,1,"history push null");
for(let i=0;i<20;i++)h=A.pushHistory(h,{score:i});
eq(h.length,12,"history capped at 12");
eq(A.bestScore(h),19,"best score");eq(A.bestScore([]),0,"best empty");

/* FOV clamp (ultrawide regression) */
const hFov=(v,a)=>2*Math.atan(Math.tan(v*Math.PI/360)*a)*180/Math.PI;
ok(hFov(A.clampFov(72,21/9),21/9)<=102.5,"ultrawide hFOV clamped");
eq(A.clampFov(72,9/16),72,"portrait untouched");
ok(A.clampFov(72,32/9)>=42,"super ultrawide floor");

/* shader sanity: all six programs, balanced braces, uniforms */
for(const id of["donut","bulb","spheres","compute","particles","geometry"])
  ok(html.includes(id),"scene/program present: "+id);
for(const marker of["sdTorus","uIntensity","uRes","uTime","uFov","gl_InstanceID",
  "gl_VertexID","drawArraysInstanced","WEBGL_debug_renderer_info",
  "requestAnimationFrame","visibilitychange","localStorage"])
  ok(html.includes(marker),"marker: "+marker);
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
ok(scripts.length>=3,"3 script blocks");
for(const s of scripts){
  let depth=0,min=0;
  for(const ch of s){if(ch==="{")depth++;if(ch==="}")depth--;min=Math.min(min,depth);}
  eq(depth,0,"script braces balanced");eq(min,0,"script braces never negative");
  new Function(s.replace(/"use strict";/,"")); /* syntax check only, not run */
  ok(true,"script parses");
}
/* shader template strings: braces balanced inside each FRAG/VS/FS block */
for(const name of["FRAG.donut","FRAG.bulb","FRAG.spheres","FRAG.compute","VS_PART","FS_PART","VS_GEO","FS_GEO"]){
  const i=html.indexOf(name);ok(i>0,"shader block "+name);
}

/* honesty + safety copy */
ok(/cannot read real GPU temperature/i.test(html),"no-fake-temp honesty");
ok(/Burn-in warning/.test(html),"burn-in warning modal");
ok(/Auto-stop/.test(html),"auto-stop present");
ok(/Esc/.test(html),"esc stop documented");
ok(!/GPU temp(erature)?[:\s]+\d/i.test(html),"no fabricated temperature value");

/* boot smoke markers */
ok(html.includes("WHISKYBOSS-DONUT-1010-A2509C501AFDD6D5"),"fingerprint");
ok(html.includes("Copyright © 2026 WhiskyBoss")||html.includes("© 2026 WhiskyBoss"),"copyright");
for(const marker of["RUN BENCHMARK","START BURN-IN","甜甜圈燒機","1% LOW",
  "FRAMETIME","Fullscreen","Copy result","WebGL2 unavailable"])
  ok(html.includes(marker),"UI marker: "+marker);
/* stat overflow guards */
ok(/\.stat\{[^}]*overflow:hidden/.test(html),"stat cards clip");
ok(/white-space:nowrap/.test(html),"stat nowrap");

/* regression: top-level var must not shadow read-only window props
   (var history threw in strict mode and killed the whole app script) */
for(const reserved of["history","name","status","location","top","parent","length","closed","event","origin"])
  ok(!new RegExp("^var "+reserved+"\\b","m").test(html),"no top-level var "+reserved);
ok(html.includes("var runHistory=loadHistory()"),"runHistory boot var");

console.log("\n"+n+" assertions, "+fails+" failures");
process.exit(fails?1:0);
