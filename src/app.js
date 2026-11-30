/* Formation Digitale — application (cours, Pixel, salle de classe, espace enseignant).
   Services (base Supabase, IA Gemini, présence, téléchargements) : voir platform.js. */
import "./data/c1.js";import "./data/c2.js";import "./data/c3.js";
import "./data/x1.js";import "./data/x2.js";import "./data/x3.js";
{
const WEEKS=(window.WEEKS||[]).slice().sort((a,b)=>a.n-b.n);
const EXTRA=window.EXTRA||{};
const DAYN=["Lundi","Mardi","Mercredi","Jeudi","Vendredi"];
const PLAN=[["Explication",20,"Présentation du sujet et de l'objectif du jour.","#14503c"],["Démonstration",30,"Partage d'écran et démonstration étape par étape.","#3f8f74"],["Pratique",55,"Vous reproduisez les manipulations et réalisez l'exercice.","#b6e35a"],["Questions et corrections",15,"Correction, réponses et consignes pour la suite.","#9fb5aa"]];
const key=(w,d)=>"s"+w+"-"+(d+1);
WEEKS.forEach(w=>w.days.forEach((day,d)=>{const x=EXTRA[key(w.n,d)];day.h=x?x.h:"";day.e=x?x.e:[];day.m=x?x.m:[];day.qq=x?day.q.concat([x.q]):day.q}));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeUrl=u=>/^https:\/\/[^\s"'<>]+$/i.test(String(u||"").trim())?String(u).trim():"";
const $=id=>document.getElementById(id);
const app=$("app");
const parseKey=k=>{const m=/^s(\d+)-(\d)$/.exec(k||"");if(!m)return null;const w=WEEKS.find(x=>x.n==+m[1]);const d=+m[2]-1;return w&&w.days[d]?{w,d,day:w.days[d],k}:null};
const ALL=[];WEEKS.forEach(w=>w.days.forEach((_,d)=>ALL.push(key(w.n,d))));
const label=k=>{const p=parseKey(k);return p?"S"+p.w.n+" · "+DAYN[p.d]:""};
function toast(t){const e=$("toast");e.textContent=t;e.classList.remove("hide");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.add("hide"),3600)}
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}

function pixelSVG(cls){return `<svg class="pixel ${cls||""}" viewBox="0 0 200 230" aria-hidden="true">
<ellipse cx="100" cy="222" rx="50" ry="6" fill="#000" opacity=".12"/>
<g class="bodyg">
 <g class="armL"><path d="M56 168 q-26 6 -30 30" stroke="#17634a" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="25" cy="200" r="10" fill="#c4ef6a"/></g>
 <g class="armR"><path d="M144 168 q26 -4 34 -26" stroke="#17634a" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="179" cy="139" r="10" fill="#c4ef6a"/></g>
 <rect x="56" y="150" width="88" height="62" rx="24" fill="#1f7a5a"/>
 <rect x="76" y="166" width="48" height="24" rx="8" fill="#0b2a1c"/>
 <g class="chest" fill="#d7ff8a"><rect x="83" y="172" width="6" height="12" rx="2"/><rect x="93" y="170" width="6" height="16" rx="2"/><rect x="103" y="174" width="6" height="8" rx="2"/><rect x="113" y="171" width="6" height="14" rx="2"/></g>
 <rect x="26" y="44" width="148" height="116" rx="46" fill="#1f7a5a"/>
 <path d="M50 60 q20 -14 52 -14" stroke="#fff" stroke-opacity=".35" stroke-width="7" fill="none" stroke-linecap="round"/>
 <rect x="42" y="62" width="116" height="80" rx="32" fill="#0b2a1c"/>
 <g class="eyes" fill="#d7ff8a"><ellipse cx="78" cy="96" rx="11" ry="14"/><ellipse cx="122" cy="96" rx="11" ry="14"/><circle cx="82" cy="90" r="4" fill="#fff"/><circle cx="126" cy="90" r="4" fill="#fff"/></g>
 <ellipse cx="60" cy="118" rx="8" ry="5" fill="#ff8fa3" opacity=".75"/><ellipse cx="140" cy="118" rx="8" ry="5" fill="#ff8fa3" opacity=".75"/>
 <ellipse class="mouth" cx="100" cy="121" rx="13" ry="5" fill="#d7ff8a"/>
 <path d="M50 40 L100 18 L150 40 L100 60 Z" fill="#0b0b10"/><path d="M74 46 v14 q26 12 52 0 v-14 l-26 12z" fill="#1d1d24"/>
 <g class="tassel"><path d="M142 37 v26" stroke="#c4ef6a" stroke-width="3"/><circle cx="142" cy="66" r="5" fill="#c4ef6a"/></g>
</g></svg>`}
$("aiPix").innerHTML=pixelSVG();

/* ---------- state ---------- */
const S={db:null,user:null,room:null,tts:null,uid:null,teacher:false,config:Object.assign({},window.FD_DEFAULTS||{}),configLoaded:false,live:{},notes:{},prog:{done:{},quiz:{},rendus:{}},students:[],names:{},sample:null,downloads:null,follow:true,week:1,view:"",slide:0,chat:[],peers:[],questions:[],logs:[],log:null,handUntil:0,auto:true,rate:1,gesture:false};
try{const p=JSON.parse(localStorage.getItem("fd-prog")||"null");if(p)S.prog=Object.assign(S.prog,p);S.week=+localStorage.getItem("fd-week")||1;const a=localStorage.getItem("fd-auto");if(a!==null)S.auto=a==="1";S.rate=+localStorage.getItem("fd-rate")||1}catch(e){}
document.addEventListener("pointerdown",()=>{S.gesture=true},{capture:true});
document.addEventListener("keydown",()=>{S.gesture=true},{capture:true});
function SN(){return String(S.config.studentName||"Madame Salomé").slice(0,40)}
function updRole(){$("role").textContent=S.teacher?"Enseignant":SN();$("navTeach").classList.toggle("hide",!S.teacher);updQBadge()}
try{S.teacher=sessionStorage.getItem("fd-mode")==="teacher"}catch(e){}
async function hashPin(v){v="fd-pin:"+String(v);try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}catch(e){let h=0;for(const c of v)h=(h*31+c.charCodeAt(0))|0;return "x"+h}}
async function pinOk(v){const want=S.config.pinHash||await hashPin("1234");return (await hashPin(v))===want}
function openSettings(){$("setStudent").classList.toggle("hide",S.teacher);$("setTeacher").classList.toggle("hide",!S.teacher);$("pinIn").value="";$("pinErr").textContent="";$("setModal").classList.remove("hide");setTimeout(()=>(S.teacher?$("goTeach"):$("pinIn")).focus(),50)}
function closeSettings(){$("setModal").classList.add("hide")}
function setMode(t){S.teacher=t;try{sessionStorage.setItem("fd-mode",t?"teacher":"student")}catch(e){}updRole();if(t)startTeacherSubs();setPresence();
  if(t){location.hash==="#enseignant"?route():location.hash="enseignant"}else{location.hash==="#accueil"?route():location.hash="accueil"}}

let progBusy=false,progAgain=false,progTimer=null;
function saveProg(){try{localStorage.setItem("fd-prog",JSON.stringify(S.prog))}catch(e){}if(!S.db||!S.uid||S.teacher)return;clearTimeout(progTimer);progTimer=setTimeout(flushProg,600)}
async function flushProg(){if(progBusy){progAgain=true;return}progBusy=true;
  try{await S.db.doc("progress/"+S.uid).set({done:S.prog.done,quiz:S.prog.quiz,rendus:S.prog.rendus,onb:!!S.prog.onb,tourL:!!S.prog.tourL,updated:new Date().toISOString()})}
  catch(e){if(!flushProg.w){flushProg.w=1;toast("Progression gardée sur cet appareil (vérifiez votre connexion).")}}
  progBusy=false;if(progAgain){progAgain=false;flushProg()}}

/* ---------- dates ---------- */
function sessDate(w,d){const s=S.config.startDate;if(!s)return null;const t=new Date(s+"T12:00:00");if(isNaN(t))return null;t.setDate(t.getDate()+(w-1)*7+d);return t}
const fmt=t=>t?t.toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"}):"";
const sameDay=(a,b)=>a&&b&&a.toDateString()===b.toDateString();
function todayKey(){const now=new Date();for(const w of WEEKS)for(let d=0;d<5;d++)if(sameDay(sessDate(w.n,d),now))return key(w.n,d);return null}
function nextKey(){return ALL.find(k=>!S.prog.done[k])||ALL[ALL.length-1]}
function meetFor(k){return safeUrl(k&&(S.notes[k]||{}).url)||safeUrl(S.config.meetUrl)}

/* ---------- routing ---------- */
function route(){if(!ALL.length){renderHome();return}if(location.hash==="#bienvenue"){history.replaceState(null,"","#accueil");setTimeout(()=>showOnboarding(true),300)}const h=location.hash.slice(1)||"accueil";S.view=h;closeLesson();
  if(h==="enseignant"&&S.teacher)renderTeacher();
  else{const p=parseKey(h);if(p)renderLesson(p);else renderHome()}
  placeClassroom();setPresence();}
window.addEventListener("hashchange",route);
let rzT;addEventListener("resize",()=>{clearTimeout(rzT);rzT=setTimeout(()=>{if(cur){cur.fit&&cur.fit();cur.go&&cur.go(S.slide)}},150)});

/* ---------- home ---------- */
function renderHome(){
  if(!ALL.length){app.innerHTML='<section class="band"><div class="wrap"><h2>Les cours n\'ont pas pu se charger.</h2><p class="muted">Rechargez la page. Si le problème continue, vérifiez que les fichiers des cours sont bien présents à côté de la page.</p></div></section>';return}
  const done=ALL.filter(k=>S.prog.done[k]).length,pct=Math.round(done/ALL.length*100);
  const nk=todayKey()||nextKey(),np=parseKey(nk);
  const live=S.live&&S.live.active?parseKey(S.live.key):null;
  const t=sessDate(np.w.n,np.d);
  const w=WEEKS.find(x=>x.n===S.week)||WEEKS[0];
  app.innerHTML=`
  <section class="band hero"><div class="wrap">
    <div><h1>Marketing digital, création de contenus et autonomie numérique</h1>
      <p>Une classe en ligne à deux : votre enseignant en appel vidéo, Pixel le tuteur qui explique chaque diapo à voix haute, un chat pour échanger, et des cours à télécharger pour réviser.</p>
      <div class="facts"><span>12 semaines</span><span>60 séances</span><span>13 diapos par séance</span><span>Lun–Ven · 18h–20h</span></div></div>
    <div class="welcome">
      <div class="pix">${pixelSVG("wave")}</div>
      <div><div class="say">${live?"Le cours a commencé, on vous attend !":done?"Ravi de vous revoir, "+esc(SN())+" ! On continue ?":"Bonjour "+esc(SN())+" ! Je suis Pixel, je vous accompagne pendant les 60 séances."}</div>
        ${live?`<span class="pill"><i class="dot live"></i>En direct maintenant</span><h3>${esc(label(live.k))} — ${esc(live.day.t)}</h3>`
        :`<span class="pill">${todayKey()?"Séance du jour":"Prochaine séance"} · 18h00–20h00${t?" · "+esc(fmt(t)):""}</span><h3>${esc(label(nk))} — ${esc(np.day.t)}</h3>`}
        <div class="row" style="margin-top:8px"><a class="btn pri" href="#${live?live.k:nk}">${live?"Rejoindre le cours":"Ouvrir le cours"}</a>${meetFor(live?live.k:nk)?`<a class="btn" href="${esc(meetFor(live?live.k:nk))}" target="_blank" rel="noopener" data-call><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3z"/></svg> Réunion</a>`:""}</div>
        <div class="bar" style="margin-top:14px" aria-label="Progression ${pct} %"><i style="width:${pct}%"></i></div>
        <p class="small muted" style="margin:6px 0 0">${done} séance${done>1?"s":""} terminée${done>1?"s":""} sur 60 · ${pct} %</p></div>
    </div>
  </div></section>
  <section class="band"><div class="wrap">
    <div class="tabs scroll" role="tablist">${WEEKS.map(x=>{const all=x.days.every((_,d)=>S.prog.done[key(x.n,d)]);return `<button role="tab" aria-selected="${x.n===w.n}" class="${x.n===w.n?"on":""}" data-week="${x.n}">S${x.n}${all?'<i class="tick"></i>':""}</button>`}).join("")}</div>
    <div class="weekhead"><h2>Semaine ${w.n} — ${esc(w.t)}</h2><span class="muted">${esc(w.g)}</span></div>
    <div class="days">${w.days.map((day,d)=>{const k=key(w.n,d),t=sessDate(w.n,d);return `<article class="day ${sameDay(t,new Date())?"today":""}">
      <div class="lab"><span>${DAYN[d]}${t?" · "+esc(fmt(t)):""}</span>${S.prog.done[k]?'<span class="done">✓ Terminé</span>':""}</div>
      <h3>${esc(day.t)}</h3><p>${esc(day.d)}</p>
      ${(S.notes[k]||{}).note?'<span class="small" style="color:var(--gd);font-weight:600">● Message de l\'enseignant</span>':""}
      <div class="row" style="margin-top:4px"><a class="btn pri" href="#${k}">Ouvrir</a><button data-pdf="${k}">PDF</button></div></article>`}).join("")}</div>
  </div></section>
  <section class="band mist"><div class="wrap">
    <h2 style="font-size:clamp(24px,3vw,34px)">Comment se déroule une séance de 2 heures</h2>
    <div class="steps">${PLAN.map(p=>`<div><b>${p[1]} min</b><strong>${p[0]}</strong><p class="small muted" style="margin:6px 0 0">${p[2]}</p></div>`).join("")}</div>
    <p style="max-width:75ch;margin-top:22px">Chaque séance compte 13 diapositives : accueil, mise en situation, objectifs, déroulé, 4 notions avec exemples concrets, démonstration pas à pas, pièges à éviter, exercice avec rendu, quiz de 3 questions et récapitulatif. Pixel lit et explique chaque diapo ; l'enseignant complète en appel vidéo et répond dans le chat.</p>
    <p class="small muted" style="max-width:75ch">La mise en ligne de campagnes réelles dépend de la validation du client, de l'accès aux comptes et du budget disponible. Les résultats publicitaires ne sont pas garantis : la formation porte sur la méthode, l'analyse et l'optimisation.</p>
    <div class="row"><button class="pri" id="pdfAll">Télécharger tout le programme (PDF)</button></div>
  </div></section>`;
  app.querySelectorAll("[data-week]").forEach(b=>b.onclick=()=>{S.week=+b.dataset.week;try{localStorage.setItem("fd-week",S.week)}catch(e){}renderHome();app.querySelector(".tabs .on")?.scrollIntoView({block:"nearest",inline:"center"})});
  app.querySelectorAll("[data-pdf]").forEach(b=>b.onclick=()=>downloadPDF([b.dataset.pdf]));
  $("pdfAll").onclick=()=>downloadPDF(ALL,true);
  setAICtx(null);
}

/* ---------- narration scripts ---------- */
function narr(p,i){
  const {w,d,day}=p,k=day.k;
  const L=[
    ()=>[`Bonjour ${SN()} ! C'est Pixel, votre tuteur. Bienvenue dans la semaine ${w.n} : ${w.t}.`,`Aujourd'hui, ${DAYN[d].toLowerCase()}, notre séance s'appelle : ${day.t}. Au programme : ${day.d}`],
    ()=>[day.h||day.d,"Gardez cette situation en tête : à la fin de la séance, vous saurez exactement quoi faire."],
    ()=>["Voici ce que vous saurez faire à la fin de ces deux heures.",...k.map(x=>x[0]+"."),"Et vous mettrez tout cela en pratique avec l'exercice du jour : "+day.ex],
    ()=>["La séance dure deux heures, en quatre temps.","Vingt minutes d'explication, puis trente minutes de démonstration en partage d'écran.","Ensuite cinquante-cinq minutes de pratique, où c'est vous qui travaillez.","Et pour finir, quinze minutes de questions et de corrections avec votre enseignant."],
    ...[0,1,2,3].map(j=>()=>[`Notion ${j+1} : ${k[j][0]}.`,k[j][1],"Un exemple concret : "+(day.e[j]||"")]),
    ()=>["Place à la démonstration ! Votre enseignant partage son écran. Suivez bien chaque étape.",...day.s.map((s,j)=>`Étape ${j+1} : ${s}.`)],
    ()=>["Attention ! Voici les pièges dans lesquels tombent souvent les débutants.",...day.m.map((t,j)=>`Piège numéro ${j+1} : ${t}`),"Maintenant que vous les connaissez, vous saurez les éviter."],
    ()=>["À vous de jouer ! Votre exercice : "+day.ex,"Cochez chaque étape au fur et à mesure, puis envoyez votre travail à votre enseignant dans la zone de rendu. Si vous bloquez, cliquez sur Aide de Pixel."],
    ()=>["C'est l'heure du quiz ! Trois questions pour vérifier que tout est clair. Lisez bien chaque proposition avant de répondre."],
    ()=>["Bravo, vous avez terminé la séance ! Retenons l'essentiel : "+k.map(x=>x[0]).join(", ")+".","Mon astuce du jour : "+day.tip,"N'oubliez pas de marquer la séance comme terminée. À la prochaine !"]
  ];
  return (L[i]||(()=>[]))().filter(Boolean);
}
function slideTitle(p,i){const k=p.day.k;return ["Accueil","Mise en situation","Objectifs","Déroulé",...k.map((x,j)=>"Notion "+(j+1)+" : "+x[0]),"Démonstration","Pièges à éviter","Exercice","Quiz","Récapitulatif"][i]||("Diapo "+(i+1))}

/* ---------- slides ---------- */
function shuffled(q){return q[1].map((t,i)=>i).sort((a,b)=>hash(q[0]+a)-hash(q[0]+b))}
function slidesFor(p){
  const {w,d,day,k}=p,note=(S.notes[k]||{}).note,t=sessDate(w.n,d);
  const r=S.prog.rendus[k]||{};
  const qs=day.qq.map((q,qi)=>{const ord=shuffled(q);return `<div class="q" data-qi="${qi}"><p>${qi+1}. ${esc(q[0])}</p><div class="opts">${ord.map(i=>`<button data-o="${i}">${esc(q[1][i])}</button>`).join("")}</div><p class="expl hide"></p></div>`}).join("");
  return [
  `<section class="slide cover"><div class="big">S${w.n}</div><span class="kick">Semaine ${w.n} · ${DAYN[d]}${t?" "+esc(fmt(t)):""} · 18h00–20h00</span><h2>${esc(day.t)}</h2><p style="max-width:62ch;margin:0">${esc(day.d)}</p><div class="chips"><span>${esc(w.t)}</span><span>Objectif : ${esc(w.g)}</span></div>${note?`<div class="note"><strong>Message de l'enseignant :</strong> ${esc(note)}</div>`:""}</section>`,
  `<section class="slide"><span class="kick">Mise en situation</span><h2>Une petite histoire pour commencer</h2><div class="story"><p class="quote" data-line="0">« ${esc(day.h)} »</p><div class="pix">${pixelSVG()}</div></div></section>`,
  `<section class="slide"><span class="kick">Objectifs de la séance</span><h2>À la fin de ces 2 heures, vous saurez…</h2><ul class="objs">${day.k.map((c,j)=>`<li data-line="${j+1}">${esc(c[0])} — <span class="muted">${esc(c[1].split(/[.;:]/)[0])}</span></li>`).join("")}</ul><div class="note" data-line="5"><strong>Exercice du jour :</strong> ${esc(day.ex)}</div></section>`,
  `<section class="slide"><span class="kick">Déroulé de la séance</span><h2>2 heures, 4 temps</h2><div class="timeline">${PLAN.map(p=>`<i style="flex:${p[1]};background:${p[3]}"></i>`).join("")}</div><div class="tl4">${PLAN.map((p,j)=>`<div style="border-color:${p[3]}" data-line="${[1,1,2,3][j]}"><b>${p[1]} min</b><strong>${p[0]}</strong><p class="muted" style="margin:.4cqw 0 0">${p[2]}</p></div>`).join("")}</div></section>`,
  ...day.k.map((c,j)=>`<section class="slide"><span class="num">${j+1}</span><span class="kick">Notion ${j+1} sur 4</span><h2 data-line="0">${esc(c[0])}</h2><div class="notion"><p data-line="1" style="margin:0;font-size:clamp(17px,2.1cqw,36px);line-height:1.4">${esc(c[1])}</p><div class="ex" data-line="2"><b><svg class="ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/></svg> Exemple concret</b><p>${esc(day.e[j]||"")}</p></div></div><div class="row" style="margin-top:auto"><button data-ai="Explique-moi plus en détail la notion « ${esc(c[0])} » avec un autre exemple.">J'ai une question sur cette notion</button></div></section>`),
  `<section class="slide"><span class="kick">Démonstration · partage d'écran</span><h2>Pas à pas</h2><ol class="demo">${day.s.map((s,i)=>`<li class="${i===0?"show cur":""}"><b>${i+1}</b><span>${esc(s)}</span></li>`).join("")}</ol><div class="row" style="margin-top:auto"><button class="pri" data-step>Étape suivante</button><button data-allsteps>Tout afficher</button></div></section>`,
  `<section class="slide"><span class="kick">Pièges à éviter · touchez une carte</span><h2>Les erreurs fréquentes</h2><div class="traps">${day.m.map((m,j)=>`<button class="trap" data-line="${j+1}"><span class="x">✕</span><span class="hint">Révéler le piège n°${j+1}</span><span class="rev">${esc(m)}</span></button>`).join("")}</div></section>`,
  `<section class="slide"><span class="kick">Pratique · 55 min</span><h2>Exercice</h2><div class="two"><div><p style="margin-top:0" data-line="0">${esc(day.ex)}</p>
    ${["J'ai compris la consigne","J'ai réalisé l'exercice","J'ai vérifié mon travail avec la démonstration"].map((c,i)=>`<label class="chk"><input type="checkbox" data-chk="${i}" ${(r.chk||[])[i]?"checked":""}>${c}</label>`).join("")}</div>
    <div data-line="1"><label for="rendu" style="margin-top:0">Mon rendu (texte ou lien vers mon fichier)</label><textarea id="rendu" placeholder="Collez ici votre travail ou un lien Google Drive…">${esc(r.text||"")}</textarea><div class="row"><button class="pri" data-rendu>Envoyer mon rendu</button><button data-ai="Aide-moi à réaliser l'exercice du jour, étape par étape, sans me donner directement toute la réponse.">Aide de Pixel</button></div></div></div></section>`,
  `<section class="slide"><span class="kick">Quiz · 3 questions</span><h2>Vérifiez vos acquis</h2><div class="quiz">${qs}</div></section>`,
  `<section class="slide"><span class="kick">Récapitulatif</span><h2>À retenir de la séance</h2><div class="recap" data-line="0">${day.k.map(c=>`<div>${esc(c[0])}</div>`).join("")}</div><div class="note" data-line="1"><strong>Astuce :</strong> ${esc(day.tip)}</div>
    <div class="row" style="margin-top:auto"><button class="pri" data-done>${S.prog.done[k]?"✓ Séance terminée":"Marquer la séance comme terminée"}</button><button data-pdf="${k}">Télécharger le cours (PDF)</button><button data-ai="Fais-moi un résumé de cette séance et pose-moi 3 questions pour vérifier que j'ai compris.">Réviser avec Pixel</button></div></section>`
  ];
}

let deckObs=null,liveWriteT=null,autoT=null,cur=null;
function closeLesson(){if(deckObs){deckObs.disconnect();deckObs=null}if(cur&&cur.ro)cur.ro.disconnect();clearTimeout(liveWriteT);clearTimeout(autoT);stopNarr();cur=null}

function renderLesson(p){
  const {w,d,day,k}=p,idx=ALL.indexOf(k),prev=ALL[idx-1],next=ALL[idx+1];
  const isLive=S.live&&S.live.active&&S.live.key===k;
  const sl=slidesFor(p);
  app.innerHTML=`<section class="band" style="padding-top:20px"><div class="wrap">
    <div class="lbar"><a class="btn ghost" href="#accueil" aria-label="Retour au programme"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></a><h2>${esc(label(k))} — ${esc(day.t)}</h2>
      ${S.teacher?(isLive?`<button id="goLive">Arrêter le direct</button>`:`<a class="btn pri" id="goLive" ${meetFor(k)?`href="${esc(meetFor(k))}" target="_blank" rel="noopener" data-call`:'href="#"'}>▶ Démarrer le direct${meetFor(k)?" + appel":""}</a>`):""}
      ${!S.teacher&&S.live&&S.live.active?`<label class="chk small" style="margin:0"><input type="checkbox" id="follow" ${S.follow?"checked":""}>Suivre l'enseignant</label>`:""}
      <button data-pdf="${k}"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>PDF</button><button id="fs" aria-label="Plein écran"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div>
    <div class="lesson"><div>
      <div class="stagewrap" id="stage"><div class="deck" id="deck" tabindex="0" aria-label="Diapositives">${sl.join("")}</div>
        <div class="tutor"><div class="pix" id="tutorPix">${pixelSVG()}</div>
          <div class="bubble"><div class="who">Pixel · votre tuteur</div><p class="sub" id="sub"></p></div>
          <div class="tctl"><button class="pri" id="speak">▶ Écouter Pixel</button>
            ${S.teacher?'<button id="pixAll" title="Pixel explique cette diapo sur ton écran et celui de l\'élève">📣 Pour les deux</button>':""}
            <label><input type="checkbox" id="auto" ${S.auto?"checked":""}>Lecture auto</label>
            <select id="rate" aria-label="Vitesse de Pixel">${[[.85,"Lent"],[1,"Normal"],[1.15,"Rapide"]].map(([v,t])=>`<option value="${v}" ${S.rate==v?"selected":""}>${t}</option>`).join("")}</select></div></div>
        <div class="ctl"><button id="prev" aria-label="Diapo précédente"><svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button><div class="dots" id="dots">${sl.map((_,i)=>`<button aria-label="Diapo ${i+1}" data-go="${i}"></button>`).join("")}</div><span class="small muted" id="cnt"></span><button id="next" class="pri" aria-label="Diapo suivante"><svg class="ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div></div>
      <div class="row" style="justify-content:space-between;margin-top:20px">${prev?`<a class="btn" href="#${prev}">← Séance précédente</a>`:"<span></span>"}${next?`<a class="btn" href="#${next}">Séance suivante →</a>`:""}</div>
    </div><div id="slot"></div></div>
  </div></section>`;
  const deck=$("deck"),slides=[...deck.children];
  cur={p,deck,slides};
  const go=(i,user)=>{i=Math.max(0,Math.min(slides.length-1,i));deck.scrollTo({left:i*deck.clientWidth});
    if(user&&innerWidth<=900){const t=deck.getBoundingClientRect().top;if(t<60||t>innerHeight*.5)scrollTo({top:scrollY+t-72,behavior:"smooth"})}};
  cur.go=go;
  const fit=()=>{if(!cur||cur.deck!==deck)return;deck.style.height=innerWidth<=900&&slides[S.slide]?slides[S.slide].offsetHeight+"px":""};cur.fit=fit;
  const ro=new ResizeObserver(()=>fit());slides.forEach(x=>ro.observe(x));cur.ro=ro;
  const mark=i=>{if(S.slide===i&&$("cnt").textContent)return;S.slide=i;setTimeout(fit,0);$("cnt").textContent=(i+1)+" / "+slides.length;[...$("dots").children].forEach((b,j)=>b.classList.toggle("on",j===i));
    stopNarr();showSub(narr(p,i));setPresence();
    if(S.teacher&&S.live&&S.live.active&&S.live.key===k&&S.live.slide!==i){clearTimeout(liveWriteT);liveWriteT=setTimeout(()=>writeLive({slide:i}),350)}
    clearTimeout(autoT);
    const liveStudent=!S.teacher&&S.live&&S.live.active;
    if(S.auto&&S.gesture&&!liveStudent&&!TR)autoT=setTimeout(()=>{if(cur&&S.slide===i)narrate(i)},700);};
  deckObs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting&&e.intersectionRatio>.6)mark(slides.indexOf(e.target))}),{root:deck,threshold:[.6]});
  slides.forEach(s=>deckObs.observe(s));
  S.slide=-1;$("cnt").textContent="";mark(0);
  $("prev").onclick=()=>go(S.slide-1,true);$("next").onclick=()=>go(S.slide+1,true);
  $("dots").onclick=e=>{const b=e.target.closest("[data-go]");if(b)go(+b.dataset.go)};
  deck.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){e.preventDefault();go(S.slide+1)}if(e.key==="ArrowLeft"){e.preventDefault();go(S.slide-1)}});
  $("fs").onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await $("stage").requestFullscreen();setTimeout(()=>go(S.slide),150)}catch(e){toast("Le plein écran n'est pas autorisé ici.")}};
  $("speak").onclick=()=>{if(Voice.playing){stopNarr();if(S.teacher&&S.live&&S.live.active&&S.live.key===k)writeLive({pixel:{k,slide:S.slide,at:Date.now(),stop:true}})}else narrate(S.slide)};
  if($("pixAll"))$("pixAll").onclick=()=>{narrate(S.slide,{all:true});logEv("pixel",S.slide);toast(S.live&&S.live.active?"Pixel parle chez "+SN()+". Chez vous : sous-titres seulement, pour éviter l'écho dans l'appel.":"Pixel explique cette diapo sur vos deux écrans.")};
  $("auto").onchange=e=>{S.auto=e.target.checked;try{localStorage.setItem("fd-auto",S.auto?"1":"0")}catch(_){}};
  $("rate").onchange=e=>{S.rate=+e.target.value;if(Voice.audio)Voice.audio.playbackRate=S.rate;try{localStorage.setItem("fd-rate",S.rate)}catch(_){}if(S.tts&&S.tts.setRate)S.tts.setRate(S.rate).catch(()=>{})};
  if($("follow"))$("follow").onchange=e=>{S.follow=e.target.checked};
  if($("goLive"))$("goLive").onclick=async e=>{if(!isLive&&!meetFor(k))e.preventDefault();if(isLive)await writeLive({active:false});else{await writeLive({active:true,key:k,slide:S.slide,started:new Date().toISOString()});postSystem("Le cours « "+day.t+" » commence ! Rejoignez la réunion Zoom avec le bouton « Rejoindre ».")}route()};
  // interactions
  slides.forEach(s=>s.querySelectorAll(".trap").forEach(b=>b.onclick=()=>b.classList.toggle("open")));
  const demo=[...deck.querySelectorAll(".demo li")];
  cur.stepTo=n=>demo.forEach((li,i)=>{li.classList.toggle("show",i<=n);li.classList.toggle("cur",i===n)});
  let st=0;deck.querySelector("[data-step]").onclick=()=>{st=Math.min(demo.length-1,st+1);cur.stepTo(st)};
  deck.querySelector("[data-allsteps]").onclick=()=>{st=demo.length-1;demo.forEach(li=>{li.classList.add("show");li.classList.remove("cur")})};
  const R=()=>S.prog.rendus[k]||(S.prog.rendus[k]={text:"",chk:[]});
  deck.querySelectorAll("[data-chk]").forEach(c=>c.onchange=()=>{const r=R();r.chk=r.chk||[];r.chk[+c.dataset.chk]=c.checked;saveProg()});
  deck.querySelector("[data-rendu]").onclick=()=>{const r=R();r.text=$("rendu").value.slice(0,4000);r.at=new Date().toISOString();saveProg();toast(S.db&&!S.teacher?"Rendu envoyé à l'enseignant.":"Rendu enregistré.")};
  const ans={};
  deck.querySelectorAll(".q").forEach(qd=>{const qi=+qd.dataset.qi,q=day.qq[qi];qd.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{
    if(ans[qi]!==undefined)return;const o=+b.dataset.o;ans[qi]=o===q[2];
    qd.querySelectorAll("[data-o]").forEach(x=>{if(+x.dataset.o===q[2])x.classList.add("ok")});if(o!==q[2])b.classList.add("ko");
    const ex=qd.querySelector(".expl");ex.textContent=(o===q[2]?"Bonne réponse ! ":"Pas tout à fait. ")+q[3];ex.classList.remove("hide");
    pixelMood(o===q[2]);
    if(Object.keys(ans).length===day.qq.length){S.prog.quiz[k]=Object.values(ans).filter(Boolean).length;saveProg();toast("Quiz : "+S.prog.quiz[k]+" / "+day.qq.length)}})});
  deck.querySelector("[data-done]").onclick=e=>{S.prog.done[k]=!S.prog.done[k];if(!S.prog.done[k])delete S.prog.done[k];saveProg();e.target.textContent=S.prog.done[k]?"✓ Séance terminée":"Marquer la séance comme terminée";if(S.prog.done[k]){toast("Bravo, séance terminée !");pixelMood(true)}};
  app.querySelectorAll("[data-pdf]").forEach(b=>b.onclick=()=>downloadPDF([b.dataset.pdf]));
  deck.querySelectorAll("[data-ai]").forEach(b=>b.onclick=()=>{openAI();ask(b.dataset.ai)});
  setAICtx(p);
  if(isLive&&(S.teacher||S.follow)&&S.live.slide)setTimeout(()=>go(S.live.slide),80);
  if(!S.teacher&&S.prog.onb&&!S.prog.tourL&&!TR){S.prog.tourL=true;saveProg();setTimeout(()=>{if(cur&&cur.p.k===k)startTour("lesson")},1200)}
}
function pixelMood(good){const px=document.querySelector("#tutorPix .pixel");if(!px)return;px.classList.remove("wave");void px.offsetWidth;if(good)px.classList.add("wave");
  if(!Voice.playing)$("sub").textContent=good?"Super, c'est exactement ça ! 🎉":"Pas grave, lisez bien l'explication : c'est comme ça qu'on apprend.";}

/* ---------- Pixel voice engine ---------- */
const Voice={playing:false,mode:"",lines:[],starts:[],counts:[],timer:null,slide:-1,frVoice:null};
function words(t){return t.split(/\s+/).filter(Boolean)}
function showSub(lines){Voice.lines=lines;Voice.starts=[];Voice.counts=[];let n=0;const html=[];
  lines.forEach((l,li)=>{const ws=words(l);Voice.starts[li]=n;Voice.counts[li]=ws.length;ws.forEach(w=>{html.push(`<span>${esc(w)}</span>`);n++});});
  const s=$("sub");if(s){s.innerHTML=html.join(" ");s.classList.remove("playing")}}
function hl(idx){const s=$("sub");if(!s)return;const sp=s.children;for(let i=0;i<sp.length;i++){sp[i].classList.toggle("w",i===idx);sp[i].classList.toggle("past",i<idx)}const c=sp[idx];if(c&&c.offsetTop>s.scrollTop+s.clientHeight-24)s.scrollTop=c.offsetTop-8}
function onLine(li){const c=cur;if(!c)return;const sl=c.slides[Voice.slide];if(!sl)return;
  sl.querySelectorAll("[data-line]").forEach(e=>e.classList.toggle("lit",+e.dataset.line<=li));
  if(Voice.slide===8&&li>=1&&c.stepTo)c.stepTo(li-1);
  if(Voice.slide===9&&li>=1){const t=sl.querySelectorAll(".trap")[li-1];if(t)t.classList.add("open")}
  hl(Voice.starts[li]||0)}
function talk(on){$("buddy").classList.toggle("talk",on);document.querySelectorAll("#tutorPix .pixel").forEach(p=>p.classList.toggle("talk",on));const b=$("speak");if(b)b.textContent=on?"⏸ Arrêter":"▶ Écouter Pixel";const s=$("sub");if(s)s.classList.toggle("playing",on)}
function endNarr(){Voice.playing=false;clearInterval(Voice.timer);talk(false);const c=cur;if(c&&c.slides[Voice.slide]){c.slides[Voice.slide].classList.remove("narr")}hl(-1)}
function stopNarr(){if(!Voice.playing)return;const m=Voice.mode;endNarr();if(m==="gem"&&Voice.audio)try{Voice.audio.pause()}catch(e){}if(m==="tts"&&S.tts)S.tts.stop().catch(()=>{});if(m==="web")try{speechSynthesis.cancel()}catch(e){}}
async function narrate(i,o){o=o||{};
  if(!cur)return;stopNarr();const lines=narr(cur.p,i);if(!lines.length)return;
  const liveHere=S.teacher&&S.live&&S.live.active&&S.live.key===cur.p.k;
  if(S.teacher&&(liveHere||o.all))writeLive({pixel:{k:cur.p.k,slide:i,at:Date.now()}});
  showSub(lines);Voice.slide=i;Voice.playing=true;talk(true);
  cur.slides[i].classList.add("narr");onLine(0);
  if(liveHere&&!S.hearPixel){Voice.mode="sim";simulate(lines,i);return}
  if(S.tts){Voice.mode="tts";
    try{await S.tts.speak(lines.map((t,j)=>({text:t,id:"L"+j})),{language:"fr",voice:"airy",rate:S.rate});if(Voice.mode==="tts"&&Voice.slide===i)endNarr()}
    catch(e){if(e&&e.code==="not_granted"){S.tts=null;Voice.mode="sim";simulate(lines,i);toast("La voix est désactivée : Pixel affiche ses explications en sous-titres.")}
      else if(e&&e.code==="no_gesture"){Voice.mode="sim";simulate(lines,i);toast("Touchez la page une fois pour entendre la voix de Pixel.")}
      else if(e&&e.code!=="stopped"){Voice.mode="sim";simulate(lines,i)}}
    return}
  if(window.FDVoice&&!Voice.noGem){Voice.mode="gem";
    try{const url=await FDVoice.load(lines.join(" "));if(!Voice.playing||Voice.slide!==i||Voice.mode!=="gem")return;
      const a=Voice.audio||(Voice.audio=new Audio());a.src=url;a.playbackRate=S.rate;
      const total=lines.reduce((n,l)=>n+l.length+1,0);const bounds=[];let acc=0;lines.forEach(l=>{bounds.push(acc/total);acc+=l.length+1});
      const totalW=Voice.starts[lines.length-1]+Voice.counts[lines.length-1];Voice.curLine=0;
      a.ontimeupdate=()=>{if(Voice.mode!=="gem"||Voice.slide!==i||!a.duration)return;const f=a.currentTime/a.duration;let li=0;for(let j=0;j<bounds.length;j++)if(f>=bounds[j])li=j;
        if(li!==Voice.curLine){Voice.curLine=li;onLine(li)}hl(Math.min(totalW-1,Math.floor(f*totalW)))};
      a.onended=()=>{if(Voice.mode==="gem"&&Voice.slide===i)endNarr()};
      await a.play();
      if(cur&&i+1<cur.slides.length)FDVoice.prefetch(narr(cur.p,i+1).join(" "));
      return}
    catch(e){if(!Voice.playing||Voice.slide!==i)return;if(e&&e.name==="NotAllowedError"){Voice.mode="sim";simulate(lines,i);toast("Touchez la page une fois pour entendre la voix de Pixel.");return}}}
  if("speechSynthesis" in window){Voice.mode="web";
    try{speechSynthesis.cancel();const vs=speechSynthesis.getVoices();Voice.frVoice=Voice.frVoice||vs.find(v=>/^fr/i.test(v.lang))||null;
      lines.forEach((t,j)=>{const u=new SpeechSynthesisUtterance(t);u.lang="fr-FR";if(Voice.frVoice)u.voice=Voice.frVoice;u.rate=S.rate;
        u.onstart=()=>{Voice.started=true;if(!Voice.playing||Voice.slide!==i)return;onLine(j);let w=0;clearInterval(Voice.timer);Voice.timer=setInterval(()=>{if(!Voice.playing||Voice.slide!==i||w>=Voice.counts[j]-1){clearInterval(Voice.timer);return}w++;hl(Voice.starts[j]+w)},Math.round(400/S.rate))};
        u.onboundary=e=>{if(!Voice.playing||Voice.slide!==i||e.name==="sentence")return;clearInterval(Voice.timer);const n=words(t.slice(0,e.charIndex)).length;hl(Voice.starts[j]+Math.min(n,Voice.counts[j]-1))};
        if(j===lines.length-1)u.onend=()=>{if(Voice.mode==="web"&&Voice.slide===i)endNarr()};
        u.onerror=()=>{};speechSynthesis.speak(u)});
      Voice.started=false;setTimeout(()=>{if(Voice.playing&&Voice.mode==="web"&&Voice.slide===i&&!Voice.started){try{speechSynthesis.cancel()}catch(e){}Voice.mode="sim";simulate(lines,i)}},2200);
      return}catch(e){}}
  Voice.mode="sim";simulate(lines,i);
}
function simulate(lines,i){let w=0;const total=Voice.starts[lines.length-1]+Voice.counts[lines.length-1];clearInterval(Voice.timer);
  Voice.timer=setInterval(()=>{if(!Voice.playing||Voice.slide!==i){clearInterval(Voice.timer);return}
    const li=Voice.starts.findIndex((s,j)=>w>=s&&w<s+Voice.counts[j]);if(li>=0&&w===Voice.starts[li])onLine(li);hl(w);w++;if(w>total){endNarr()}},Math.round(390/S.rate))}

/* ---------- live + recording ---------- */
function logEv(e,v){if(!S.log)return;const last=S.log.ev[S.log.ev.length-1];if(e==="slide"&&last&&last.e==="slide"&&last.v===v)return;S.log.ev.push({t:Date.now(),e,v:v??null});S.log.dirty=true}
let logBusy=false;
async function saveLog(){const L=S.log;if(!L||!S.db||logBusy)return;logBusy=true;L.dirty=false;
  try{await S.db.doc("logs/"+L.id).set({k:L.k,start:L.start,end:L.end||Date.now(),ev:L.ev.slice(-800)})}catch(e){}logBusy=false}
setInterval(()=>{if(S.log&&S.log.dirty)saveLog()},60000);
let liveBusy=false;
async function writeLive(patch){if(!S.db||!S.teacher)return;
  if(patch.active===true&&(!S.log||S.log.k!==patch.key)){if(S.log){S.log.end=Date.now();saveLog()}S.log={id:String(patch.key)+"_"+Date.now(),k:patch.key,start:Date.now(),ev:[]};logEv("slide",patch.slide||0)}
  else if(patch.slide!=null&&S.log)logEv("slide",patch.slide);
  if(patch.active===false&&S.log){S.log.end=Date.now();saveLog();S.log=null}
  S.live=Object.assign({},S.live,patch);if(liveBusy){writeLive.pending=true;return}liveBusy=true;
  try{await S.db.doc("live/current").set(S.live)}catch(e){toast("Impossible de diffuser : vérifiez vos droits sur la page.")}
  liveBusy=false;if(writeLive.pending){writeLive.pending=false;writeLive({})}}
function onLive(v){const was=S.live||{};S.live=v||{};renderClassHead();
  if(!S.teacher&&S.live.active&&(!was.active||was.key!==S.live.key))showCall(meetFor(S.live.key),true);
  if(S.teacher)return;
  const px=S.live.pixel;
  if(S.pxSeen===undefined)S.pxSeen=px?px.at:0;
  else if(px&&px.at!==S.pxSeen){S.pxSeen=px.at;handlePixel(px)}
  const p=parseKey(S.view);
  if(S.live.active&&S.follow){
    if(S.live.key!==S.view&&(was.key!==S.live.key||!was.active)){toast("Le cours en direct commence : "+label(S.live.key));location.hash=S.live.key;return}
    if(p&&S.live.key===S.view&&cur&&S.live.slide!==S.slide)cur.go(S.live.slide||0)}
  if(was.active!==S.live.active||was.key!==S.live.key){if(!p||S.view==="accueil")route()}}

function handlePixel(px){if(typeof px.k!=="string"||!parseKey(px.k))return;const sl=Math.max(0,Math.min(12,+px.slide||0));
  if(px.stop){stopNarr();return}
  const run=()=>{if(!cur||cur.p.k!==px.k)return;const moved=S.slide!==sl;if(moved)cur.go(sl);setTimeout(()=>{if(cur&&cur.p.k===px.k)narrate(sl,{local:true})},moved?700:60)};
  if(S.view!==px.k){location.hash=px.k;setTimeout(run,600)}else run()}
/* ---------- classroom: presence, call, chat ---------- */
const CL=$("classroom");
function placeClassroom(){const slot=$("slot");if(slot){slot.appendChild(CL);CL.classList.add("docked");CL.classList.remove("open")}else{document.body.appendChild(CL);CL.classList.remove("docked")}renderClassHead();renderChat()}
$("classBtn").onclick=()=>{if(CL.classList.contains("docked")){CL.scrollIntoView({behavior:"smooth",block:"start"});$("chatIn").focus()}else{CL.classList.toggle("open");if(CL.classList.contains("open")){$("drawer").classList.remove("open");markRead();setTimeout(()=>$("chatIn").focus(),200)}}};
$("classClose").onclick=()=>{CL.classList.remove("open")};
function meetDetails(){const c=S.config||{},id=String(c.meetId||"").slice(0,40),pw=String(c.meetPwd||"").slice(0,40),note=String(c.meetNote||"").slice(0,300);
  if(!id&&!pw&&!note)return "";return `<div class="note small" style="margin-top:8px">${id?`<div><strong>ID de réunion :</strong> ${esc(id)}</div>`:""}${pw?`<div><strong>Code secret :</strong> ${esc(pw)}</div>`:""}${note?`<div style="margin-top:4px">${esc(note)}</div>`:""}</div>`}
function instantMeeting(a){if(!S.teacher)return;const url=newJitsi();a.href=url;
  if(!S.db){toast("Enregistrement indisponible sans base de données : utilisez les variables Vercel (voir README).");return}
  (async()=>{try{S.config=Object.assign({},S.config,{meetUrl:url,meetId:"",meetPwd:"",meetNote:"Réunion créée par votre enseignant : cliquez sur « Rejoindre » pour vous connecter."});
    await S.db.doc("config/main").set(S.config);
    await S.db.collection("chat").add({uid:S.uid||"",role:"teacher",text:"",zoom:{url,id:"",pwd:""},at:Date.now()});
    toast("Réunion créée et envoyée à "+SN()+".");renderClassHead();if($("meet")&&S.view==="enseignant")renderTeacher()}catch(e){toast("Envoi impossible.")}})()}
function renderClassHead(){
  const k=S.live&&S.live.active?S.live.key:(parseKey(S.view)?S.view:null),url=meetFor(k);
  $("liveDot").className="dot"+(S.live&&S.live.active?" live":"");
  $("classClose").classList.toggle("hide",CL.classList.contains("docked"));
  const det=meetDetails();
  $("callBox").innerHTML=url?`<a class="btn pri call" href="${esc(url)}" target="_blank" rel="noopener"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3z"/></svg> Rejoindre ${/zoom\./i.test(url)?"la réunion Zoom":"la réunion"}</a>${det}<p class="small muted" style="margin:6px 0 0">La réunion s'ouvre dans un nouvel onglet ou dans l'application Zoom. Gardez cet onglet ouvert pour les diapos et le chat.</p>`
    :det?`<p class="small" style="margin:0"><strong>Réunion :</strong> ouvrez Zoom et entrez ces informations.</p>${det}`
    :`<p class="small muted" style="margin:0">${S.teacher?"Ajoutez le lien ou les informations de votre réunion Zoom dans l'Espace enseignant (ou « Partager une réunion Zoom » ci-dessous).":"Les informations pour rejoindre la réunion apparaîtront ici dès que votre enseignant les aura ajoutées."}</p>`;
  $("classActs").innerHTML=S.teacher?`<a class="btn pri" id="instMeet" href="#" target="_blank" rel="noopener"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg> Créer la réunion</a><button id="zOpen"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3z"/></svg> Lien Zoom</button>`+(S.live&&S.live.active?`<span class="pill"><i class="dot live"></i>En direct : ${esc(label(S.live.key))}</span>`:""):`<button id="hand"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12.5V6a1.5 1.5 0 0 1 3 0v5M11 10.5V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.6 7-6.5 7-3 0-4.6-1.8-5.5-4l-1.3-3.4a1.5 1.5 0 0 1 2.7-1.2z"/></svg> Lever la main</button>`;
  if($("instMeet"))$("instMeet").onclick=e=>instantMeeting(e.currentTarget);
  if($("zOpen"))$("zOpen").onclick=()=>{$("zForm").classList.toggle("hide");if(!$("zForm").classList.contains("hide")){$("zUrl").value=S.config.meetUrl||"";$("zUrl").focus()}};
  if(!S.teacher)$("zForm").classList.add("hide");
  if($("hand"))$("hand").onclick=()=>{if(!S.room)return toast("Indisponible dans cette vue.");S.room.emit("hand",{at:Date.now()}).then(()=>toast("Main levée : votre enseignant est prévenu.")).catch(()=>toast("Impossible pour le moment."))};
  renderPresence();
}
function renderPresence(){
  const others=(S.peers||[]).filter(p=>!p.sameTab&&p.kind==="viewer");
  const find=r=>others.find(p=>p.presence&&p.presence.role===r);
  $("nS").textContent=SN();const T=S.teacher?{me:1}:find("teacher"),St=!S.teacher?{me:1}:find("student");
  const desc=p=>p?(p.me?"vous · "+(where()||"en ligne"):String((p.presence&&p.presence.at)||"en ligne").slice(0,60)):"hors ligne";
  $("dT").className="dot"+(T?" on":"");$("sT").textContent=desc(T);
  $("dS").className="dot"+(St?" on":"");$("sS").textContent=(S.teacher&&S.handUntil>Date.now()?"✋ main levée · ":"")+desc(St);
  const ty=others.find(p=>p.presence&&p.presence.typing);$("typing").textContent=ty?((ty.presence.role==="teacher"?"L'enseignant":SN())+" écrit…"):"";
}
function where(){const p=parseKey(S.view);return p?label(p.k)+" · diapo "+(S.slide+1):S.view==="enseignant"?"espace enseignant":"accueil"}
function setPresence(){if(S.room)S.room.presence({role:S.teacher?"teacher":"student",at:where()}).catch(()=>{})}
let lastRead=0;try{lastRead=+localStorage.getItem("fd-read")||0}catch(e){}
function markRead(){const last=S.chat.length?S.chat[S.chat.length-1].at:0;if(last>lastRead){lastRead=last;try{localStorage.setItem("fd-read",last)}catch(e){}}updUnread()}
function updUnread(){const n=S.chat.filter(m=>m.at>lastRead&&m.role!==(S.teacher?"teacher":"student")).length;$("unread").textContent=n;$("unread").classList.toggle("hide",!n)}
function linkify(el,text){const re=/https:\/\/[^\s<>"']+/g;let i=0,m;while((m=re.exec(text))){if(m.index>i)el.appendChild(document.createTextNode(text.slice(i,m.index)));const a=document.createElement("a");a.href=m[0];a.target="_blank";a.rel="noopener";a.textContent=m[0];if(/zoom\./i.test(m[0]))a.setAttribute("data-call","");el.appendChild(a);i=m.index+m[0].length}if(i<text.length)el.appendChild(document.createTextNode(text.slice(i)))}
function renderChat(){
  const L=$("chatList");
  if(!S.db){L.innerHTML=`<p class="small muted">Le chat sera disponible dès que la base de données sera connectée. En attendant, utilisez l'appel vidéo ou Pixel.</p>`;return}
  if(!S.chat.length){L.innerHTML=`<p class="small muted">Aucun message pour l'instant. Dites bonjour ! 👋</p>`;return}
  L.innerHTML="";
  for(const m of S.chat){const e=document.createElement("div");const mine=m.role===(S.teacher?"teacher":"student");e.className="msg "+(mine?"me":"them");
    const s=document.createElement("small");const t=new Date(m.at);s.textContent=(mine?"Moi":m.role==="teacher"?"Enseignant":m.role==="system"?"Pixel":SN())+" · "+(isNaN(t)?"":t.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}));
    const z=m.zoom&&typeof m.zoom==="object"?m.zoom:null,zu=z&&safeUrl(z.url);
    if(zu){e.className="zcard";const isZ=/zoom\./i.test(zu);const b=document.createElement("b");b.textContent=isZ?"Réunion Zoom":"Réunion vidéo";const info=document.createElement("div");info.className="zm";
      info.textContent=[z.id?"ID : "+String(z.id).slice(0,40):"",z.pwd?"Code : "+String(z.pwd).slice(0,40):""].filter(Boolean).join(" · ")||"Cliquez pour rejoindre la réunion.";
      const a=document.createElement("a");a.className="btn";a.href=zu;a.target="_blank";a.rel="noopener";a.setAttribute("data-call","");a.textContent=isZ?"Rejoindre la réunion Zoom":"Rejoindre la réunion";
      e.append(s,b,info,a);if(m.text){const t=document.createElement("div");t.className="zm";t.textContent=String(m.text).slice(0,300);e.appendChild(t)}L.appendChild(e);continue}
    e.appendChild(s);linkify(e,String(m.text||"").slice(0,1000));L.appendChild(e)}
  L.scrollTop=L.scrollHeight;
  if(CL.classList.contains("docked")||CL.classList.contains("open"))markRead();else updUnread();
}
async function sendChat(text,role){text=String(text||"").trim().slice(0,1000);if(!text)return;if(!S.db)return toast("Le chat n'est pas encore activé.");
  try{await S.db.collection("chat").add({uid:S.uid||"",role:role||(S.teacher?"teacher":"student"),text,at:Date.now()})}
  catch(e){toast(e&&e.code==="quota_exceeded"?"Le chat est plein : l'enseignant peut le vider.":"Message non envoyé : vérifiez votre connexion.")}}
function postSystem(t){if(S.teacher)sendChat(t,"system")}
$("zCancel").onclick=()=>$("zForm").classList.add("hide");
$("zForm").onsubmit=async e=>{e.preventDefault();if(!S.teacher)return;const url=$("zUrl").value.trim();
  if(!safeUrl(url))return toast("Collez un lien qui commence par https:// (lien d'invitation Zoom).");
  if(!S.db)return toast("Le chat n'est pas encore activé.");
  const zoom={url,id:$("zId").value.trim().slice(0,40),pwd:$("zPwd").value.trim().slice(0,40)};
  try{await S.db.collection("chat").add({uid:S.uid||"",role:"teacher",text:"",zoom,at:Date.now()});
    S.config=Object.assign({},S.config,{meetUrl:url,meetId:zoom.id,meetPwd:zoom.pwd});await S.db.doc("config/main").set(S.config);
    $("zForm").classList.add("hide");$("zId").value="";$("zPwd").value="";toast("Réunion Zoom envoyée à "+SN()+".");renderClassHead()}
  catch(err){toast("Envoi impossible.")}};
$("chatForm").onsubmit=e=>{e.preventDefault();const v=$("chatIn").value;$("chatIn").value="";sendChat(v);typing(false)};
let typT=null,typOn=false;function typing(on){if(!S.room||on===typOn)return;typOn=on;S.room.presence({typing:on}).catch(()=>{})}
$("chatIn").addEventListener("input",()=>{typing(true);clearTimeout(typT);typT=setTimeout(()=>typing(false),2500)});

/* ---------- teacher ---------- */
function renderTeacher(){
  const opts=ALL.map(k=>{const p=parseKey(k);return `<option value="${k}">${esc(label(k))} — ${esc(p.day.t)}</option>`}).join("");
  const live=S.live&&S.live.active?parseKey(S.live.key):null;
  app.innerHTML=`<section class="band"><div class="wrap">
    <div class="lbar"><a class="btn ghost" href="#accueil">←</a><h2>Espace enseignant</h2></div>
    ${!S.db?`<p class="note">Mode simple : pas de base de données. Le lien de réunion, le nom de l'élève et la date se règlent dans les variables Vercel (VITE_MEETING_URL…), ou connectez Supabase pour tout activer (voir README).</p>`:""}
    <div class="grid2">
      <div class="panel"><h3>Appel vidéo et calendrier</h3>
        <p class="small muted" style="margin:0">Le plus simple : dans la Salle de classe, cliquez sur « Lien Zoom » et collez le lien de votre réunion. Il part dans le chat et devient le lien des boutons « Rejoindre ». Vous pouvez aussi le coller ici.</p>
        <label for="meet">Lien de la réunion Zoom (https://…)</label><input id="meet" value="${esc(S.config.meetUrl||"")}" placeholder="https://us05web.zoom.us/j/123456789?pwd=…">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label for="meetId">ID de réunion</label><input id="meetId" maxlength="40" value="${esc(S.config.meetId||"")}" placeholder="812 3456 7890"></div><div><label for="meetPwd">Code secret</label><input id="meetPwd" maxlength="40" value="${esc(S.config.meetPwd||"")}" placeholder="abc123"></div></div>
        <label for="meetNote">Message pour l'élève (facultatif)</label><input id="meetNote" maxlength="300" value="${esc(S.config.meetNote||"")}" placeholder="Ex. : la réunion ouvre à 17h55, activez votre caméra.">
        <div class="row" style="margin-top:8px"><a class="btn pri" id="instMeet2" href="#" target="_blank" rel="noopener"><svg class="ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg> Créer une réunion automatique</a><button type="button" id="meetClear">Effacer les infos de réunion</button></div>
        <p class="small muted" style="margin:6px 0 0">La réunion automatique s'ouvre chez vous et le lien part tout de suite chez ${esc(SN())}. Sur meet.jit.si, la personne qui ouvre la salle en premier peut devoir se connecter (Google, GitHub…) : ouvrez-la avant votre élève.</p>
                <label for="sname">Nom de votre élève</label><input id="sname" value="${esc(S.config.studentName||"Madame Salomé")}" maxlength="40">
        <label for="start">Date du premier lundi de formation</label><input id="start" type="date" value="${esc(S.config.startDate||"")}">
        <div class="row"><button class="pri" id="saveCfg">Enregistrer</button></div></div>
      <div class="panel"><h3>Cours en direct</h3>
        <p class="small muted" style="margin:0">En direct, les diapositives de l'élève suivent les vôtres, et le bouton « 📣 Pour les deux » fait parler Pixel sur les deux écrans.</p>
        <p><span class="pill"><i class="dot ${live?"live":""}"></i>${live?`En direct : ${esc(label(live.k))} — ${esc(live.day.t)}`:"Aucun cours en direct"}</span></p>
        <label for="liveSel">Séance</label><select id="liveSel">${opts}</select>
        <div class="row"><a class="btn pri" id="startLive" href="#" target="_blank" rel="noopener" data-call>▶ Démarrer le direct + ouvrir l'appel</a>${live?'<button id="stopLive">Arrêter</button>':""}</div></div>
      <div class="panel"><h3>Message ou consigne par séance</h3>
        <label for="noteSel">Séance</label><select id="noteSel">${opts}</select>
        <label for="noteTxt">Message affiché à l'élève</label><textarea id="noteTxt" placeholder="Ex. : apporte tes photos de produits pour l'exercice."></textarea>
        <label for="noteUrl">Lien d'appel spécifique (facultatif)</label><input id="noteUrl" placeholder="https://…">
        <div class="row"><button class="pri" id="saveNote">Enregistrer le message</button></div></div>
      <div class="panel"><h3>Inviter votre élève</h3>
        <p class="small" style="margin:0">Donnez à votre élève l'adresse du site et son code d'accès (ou son compte Supabase si vous l'avez activé).</p>
        <div class="row"><button id="clearChat">Vider le chat</button><button id="prevOnb">Voir l'accueil de l'élève</button></div></div>
      <div class="panel" style="grid-column:1/-1"><h3>Enregistrer la vidéo de l'appel</h3>
        <p class="small" style="margin:0">La page enregistre automatiquement le déroulé de chaque cours en direct (voir « Séances enregistrées » plus bas). Pour garder aussi l'image et le son, lancez l'enregistrement dans Zoom : bouton « Enregistrer » en bas de la fenêtre (enregistrement sur votre ordinateur avec l'application Zoom ; dans le cloud selon votre abonnement). Prévenez toujours votre élève avant d'enregistrer.</p></div>
    </div>
    <h2 style="font-size:28px;margin:34px 0 14px">Questions de ${esc(SN())}</h2>
    <p class="small muted" style="margin:-6px 0 14px">Chaque question posée à Pixel arrive ici avec sa réponse. Complétez ou corrigez : votre réponse s'affiche chez votre élève et dans le chat.</p>
    <div id="qList"></div>
    <h2 style="font-size:28px;margin:34px 0 14px">Séances enregistrées</h2>
    <p class="small muted" style="margin:-6px 0 14px">Chaque cours en direct est enregistré : diapos montrées et à quelle heure, mains levées, messages, questions et travail rendu. Téléchargez le compte-rendu en PDF.</p>
    <div id="logList"></div>
    <h2 style="font-size:28px;margin:34px 0 14px">Suivi de ${esc(SN())}</h2>
    <div id="studs"></div>
  </div></section>`;
  const nk=todayKey()||(live&&live.k)||nextKey();$("liveSel").value=nk;$("noteSel").value=nk;
  const loadNote=()=>{const n=S.notes[$("noteSel").value]||{};$("noteTxt").value=n.note||"";$("noteUrl").value=n.url||""};loadNote();
  $("noteSel").onchange=loadNote;
  $("instMeet2").onclick=e=>instantMeeting(e.currentTarget);
  $("meetClear").onclick=()=>{["meet","meetId","meetPwd","meetNote"].forEach(i=>$(i).value="");toast("Infos effacées : cliquez sur Enregistrer.")};
  $("saveCfg").onclick=async()=>{const u=$("meet").value.trim();if(u&&!safeUrl(u))return toast("Le lien doit commencer par https://");
    S.config=Object.assign({},S.config,{meetUrl:u,meetId:$("meetId").value.trim().slice(0,40),meetPwd:$("meetPwd").value.trim().slice(0,40),meetNote:$("meetNote").value.trim().slice(0,300),startDate:$("start").value,studentName:$("sname").value.trim().slice(0,40)||"Madame Salomé"});updRole();if(!S.db)return toast("Enregistrement indisponible sans base de données : utilisez les variables Vercel (voir README).");
    try{await S.db.doc("config/main").set(S.config);toast("Réglages enregistrés.")}catch(e){toast("Échec de l'enregistrement.")}};
  $("saveNote").onclick=async()=>{const k=$("noteSel").value,u=$("noteUrl").value.trim();if(u&&!safeUrl(u))return toast("Le lien doit commencer par https://");
    const v={note:$("noteTxt").value.slice(0,1500),url:u};S.notes[k]=v;if(!S.db)return toast("Enregistrement indisponible sans base de données : utilisez les variables Vercel (voir README).");
    try{await S.db.doc("sessions/"+k).set(v);toast("Message enregistré.")}catch(e){toast("Échec de l'enregistrement.")}};
  const syncStart=()=>{const u=meetFor($("liveSel").value),a=$("startLive");if(u){a.href=u;a.target="_blank";a.setAttribute("data-call","")}else{a.setAttribute("href","#");a.removeAttribute("target");a.removeAttribute("data-call")}a.textContent=u?"▶ Démarrer le direct + ouvrir l'appel":"▶ Démarrer le direct"};syncStart();$("liveSel").addEventListener("change",syncStart);
  $("startLive").onclick=async e=>{if(!meetFor($("liveSel").value))e.preventDefault();const k=$("liveSel").value;await writeLive({active:true,key:k,slide:0,started:new Date().toISOString()});postSystem("Le cours « "+parseKey(k).day.t+" » commence ! Rejoignez la réunion Zoom avec le bouton « Rejoindre ».");location.hash=k};
  if($("stopLive"))$("stopLive").onclick=async()=>{await writeLive({active:false});renderTeacher()};
  $("clearChat").onclick=async()=>{if(!S.db)return;const b=$("clearChat");if(b.dataset.c!=="1"){b.dataset.c="1";b.textContent="Confirmer : tout effacer";return}
    b.disabled=true;try{const q=await S.db.collection("chat").get();for(const d of q.docs)await S.db.collection("chat").doc(d.id).delete();toast("Chat vidé.")}catch(e){toast("Impossible de vider le chat.")}b.disabled=false;b.dataset.c="";b.textContent="Vider le chat"};
  $("prevOnb").onclick=()=>showOnboarding(true);
  renderStudents();renderQuestions();renderLogs();
}
function newJitsi(){return "https://meet.jit.si/FormationDigitale-"+Math.random().toString(36).slice(2,8)+Math.random().toString(36).slice(2,8)}
async function renderStudents(){
  const box=$("studs");if(!box)return;
  if(!S.db){box.innerHTML='<p class="muted">Disponible une fois Supabase connecté (voir README).</p>';return}
  if(!S.students.length){box.innerHTML='<p class="muted">Votre élève n\'a pas encore enregistré de progression.</p>';return}
  const ids=S.students.map(s=>s.id);try{if(S.user&&S.user.profiles){const ps=await S.user.profiles(ids);for(const id of ids)S.names[id]=(ps&&ps[id]&&ps[id].name)||""}}catch(e){}
  const rows=S.students.map(s=>{const v=s.v||{},done=Object.keys(v.done||{}).length,qz=Object.values(v.quiz||{}),avg=qz.length?(qz.reduce((a,b)=>a+(+b||0),0)/(qz.length*3)*100).toFixed(0)+" %":"—";
    const rend=Object.entries(v.rendus||{}).filter(([,r])=>r&&r.text).sort((a,b)=>String(b[1].at||"").localeCompare(String(a[1].at||"")));return {s,done,avg,rend}});
  box.innerHTML=`<table class="stack"><thead><tr><th>Élève</th><th>Séances terminées</th><th>Réussite aux quiz</th><th>Rendus</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(S.names[r.s.id]||"Élève")}</td><td class="n">${r.done} / 60</td><td class="n">${r.avg}</td><td>${r.rend.length?r.rend.slice(0,8).map(x=>`<p class="small" style="margin:0 0 6px"><strong>${esc(label(x[0]))}</strong> — ${esc(String(x[1].text).slice(0,300))}</p>`).join(""):"—"}</td></tr>`).join("")}</tbody></table>`;
}

/* ---------- questions (teacher) ---------- */
let tSubs=false;
function startTeacherSubs(){const db=S.db;if(!db||tSubs)return;tSubs=true;
  db.collection("logs").orderBy("start","desc").limit(60).onSnapshot(q=>{S.logs=q.docs.map(d=>Object.assign({id:d.id},d.data()));if(S.view==="enseignant")renderLogs()},()=>{});
  db.collection("progress").onSnapshot(q=>{S.students=q.docs.map(d=>({id:d.id,v:d.data()}));if(S.view==="enseignant")renderStudents()},()=>{})}
function updQBadge(){const n=S.teacher?S.questions.filter(x=>!x.reply).length:0;$("qBadge").textContent=n;$("qBadge").classList.toggle("hide",!n)}
function renderQuestions(){const box=$("qList");if(!box)return;
  if(!S.db){box.innerHTML='<p class="muted">Disponible une fois Supabase connecté (voir README).</p>';return}
  if(!S.questions.length){box.innerHTML='<p class="muted">Aucune question pour l\'instant.</p>';return}
  const open=document.activeElement&&document.activeElement.closest(".qcard textarea");if(open)return;
  box.innerHTML=S.questions.slice(0,30).map(x=>{const t=new Date(x.at);return `<div class="qcard" data-q="${esc(x.id)}"><div class="meta">${esc(label(x.k)||"Hors séance")} · ${esc(t.toLocaleDateString("fr-FR",{day:"numeric",month:"short"}))} ${esc(t.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}))}${x.reply?" · ✓ répondu":""}</div>
    <div class="qq">${esc(x.q)}</div>${x.a?`<details><summary>Réponse de Pixel</summary><p style="white-space:pre-wrap">${esc(x.a)}</p></details>`:""}
    ${x.reply?`<div class="rep"><strong>Votre réponse :</strong> ${esc(x.reply)}</div>`:`<textarea placeholder="Votre réponse à ${esc(SN())}…" maxlength="2000"></textarea><div class="row" style="margin-top:8px"><button class="pri" data-reply>Répondre</button></div>`}</div>`}).join("");
  box.querySelectorAll("[data-reply]").forEach(b=>b.onclick=async()=>{const c=b.closest(".qcard"),id=c.dataset.q,txt=c.querySelector("textarea").value.trim().slice(0,2000);if(!txt)return toast("Écrivez une réponse.");
    const x=S.questions.find(y=>y.id===id);b.disabled=true;
    try{await S.db.collection("questions").doc(id).update({reply:txt,replyAt:Date.now()});await sendChat("Réponse à votre question « "+String(x?x.q:"").slice(0,80)+" » : "+txt);toast("Réponse envoyée à "+SN()+".")}catch(e){toast("Envoi impossible.");b.disabled=false}})}
function renderLogs(){const box=$("logList");if(!box)return;
  if(!S.logs.length){box.innerHTML='<p class="muted">Aucune séance enregistrée. Lancez un cours en direct pour commencer l\'enregistrement.</p>';return}
  box.innerHTML=S.logs.map(L=>{const p=parseKey(L.k),t=new Date(L.start),dur=Math.max(1,Math.round(((L.end||L.start)-L.start)/60000));
    return `<div class="logrow"><span><strong>${esc(label(L.k))} — ${esc(p?p.day.t:"")}</strong><br><small class="muted">${esc(t.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}))} · ${esc(t.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}))} · ${dur} min</small></span><button data-log="${esc(L.id)}">Compte-rendu PDF</button></div>`}).join("");
  box.querySelectorAll("[data-log]").forEach(b=>b.onclick=()=>reportPDF(S.logs.find(L=>L.id===b.dataset.log)))}
async function reportPDF(L){if(!L)return;
  if(!S.downloads)return toast("Le téléchargement n'est pas disponible dans cette vue.");
  if(!window.jspdf)return toast("Le générateur PDF n'a pas pu se charger.");
  const p=parseKey(L.k),{jsPDF}=window.jspdf,doc=new jsPDF({unit:"mm",format:"a4"}),W=210,M=18,CW=W-2*M;let y=0;const G=[0,168,98];
  const hm=t=>new Date(t).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
  const need=h=>{if(y+h>282){doc.addPage();y=20}};
  const para=(t,size=10.5,style="normal",col=[30,30,30],gap=1.2)=>{doc.setFont("helvetica",style);doc.setFontSize(size);doc.setTextColor(...col);for(const l of doc.splitTextToSize(pdfTxt(t),CW)){need(size*.45);doc.text(l,M,y);y+=size*.45}y+=gap};
  const h2=t=>{need(14);y+=3;doc.setFillColor(...G);doc.rect(M,y-4,2.2,6,"F");doc.setFont("helvetica","bold");doc.setFontSize(13);doc.setTextColor(11,11,16);doc.text(pdfTxt(t),M+5,y+.6);y+=8};
  const end=L.end||L.start;
  doc.setFillColor(...G);doc.rect(0,0,W,46,"F");doc.setTextColor(255,255,255);doc.setFont("helvetica","normal");doc.setFontSize(10);doc.text(pdfTxt("Compte-rendu de séance  |  "+label(L.k)+"  |  "+SN()),M,14);
  doc.setFont("helvetica","bold");doc.setFontSize(20);doc.text(doc.splitTextToSize(pdfTxt(p?p.day.t:L.k),CW),M,27);y=56;
  para(new Date(L.start).toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})+" - de "+hm(L.start)+" à "+hm(end)+" ("+Math.max(1,Math.round((end-L.start)/60000))+" min)",11,"bold",[30,30,30],2);
  h2("Déroulé des diapositives");(L.ev||[]).filter(e=>e.e==="slide").forEach(e=>para(hm(e.t)+"   Diapo "+(e.v+1)+" - "+(p?slideTitle(p,e.v):""),10,"normal",[50,50,50],0.4));
  const marks=(L.ev||[]).filter(e=>e.e!=="slide");h2("Moments clés");if(!marks.length)para("Aucun.",10,"italic",[110,110,110]);marks.forEach(e=>para(hm(e.t)+"   "+(e.e==="hand"?SN()+" a levé la main":"Pixel a expliqué la diapo "+((e.v||0)+1)+" sur les deux écrans"),10,"normal",[50,50,50],0.4));
  const chat=S.chat.filter(m=>m.at>=L.start-60000&&m.at<=end+60000);h2("Messages du chat");if(!chat.length)para("Aucun message.",10,"italic",[110,110,110]);
  chat.forEach(m=>para(hm(m.at)+"   "+(m.role==="teacher"?"Enseignant":m.role==="system"?"Pixel":SN())+" : "+m.text,10,"normal",[50,50,50],0.6));
  const qs=S.questions.filter(x=>x.at>=L.start-60000&&x.at<=end+60000).reverse();h2("Questions posées");if(!qs.length)para("Aucune question.",10,"italic",[110,110,110]);
  qs.forEach(x=>{para(hm(x.at)+"   "+x.q,10.5,"bold",[11,11,16],0.4);if(x.a)para("Pixel : "+x.a.slice(0,900),9.5,"normal",[80,80,80],0.4);para("Enseignant : "+(x.reply||"pas encore de réponse"),9.5,"italic",[0,120,70],1.6)});
  const st=S.students[0]&&S.students[0].v||{};h2("Travail de "+SN());
  para("Séance marquée terminée : "+((st.done||{})[L.k]?"oui":"non"),10,"normal",[50,50,50],0.4);
  para("Quiz : "+(((st.quiz||{})[L.k]!=null)?(st.quiz[L.k]+" / 3"):"non fait"),10,"normal",[50,50,50],0.4);
  const r=(st.rendus||{})[L.k];para("Rendu : "+(r&&r.text?r.text:"aucun"),10,"normal",[50,50,50],1);
  para("La vidéo de l'appel s'enregistre dans l'outil d'appel (Zoom).",9,"italic",[120,120,120],0);
  const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(8.5);doc.setTextColor(140,140,140);doc.text(i+" / "+n,W-M,291,{align:"right"})}
  try{await S.downloads.save({filename:"Compte-rendu-"+L.k.replace("s","S")+"-"+new Date(L.start).toISOString().slice(0,10)+".pdf",data:doc.output("blob")})}catch(e){if(e&&e.code!=="declined")toast("Téléchargement impossible pour le moment.")}}

/* ---------- call corner ---------- */
function showCall(url,invite){if(!url)return;const dd=$("cmDet");if(dd)dd.innerHTML=meetDetails().replace('class="note small"','class="small" style="background:#1d1d24;border-radius:10px;padding:8px 10px"');const c=$("callMini");$("cmOpen").href=url;const zm=/zoom\./i.test(url);$("cmOpen").textContent=invite?(zm?"Rejoindre la réunion Zoom":"Rejoindre la réunion"):(zm?"Revenir sur Zoom":"Revenir à la réunion");
  $("cmT").textContent=invite?(S.teacher?"Votre cours est en direct":"Votre enseignant vous attend"):"Appel en cours";
  $("cmShare").open=!!S.teacher;c.classList.remove("hide","min")}
document.addEventListener("click",e=>{const a=e.target.closest("a.call,a[data-call]");if(a&&a.href)setTimeout(()=>showCall(a.href,false),50);if(e.target.closest("#cmOpen"))setTimeout(()=>showCall($("cmOpen").href,false),50)});
$("cmMin").onclick=()=>$("callMini").classList.toggle("min");
$("cmX").onclick=()=>$("callMini").classList.add("hide");

/* ---------- onboarding + guided tour ---------- */
function sayPixel(text,px){stopNarr();const on=v=>{if(px)px.classList.toggle("talk",v)};
  const web=()=>{if(!("speechSynthesis" in window))return mime();try{if(speechSynthesis.speaking||speechSynthesis.pending)speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="fr-FR";const v=speechSynthesis.getVoices().find(v=>/^fr/i.test(v.lang));if(v)u.voice=v;u.rate=S.rate;let started=false;u.onstart=()=>{started=true;on(true)};u.onend=u.onerror=()=>on(false);on(true);speechSynthesis.speak(u);setTimeout(()=>{if(!started&&!speechSynthesis.speaking){on(false);mime()}},2500)}catch(e){mime()}};
  const mime=()=>{on(true);clearTimeout(sayPixel.t);sayPixel.t=setTimeout(()=>on(false),Math.min(12000,text.length*55))};
  if(window.FDVoice){stopSay();on(true);FDVoice.load(text).then(url=>{const a=sayPixel.a||(sayPixel.a=new Audio());a.src=url;a.playbackRate=S.rate;a.onended=()=>on(false);return a.play()}).catch(()=>{on(false);web()});return}
  if(S.tts){on(true);S.tts.speak(text,{language:"fr",voice:"airy",rate:S.rate}).then(()=>on(false)).catch(e=>{on(false);const c=e&&e.code;if(c==="stopped")return;if(c==="not_granted"){S.tts=null;mime();return}web()});return}
  web()}
function stopSay(){try{sayPixel.a&&sayPixel.a.pause()}catch(e){}try{if(S.tts&&S.tts.active&&S.tts.active())S.tts.stop().catch(()=>{})}catch(e){}try{speechSynthesis.cancel()}catch(e){}}
function showOnboarding(preview){const o=$("onb"),name=SN();$("onbPix").innerHTML=pixelSVG("wave");
  const title="Bienvenue, "+name+" !";let ci=0;$("onbT").innerHTML=title.split(" ").map(w=>`<span style="white-space:nowrap;animation:none">${[...w].map(c=>`<span style="animation-delay:${(.6+(ci++)*.045).toFixed(2)}s">${esc(c)}</span>`).join("")}</span>`).join(" ");
  $("onbP").textContent="Je suis Pixel, votre tuteur. Pendant 12 semaines, je vous accompagne avec votre enseignant. Laissez-moi vous faire visiter la plateforme : ça prend une minute.";
  $("conf").innerHTML=Array.from({length:40},(_,i)=>`<i style="left:${(i*37)%100}%;background:${["#ffd34d","#ffffff","#ff8fa3","#7dffc2"][i%4]};animation-duration:${(3+(i%5)*.7).toFixed(1)}s;animation-delay:${((i%9)*.35).toFixed(2)}s"></i>`).join("");
  o.dataset.preview=preview?"1":"";o.classList.remove("hide");setTimeout(()=>$("onbGo").focus(),400)}
function markOnb(){if($("onb").dataset.preview)return;S.prog.onb=true;try{localStorage.setItem("fd-onb","1")}catch(e){}saveProg()}
$("onbGo").onclick=()=>{$("onb").classList.add("hide");markOnb();if(location.hash&&location.hash!=="#accueil"){history.replaceState(null,"","#accueil");route()}startTour("home")};
$("onbSkip").onclick=()=>{$("onb").classList.add("hide");markOnb()};
const TOURS={home:[
  {t:"Bienvenue !",x:()=>`Bonjour ${SN()} ! Je suis Pixel. Voici votre plateforme de formation. En quelques étapes, je vous montre où tout se trouve.`},
  {sel:".welcome",t:"Votre prochaine séance",x:()=>"Ici, vous retrouvez la séance du jour, du lundi au vendredi de 18 heures à 20 heures. Cliquez sur « Ouvrir le cours » pour commencer."},
  {sel:".tabs",t:"Les 12 semaines",x:()=>"Naviguez entre les douze semaines du programme. Une pastille verte apparaît quand une semaine est terminée."},
  {sel:".days",t:"Les séances",x:()=>"Chaque carte est une séance de deux heures. Le bouton PDF télécharge le cours complet pour réviser."},
  {sel:"#classBtn",t:"La salle de classe",x:()=>"Ici, vous retrouvez votre enseignant : l'appel vidéo, le chat et le bouton pour lever la main."},
  {sel:"#aiBtn",t:"Posez vos questions",x:()=>"Une question ? Posez-la-moi à tout moment. Je réponds tout de suite, et votre question est aussi envoyée à votre enseignant, qui peut compléter ma réponse."},
  {t:"C'est parti !",x:()=>"Pendant les cours, je lis chaque diapositive à voix haute. Ouvrez votre première séance : je vous montrerai les commandes du cours."}],
 lesson:[
  {sel:"#deck",t:"Les diapositives",x:()=>"Voici le cours, comme une présentation. Avancez avec les flèches ou les points en dessous. Le bouton plein écran agrandit les diapos."},
  {sel:".tutor",t:"Pixel vous explique",x:()=>"Ici, c'est moi ! Je lis chaque diapo à voix haute, avec les sous-titres. Vous pouvez m'arrêter, changer ma vitesse ou couper la lecture automatique."},
  {sel:"#callBox",t:"L'appel vidéo",x:()=>"Cliquez ici pour retrouver votre enseignant en vidéo. Une petite fenêtre vous explique comment placer la vidéo dans un coin de l'écran, pendant qu'il partage son écran."},
  {sel:"#hand",t:"Lever la main",x:()=>"Pendant le cours, levez la main pour poser une question : votre enseignant est prévenu tout de suite."},
  {sel:"#chatForm",t:"Le chat",x:()=>"Écrivez ici à votre enseignant : les messages arrivent en direct des deux côtés."},
  {t:"Bon cours !",x:()=>`Tout est prêt, ${SN()} ! Bonne séance, et n'hésitez pas à me poser vos questions.`}]};
let TR=null;
function startTour(name){const steps=TOURS[name].filter(st=>!st.sel||document.querySelector(st.sel));if(!steps.length)return;TR={i:0,steps};$("tourPix").innerHTML=pixelSVG();showStep()}
function showStep(){const st=TR.steps[TR.i],el=st.sel&&document.querySelector(st.sel);
  $("tourT").textContent=st.t;$("tourX").textContent=st.x();$("tourN").textContent=(TR.i+1)+" / "+TR.steps.length;$("tourPrev").disabled=!TR.i;$("tourNext").textContent=TR.i===TR.steps.length-1?"Terminer ✓":"Suivant →";
  $("tour").classList.remove("hide");$("spot").classList.remove("hide");
  if(el){el.scrollIntoView({block:"center",behavior:"smooth"});setTimeout(placeTour,450)}else placeTour();
  placeTour();sayPixel(st.x(),$("tourPix").querySelector(".pixel"));setTimeout(()=>$("tourNext").focus(),60)}
function placeTour(){if(!TR)return;const st=TR.steps[TR.i],el=st.sel&&document.querySelector(st.sel),card=$("tour"),sp=$("spot");const W=innerWidth,H=innerHeight,cw=card.offsetWidth,ch=card.offsetHeight;
  if(!el){sp.classList.add("nol");Object.assign(sp.style,{left:W/2+"px",top:H/2+"px",width:"0px",height:"0px"});card.style.left=Math.max(12,(W-cw)/2)+"px";card.style.top=Math.max(12,(H-ch)/2)+"px";return}
  sp.classList.remove("nol");const r=el.getBoundingClientRect(),pad=8,h=Math.min(r.height+pad*2,H-24);
  Object.assign(sp.style,{left:r.left-pad+"px",top:Math.max(4,r.top-pad)+"px",width:r.width+pad*2+"px",height:h+"px"});
  let top=r.top-pad+h+14;if(top+ch>H-10)top=r.top-ch-22;if(top<10)top=Math.max(10,H-ch-12);
  card.style.top=top+"px";card.style.left=Math.min(Math.max(12,r.left+r.width/2-cw/2),W-cw-12)+"px"}
function endTour(){TR=null;stopSay();$("tour").classList.add("hide");$("spot").classList.add("hide")}
$("tourNext").onclick=()=>{if(TR.i>=TR.steps.length-1)return endTour();TR.i++;showStep()};
$("tourPrev").onclick=()=>{if(TR.i>0){TR.i--;showStep()}};
$("tourSkip").onclick=endTour;
$("tourSay").onclick=()=>{if(TR)sayPixel(TR.steps[TR.i].x(),$("tourPix").querySelector(".pixel"))};
addEventListener("resize",()=>placeTour());addEventListener("scroll",()=>{if(TR)placeTour()},{passive:true});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&TR)endTour()});

/* ---------- PDF ---------- */
const pdfTxt=s=>String(s).replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/œ/g,"oe").replace(/Œ/g,"OE").replace(/…/g,"...").replace(/[–—]/g,"-").replace(/→/g,"->").replace(/[⋯]/g,"...").replace(/[□]/g,"[ ]").replace(/✔/g,"ok").replace(/[^\x00-\xFF]/g,"").replace(/ {2,}/g," ");
async function downloadPDF(keys,all){
  if(!S.downloads)return toast("Le téléchargement n'est pas disponible dans cette vue.");
  if(!window.jspdf)return toast("Le générateur PDF n'a pas pu se charger. Réessayez plus tard.");
  const {jsPDF}=window.jspdf,doc=new jsPDF({unit:"mm",format:"a4"}),W=210,M=18,CW=W-2*M;let y=0;const G=[0,168,98];
  const need=h=>{if(y+h>282){doc.addPage();y=20}};
  const para=(t,size=10.5,style="normal",col=[30,30,30],gap=1.5)=>{doc.setFont("helvetica",style);doc.setFontSize(size);doc.setTextColor(...col);for(const l of doc.splitTextToSize(pdfTxt(t),CW)){need(size*.45);doc.text(l,M,y);y+=size*.45}y+=gap};
  const h2=t=>{need(14);y+=3;doc.setFillColor(...G);doc.rect(M,y-4,2.2,6,"F");doc.setFont("helvetica","bold");doc.setFontSize(13);doc.setTextColor(11,11,16);doc.text(pdfTxt(t),M+5,y+.6);y+=8};
  if(all){doc.setFillColor(...G);doc.rect(0,0,W,80,"F");doc.setTextColor(255,255,255);doc.setFont("helvetica","bold");doc.setFontSize(24);doc.text(doc.splitTextToSize(pdfTxt("Marketing digital, création de contenus et autonomie numérique"),CW),M,32);doc.setFontSize(12);doc.setFont("helvetica","normal");doc.text(pdfTxt("Programme complet - 12 semaines, 60 séances, du lundi au vendredi de 18h à 20h"),M,62);y=95;
    WEEKS.forEach(w=>{para("Semaine "+w.n+" - "+w.t,11,"bold",[11,11,16],0.5);para(w.days.map((d,i)=>DAYN[i]+" : "+d.t).join("  -  "),9.5,"normal",[80,80,80],2.5)})}
  keys.forEach((k,ix)=>{const p=parseKey(k);if(!p)return;const {w,d,day}=p;
    if(all||ix>0)doc.addPage();
    doc.setFillColor(...G);doc.rect(0,0,W,46,"F");doc.setTextColor(255,255,255);doc.setFont("helvetica","normal");doc.setFontSize(10);
    doc.text(pdfTxt("Semaine "+w.n+" - "+w.t+"  |  "+DAYN[d]+"  |  18h00-20h00"),M,14);
    doc.setFont("helvetica","bold");doc.setFontSize(20);doc.text(doc.splitTextToSize(pdfTxt(day.t),CW),M,27);y=56;
    para(day.d,11,"normal",[30,30,30],2);
    if(day.h){h2("Mise en situation");para(day.h,10.5,"italic",[40,40,40],1)}
    h2("Déroulé de la séance");PLAN.forEach(x=>para(x[1]+" min - "+x[0]+" : "+x[2],10,"normal",[60,60,60],0.6));y+=1;
    h2("Notions clés");day.k.forEach((c,j)=>{para((j+1)+". "+c[0],10.5,"bold",[0,120,70],0.2);para(c[1],10,"normal",[40,40,40],0.6);if(day.e[j])para("Exemple : "+day.e[j],9.5,"italic",[80,80,80],1.8)});
    h2("Démonstration pas à pas");day.s.forEach((s,i)=>para((i+1)+". "+s,10,"normal",[40,40,40],0.8));
    if(day.m.length){h2("Pièges à éviter");day.m.forEach(m=>para("- "+m,10,"normal",[150,30,30],0.8))}
    h2("Exercice pratique");para(day.ex,10.5,"normal",[30,30,30],1);
    const nt=(S.notes[k]||{}).note;if(nt){h2("Message de l'enseignant");para(nt,10,"italic",[40,40,40],1)}
    h2("Quiz de révision");day.qq.forEach((q,i)=>{para((i+1)+". "+q[0],10.5,"bold",[11,11,16],0.4);q[1].forEach((o,j)=>para("   "+String.fromCharCode(97+j)+") "+o,10,"normal",[60,60,60],0.2));para("Réponse : "+q[1][q[2]]+" - "+q[3],9.5,"italic",[0,120,70],2)});
    h2("Astuce");para(day.tip,10.5,"normal",[30,30,30],1)});
  const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFont("helvetica","normal");doc.setFontSize(8.5);doc.setTextColor(140,140,140);doc.text(pdfTxt("Formation Digitale - Marketing digital et autonomie numérique"),M,291);doc.text(i+" / "+n,W-M,291,{align:"right"})}
  const name=all?"Programme-complet-formation-digitale.pdf":"Cours-"+keys[0].replace("s","S").replace("-","-J")+"-"+pdfTxt(parseKey(keys[0]).day.t).normalize("NFD").replace(/[^\w]+/g,"-").replace(/-+$/,"")+".pdf";
  try{await S.downloads.save({filename:name,data:doc.output("blob")})}catch(e){if(e&&e.code!=="declined")toast(e&&e.code==="host_unavailable"?"Ouvrez la page dans un navigateur pour télécharger.":"Téléchargement impossible pour le moment.")}
}

/* ---------- AI assistant ---------- */
let aiP=null,hist=[],aiCtrl=null;
function setAICtx(p){aiP=p;$("aiCtx").textContent=p?label(p.k):"Programme";
  const sg=p?["Explique plus simplement","Donne un exemple au Cameroun","Posez-moi une question","Corrige mon exercice"]:["Que vais-je apprendre ?","Par quoi commencer ?","Explique le CTR et le CPC"];
  $("sugg").innerHTML=sg.map(s=>`<button type="button">${esc(s)}</button>`).join("");
  $("sugg").querySelectorAll("button").forEach(b=>b.onclick=()=>ask(b.textContent))}
function openAI(){$("drawer").classList.add("open");CL.classList.remove("open");if(!hist.length&&!$("msgs").children.length)addMsg("a","Bonjour "+SN()+" ! C'est Pixel. Posez-moi vos questions sur le cours, demandez un exemple ou faites-vous interroger. Vos questions sont aussi transmises à votre enseignant.");setTimeout(()=>$("aiIn").focus(),200)}
$("aiBtn").onclick=()=>$("drawer").classList.contains("open")?$("drawer").classList.remove("open"):openAI();
$("aiClose").onclick=()=>$("drawer").classList.remove("open");
function addMsg(r,t){const e=document.createElement("div");e.className="msg "+r;e.textContent=t;$("msgs").appendChild(e);$("msgs").scrollTop=1e9;return e}
function context(){const p=aiP;let c="Tu es Pixel, le tuteur robot (sympathique, encourageant, tu vouvoies l'apprenante et tu l'appelles "+SN()+") d'une formation en ligne de 12 semaines : « Marketing digital, création de contenus et autonomie numérique » (Windows, Canva, CapCut, réseaux sociaux, Meta Business Suite, prospection, Meta Ads, TikTok Ads, Google Ads, statistiques). L'apprenant est débutant, souvent au Cameroun (prix en FCFA). Réponds en français, simplement, avec des étapes concrètes, en 180 mots maximum sauf si on te demande plus. Texte simple sans markdown (pas d'astérisques ni de #), listes avec des tirets. Pour corriger un exercice : encourage puis donne 2 ou 3 améliorations précises.";
  if(p){const {w,d,day,k}=p;const r=(S.prog.rendus[k]||{}).text;c+=`\n\nSéance actuelle : semaine ${w.n} (${w.t}), ${DAYN[d]} — ${day.t}.\nDescription : ${day.d}\nMise en situation : ${day.h}\nNotions : ${day.k.map((x,j)=>x[0]+" : "+x[1]+" (exemple : "+(day.e[j]||"")+")").join(" | ")}\nDémonstration : ${day.s.join(" ; ")}\nPièges : ${day.m.join(" ; ")}\nExercice : ${day.ex}\nAstuce : ${day.tip}`+(r?`\nRendu actuel de l'apprenant : ${r.slice(0,1500)}`:"")}
  else c+="\n\nProgramme : "+WEEKS.map(w=>"S"+w.n+" "+w.t+" ("+w.days.map(x=>x.t).join(", ")+")").join(" ; ");return c}
async function ask(q){q=String(q||"").trim();if(!q)return;$("aiIn").value="";
  if(!S.sample){addMsg("u",q);if(S.db&&!S.teacher){try{await S.db.collection("questions").add({uid:S.uid||"",k:aiP?aiP.k:"",q:q.slice(0,1000),a:"(Pixel indisponible – réponse de l'enseignant attendue)",at:Date.now()});addMsg("a","Pixel n'est pas disponible pour le moment. Votre question a été transmise à votre enseignant : sa réponse apparaîtra ici et dans le chat.");return}catch(e){}}addMsg("a","Pixel n'est pas disponible pour le moment. Écrivez à votre enseignant dans le chat.");return}
  if(aiCtrl)aiCtrl.abort();addMsg("u",q);
  let qref=null,qset=null;if(S.db&&!S.teacher){try{qref=S.db.collection("questions").doc();qset=qref.set({uid:S.uid||"",k:aiP?aiP.k:"",q:q.slice(0,1000),a:"",at:Date.now()});addMsg("sys","📨 Transmise à votre enseignant")}catch(e){qref=null}}
  const out=addMsg("a","…");hist.push({role:"user",content:q});
  const msgs=hist.slice(-10);if(msgs[0].role!=="user")msgs.shift();const send=msgs.map((m,i)=>i===0?{role:"user",content:context()+"\n\n---\nQuestion de l'apprenant : "+m.content}:m);
  aiCtrl=new AbortController();$("aiSend").disabled=true;
  try{const r=await S.sample(send,{cache:false,signal:aiCtrl.signal,onText:({text})=>{out.textContent=text;$("msgs").scrollTop=1e9}});out.textContent=r.text||out.textContent;hist.push({role:"assistant",content:out.textContent});if(qref&&qset)qset.then(()=>qref.update({a:out.textContent.slice(0,3000)})).catch(()=>{})}
  catch(e){hist.pop();const sent=!!qref;out.textContent=(e&&e.code==="rate_limited"?"Pixel fait une petite pause (limite d'utilisation atteinte).":e&&e.code==="not_granted"?"Pixel n'est pas disponible sur ce compte.":"Pixel n'a pas pu répondre.")+(sent?" Votre question a bien été transmise à votre enseignant : sa réponse apparaîtra ici et dans le chat.":" Réessayez dans un instant ou écrivez à votre enseignant dans le chat.");if(qref&&qset)qset.then(()=>qref.update({a:"(Pixel indisponible – réponse de l'enseignant attendue)"})).catch(()=>{})}
  $("aiSend").disabled=false;aiCtrl=null}
$("aiForm").onsubmit=e=>{e.preventDefault();ask($("aiIn").value)};

/* ---------- settings / mode switch ---------- */
$("setBtn").onclick=openSettings;$("setClose").onclick=closeSettings;
$("setModal").addEventListener("click",e=>{if(e.target.id==="setModal")closeSettings()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("setModal").classList.contains("hide")){e.preventDefault();closeSettings()}});
let pinTries=0,pinLock=0;
$("pinForm").onsubmit=async e=>{e.preventDefault();if(Date.now()<pinLock){$("pinErr").textContent="Trop d'essais. Réessayez dans 30 secondes.";return}
  if(await pinOk($("pinIn").value.trim())){pinTries=0;closeSettings();setMode(true);toast("Mode enseignant activé.")}
  else{pinTries++;if(pinTries>=5){pinLock=Date.now()+30000;pinTries=0}$("pinErr").textContent="Code incorrect.";const b=$("setModal").querySelector(".box");b.classList.remove("shake");void b.offsetWidth;b.classList.add("shake");$("pinIn").select()}};
$("toStudent").onclick=()=>{closeSettings();setMode(false);toast("Mode élève activé.")};
$("goTeach").onclick=()=>closeSettings();
$("newPinForm").onsubmit=async e=>{e.preventDefault();const v=$("newPin").value.trim();if(!/^\d{4,12}$/.test(v))return toast("Le code doit contenir 4 à 12 chiffres.");
  if(!S.db)return toast("Enregistrement indisponible ici.");
  try{S.config=Object.assign({},S.config,{pinHash:await hashPin(v)});await S.db.doc("config/main").set(S.config);$("newPin").value="";toast("Nouveau code enregistré.")}catch(e){toast("Changement de code impossible sans base de données.")}};


/* ---------- Pixel compagnon : se promène, regarde, suggère ---------- */
const BD={el:$("buddy"),bub:$("bbub"),x:24,target:24,dir:1,walking:false,last:0,on:true,tgt:null,typingT:null,bubT:null,idleT:null,reduce:matchMedia("(prefers-reduced-motion: reduce)").matches};
try{BD.on=localStorage.getItem("fd-buddy")!=="0"}catch(e){}
function bdW(){return BD.el.offsetWidth||116}
function bdMax(){let right=innerWidth;const d=$("drawer"),c=$("classroom");if(d.classList.contains("open"))right=Math.min(right,d.getBoundingClientRect().left);if(c.classList.contains("open")&&!c.classList.contains("docked"))right=Math.min(right,c.getBoundingClientRect().left);return Math.max(8,right-bdW()-8)}
function bdVisible(){const block=!$("onb").classList.contains("hide")||!$("tour").classList.contains("hide")||!$("setModal").classList.contains("hide");BD.el.classList.toggle("hide2",!BD.on||block);if(!BD.on||block)bdHideBub()}
function bdWalkTo(x){BD.target=Math.min(bdMax(),Math.max(8,x));}
function bdLoop(t){if(BD.target>bdMax())BD.target=bdMax();const dt=Math.min(.05,(t-(BD.last||t))/1000);BD.last=t;
  const d=BD.target-BD.x;const sp=innerWidth<600?70:110;
  if(Math.abs(d)>2&&!BD.reduce){BD.walking=true;BD.dir=d>0?1:-1;BD.x+=Math.sign(d)*Math.min(Math.abs(d),sp*dt)}else{if(BD.reduce)BD.x=BD.target;BD.walking=false}
  BD.el.classList.toggle("walk",BD.walking);BD.el.classList.toggle("left",BD.dir<0);BD.el.style.left=BD.x+"px";
  bdLook();bdPlaceBub();requestAnimationFrame(bdLoop)}
let ptr={x:innerWidth/2,y:innerHeight/2};
addEventListener("pointermove",e=>{ptr={x:e.clientX,y:e.clientY}},{passive:true});
function bdLook(){const r=BD.el.getBoundingClientRect();if(!r.width)return;
  let tx=ptr.x,ty=ptr.y;const a=document.activeElement;
  if(a&&a.matches&&a.matches("input,textarea")&&!$("buddy").contains(a)){const ar=a.getBoundingClientRect();tx=ar.left+Math.min(ar.width,12+(a.value||"").length*7.5);ty=ar.top+ar.height/2}
  const cx=r.left+r.width/2,cy=r.top+r.height*.36;let dx=(tx-cx),dy=(ty-cy);const m=Math.hypot(dx,dy)||1;
  const k=Math.min(1,m/240);let px=dx/m*5*k,py=dy/m*4*k;if(BD.dir<0)px=-px;
  const pu=BD.el.querySelector(".pup");if(pu)pu.setAttribute("transform",`translate(${px.toFixed(1)} ${py.toFixed(1)})`);
  const hd=BD.el.querySelector(".bhead");if(hd)hd.style.transform=`rotate(${(px*1.2).toFixed(1)}deg)`}
function bdHideBub(){if(!BD.bub.classList.contains("hide"))BD.bub.classList.add("hide");clearTimeout(BD.bubT)}
function bdPlaceBub(){if(BD.bub.classList.contains("hide"))return;const r=BD.el.getBoundingClientRect(),bw=BD.bub.offsetWidth,bh=BD.bub.offsetHeight;
  let l=r.left+r.width*.6;if(l+bw>innerWidth-12)l=Math.max(12,r.left-bw+r.width*.4);BD.bub.style.left=l+"px";BD.bub.style.top=Math.max(70,r.top-bh-6)+"px"}
function bdSay(title,text,chips,ms){if(!BD.on||BD.el.classList.contains("hide2"))return;const b=BD.bub;b.innerHTML="";
  const x=document.createElement("button");x.className="bx";x.setAttribute("aria-label","Fermer");x.textContent="✕";x.onclick=bdHideBub;b.appendChild(x);
  if(title){const t=document.createElement("b");t.textContent=title;b.appendChild(t)}
  if(text){const p=document.createElement("div");p.textContent=text;b.appendChild(p)}
  if(chips&&chips.length){const w=document.createElement("div");w.className="chips2";chips.forEach(([lab,fn])=>{const c=document.createElement("button");c.type="button";c.textContent=lab;c.onclick=()=>{bdHideBub();fn()};w.appendChild(c)});b.appendChild(w)}
  b.classList.remove("hide");bdPlaceBub();clearTimeout(BD.bubT);BD.bubT=setTimeout(bdHideBub,ms||9000)}
function bdHop(){BD.el.classList.remove("hop");void BD.el.offsetWidth;BD.el.classList.add("hop")}
function bdWave(){BD.el.classList.remove("wave");void BD.el.offsetWidth;BD.el.classList.add("wave")}
function fillAndFocus(id,txt){const i=$(id);if(!i)return;i.value=txt;i.focus();i.dispatchEvent(new Event("input"))}
function bdSuggestFor(el){const id=el.id,p=cur&&cur.p,k=p&&p.day.k[Math.max(0,Math.min(3,S.slide-4))];
  if(id==="aiIn"){const notion=p?(S.slide>=4&&S.slide<=7?k[0]:p.day.k[0][0]):"";
    bdSay("Des idées de questions",null,(p?[["Explique « "+notion+" » simplement",()=>ask("Explique-moi « "+notion+" » très simplement, avec un exemple.")],["Donne-moi un exemple au Cameroun",()=>ask("Donne-moi un exemple concret au Cameroun pour cette séance.")],["Interroge-moi sur cette séance",()=>ask("Pose-moi 3 questions pour vérifier que j'ai compris cette séance.")]]
      :[["Que vais-je apprendre ?",()=>ask("Que vais-je apprendre pendant cette formation ?")],["Par quoi commencer ?",()=>ask("Par quoi dois-je commencer ?")]]),12000)}
  else if(id==="chatIn"){bdSay("Réponses rapides",null,S.teacher?[["Bonsoir, on commence dans 5 minutes.",()=>fillAndFocus("chatIn","Bonsoir, on commence dans 5 minutes.")],["Avez-vous terminé l'exercice ?",()=>fillAndFocus("chatIn","Avez-vous terminé l'exercice ?")],["Très bon travail !",()=>fillAndFocus("chatIn","Très bon travail !")]]
      :[["Bonsoir, je suis prête !",()=>fillAndFocus("chatIn","Bonsoir, je suis prête !")],["Pouvez-vous répéter ?",()=>fillAndFocus("chatIn","Pouvez-vous répéter la dernière explication, s'il vous plaît ?")],[p?"J'ai une question sur la diapo "+(S.slide+1):"J'ai une question",()=>fillAndFocus("chatIn",p?"J'ai une question sur la diapo "+(S.slide+1)+" : ":"J'ai une question : ")]],12000)}
  else if(id==="rendu"){bdSay("Astuce pour votre rendu","Collez un lien Google Drive partagé en « Lecteur », ou écrivez vos réponses directement ici.",null,9000)}
  else if(id==="zUrl"||id==="meet"){bdSay("Astuce","Copiez le lien d'invitation depuis Zoom (bouton « Copier l'invitation » ou « Copier le lien »).",null,8000)}}
document.addEventListener("focusin",e=>{const el=e.target;if(!el.matches||!el.matches("input,textarea")||!BD.on)return;
  const r=el.getBoundingClientRect();bdWalkTo(r.left+Math.min(r.width,260)-bdW()/2);clearTimeout(BD.idleT);setTimeout(()=>bdSuggestFor(el),600)});
document.addEventListener("input",e=>{const el=e.target;if(!el.matches||!el.matches("input,textarea"))return;BD.el.classList.add("talk");clearTimeout(BD.typingT);BD.typingT=setTimeout(()=>{if(!Voice.playing)BD.el.classList.remove("talk")},350);
  if(el.id==="aiIn"&&el.value.length>3&&!BD.bub.classList.contains("hide"))bdHideBub()});
BD.el.addEventListener("click",()=>{bdHop();bdWave();openAI()});
BD.el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openAI()}});
function bdWander(){clearTimeout(BD.idleT);BD.idleT=setTimeout(()=>{const a=document.activeElement;if(!(a&&a.matches&&a.matches("input,textarea")))bdWalkTo(Math.random()*bdMax());
  if(Math.random()<.35&&BD.bub.classList.contains("hide"))bdTip();bdWander()},9000+Math.random()*9000)}
function bdTip(){const p=cur&&cur.p;
  if(p&&S.slide>=4&&S.slide<=7){const n=p.day.k[S.slide-4][0];bdSay(null,"Une question sur « "+n+" » ? Je peux vous l'expliquer autrement.",[["Oui, explique-moi",()=>{openAI();ask("Explique-moi « "+n+" » autrement, avec un exemple simple.")}]])}
  else if(p&&S.slide===10)bdSay(null,"Bloquée sur l'exercice ? Je vous guide étape par étape.",[["Aide-moi",()=>{openAI();ask("Aide-moi à réaliser l'exercice du jour, étape par étape.")}]]);
  else if(p&&S.slide===11)bdSay(null,"Prenez votre temps pour le quiz. Lisez bien chaque proposition !");
  else if(!p){const nk=todayKey()||nextKey();bdSay(null,"On continue ? Votre prochaine séance : "+label(nk)+".",[["Ouvrir le cours",()=>{location.hash=nk}]])}}
addEventListener("resize",()=>{BD.target=Math.min(BD.target,bdMax());BD.x=Math.min(BD.x,bdMax())});
{const mo=new MutationObserver(bdVisible);["onb","tour","setModal"].forEach(id=>mo.observe($(id),{attributes:true,attributeFilter:["class"]}))}
$("buddyOn").checked=BD.on;$("buddyOn").onchange=e=>{BD.on=e.target.checked;try{localStorage.setItem("fd-buddy",BD.on?"1":"0")}catch(_){}bdVisible();if(BD.on){bdHop();bdWave()}};
bdVisible();requestAnimationFrame(bdLoop);bdWander();
setTimeout(()=>{if(BD.on&&!BD.el.classList.contains("hide2")){bdWave();bdWalkTo(innerWidth*.25)}},1500);

/* ---------- boot ---------- */
route();
(async()=>{
  const use=n=>window.claude&&claude.use?claude.use(n).catch(()=>null):Promise.resolve(null);
  const [user,db,sample,downloads,room,tts]=await Promise.all(["user","db","sample","downloads","room","tts"].map(use));
  S.user=user;S.sample=sample;S.downloads=downloads;S.room=room;S.tts=tts;
  if(user){try{S.isOwner=!!(await user.isOwner())}catch(e){}try{S.uid=await user.id()}catch(e){}}
  updRole();
  if(tts){try{tts.onState(({state,reason})=>{if(state==="idle"&&Voice.mode==="tts"&&Voice.playing){endNarr();if(reason==="not_granted"||reason==="unavailable")S.tts=null}});
    tts.onLine(({id})=>{if(Voice.mode==="tts"&&Voice.playing&&id)onLine(+String(id).slice(1))});
    tts.onPosition(({ms,id})=>{if(Voice.mode!=="tts"||!Voice.playing||!id)return;const li=+String(id).slice(1);const w=Math.min(Voice.counts[li]-1,Math.floor(ms/1000*2.55*S.rate));hl(Voice.starts[li]+Math.max(0,w))});
    if(tts.setRate)tts.setRate(S.rate).catch(()=>{})}catch(e){}}
  if(room){
    room.onPeers(ch=>{S.peers=ch.peers;renderPresence()},()=>{});
    room.on("hand",m=>{if(S.teacher&&!m.sameTab){S.handUntil=Date.now()+60000;toast("✋ "+SN()+" lève la main !");logEv("hand");renderPresence();setTimeout(renderPresence,61000)}},()=>{});

    setPresence();}
  if(db){S.db=db;
    const loadT=setTimeout(()=>toast("Les données partagées mettent du temps à arriver…"),10000);
    db.doc("config/main").onSnapshot(s=>{clearTimeout(loadT);S.config=Object.assign({},window.FD_DEFAULTS||{},(s.exists&&s.data())||{});updRole();
      
      if(!s.metadata.fromCache)S.configLoaded=true;
      if(!parseKey(S.view)&&!(document.activeElement&&document.activeElement.closest("input,textarea,select")))route();else renderClassHead()},()=>clearTimeout(loadT));
    db.doc("live/current").onSnapshot(s=>onLive(s.exists?s.data():{}),()=>{});
    db.collection("sessions").onSnapshot(q=>{const n={};q.docs.forEach(d=>n[d.id]=d.data());S.notes=n;if(S.view==="accueil"||!S.view)route();else renderClassHead()},()=>{});
    let chatFirst=true;db.collection("chat").orderBy("at","desc").limit(150).onSnapshot(q=>{const before=new Set(S.chat.map(m=>m.id));S.chat=q.docs.map(d=>Object.assign({id:d.id},d.data())).filter(m=>typeof m.at==="number").reverse();
      if(!chatFirst&&!S.teacher){const z=S.chat.find(m=>!before.has(m.id)&&m.zoom&&safeUrl(m.zoom.url));if(z){toast("Votre enseignant a partagé la réunion.");showCall(safeUrl(z.zoom.url),true)}}
      chatFirst=false;renderChat()},()=>{});
    let qFirst=true;
    db.collection("questions").orderBy("at","desc").limit(100).onSnapshot(q=>{
      const prev=new Map(S.questions.map(x=>[x.id,x]));S.questions=q.docs.map(d=>Object.assign({id:d.id},d.data())).filter(x=>typeof x.at==="number");
      if(!qFirst){for(const x of S.questions){const o=prev.get(x.id);
        if(S.teacher&&!o)toast("❓ "+SN()+" a posé une question : « "+String(x.q).slice(0,60)+" »");
        if(!S.teacher&&x.uid===S.uid&&x.reply&&(!o||o.reply!==x.reply)){toast("👩‍🏫 Votre enseignant a répondu à votre question.");addMsg("t","Réponse de votre enseignant à « "+String(x.q).slice(0,80)+" » :\n"+String(x.reply).slice(0,2000))}}}
      qFirst=false;updQBadge();if(S.view==="enseignant")renderQuestions()},()=>{});
    if(S.teacher)startTeacherSubs();
    if(S.uid){try{const s=await db.doc("progress/"+S.uid).get();if(s.exists){const v=s.data()||{};for(const f of ["done","quiz","rendus"])S.prog[f]=Object.assign({},S.prog[f],v[f]||{});if(v.onb)S.prog.onb=true;if(v.tourL)S.prog.tourL=true;try{localStorage.setItem("fd-prog",JSON.stringify(S.prog))}catch(e){}if(!parseKey(S.view))route()}}catch(e){}}
  }
  route();
  if(!S.teacher){let seen=false;try{seen=localStorage.getItem("fd-onb")==="1"}catch(e){}if(!S.prog.onb&&!seen)setTimeout(showOnboarding,600)}
})();
}
