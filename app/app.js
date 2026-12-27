// Nuevos Horizontes · app/app.js — APP DE ASOCIADOS (v45.52)
// Cada persona entra con su enlace (app/?c=CÓDIGO). La app lee SOLO su ficha privada
// (fichas/CÓDIGO en Firebase), y después carga los MISMOS archivos de reglas que la app del
// administrador (../js/…): todas las cifras salen de las mismas funciones, nunca de copias.
// Solo lee: no escribe nada salvo una petición de ayuda cuando la persona la envía.
// Lo que se ejecuta al cargarse es solo el arranque (nhaArrancar, al final del archivo).

const NHA_ARCHIVOS=["maestro","utilidades","datos","reglas","iconos","general","cierre","grupos","documentos","personas","ayudas","torre","gestion","enlaces","inicio","arranque"];
const NHA_COD_RE=/^[a-z2-9]{20}$/;
// v45.78: abierta desde «Ver» de la app del administrador
const NHA_ADM=(()=>{ try{ return new URLSearchParams(location.search).get("adm")==="1"; }catch(e){ return false; } })();
const NHA_ADM_BAR=NHA_ADM?`<a href="../" style="display:block;position:sticky;top:0;z-index:60;background:#1B4332;color:#fff;text-align:center;font-weight:800;font-size:15px;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;text-decoration:none">← Volver a mi app de administrador</a>`:"";
// v45.82: Android, instalar con un toque. El manifest (nombre, icono y modo app) se pone SOLO en Android: en el
// iPhone, «Añadir a pantalla de inicio» guarda la dirección con el ?c= de cada persona y un manifest la cambiaría por
// una común sin código. En Android, Chrome y la app instalada comparten la memoria del móvil, donde ya se guarda el
// código al abrir el enlace (nha-codigo), así que el icono entra en su cuenta aunque arranque sin ?c=.
// Sin service worker: no se guarda ninguna copia de la app ni de los datos en el móvil.
// v47.29 (opción A de Ángel, 16/12/2026): YA NO se pone el manifest en Android. Con él, el icono arrancaba sin ?c= y abría
// la ÚLTIMA cuenta abierta en ese Chrome (nha-codigo): si en un mismo Android se abrían los enlaces de A y de B, el icono de
// A abría la cuenta de B. Ahora Android es como el iPhone: «Añadir a pantalla de inicio» guarda la dirección con el ?c= de
// cada persona, así que cada icono abre siempre la suya. nha-codigo ya no se escribe; solo se lee, para los iconos que se
// pusieron antes (arrancan sin ?c= y siguen entrando igual que hasta ahora).
let NHA_PROMPT=null; // sin manifest, Chrome ya no ofrece «Instalar» de un toque (se queda por si vuelve a hacer falta)
// Android: el acceso directo puede abrirse como una pestaña normal, así que la app no sabría que viene del icono. Mientras
// se ven los pasos de Android, la dirección lleva la marca i=1 (el icono la guarda con ella). Al abrir con i=1 se sabe que
// viene del icono y se quita la marca de la dirección (recargar la pestaña ya no cuenta como icono).
// v47.33 (revisión externa de la v47.30): si la persona RECARGA la pestaña mientras ve los pasos de Android (o toca
// «Actualizar»), la dirección sigue con i=1 y antes se tomaba como si viniera del icono («¿Eres…?» y «instalada» falsa).
// Ahora, mientras se ven esos pasos, la pestaña lo apunta en sessionStorage (nha-guia-and, solo en esa pestaña; el icono
// abre siempre una pestaña nueva, sin esa marca). Si al abrir con i=1 está la marca, o el navegador dice que es una
// recarga, NO es el icono: se vuelve a los mismos pasos y la marca i=1 se queda en la dirección.
let NHG_REANUDA=null;
let NHA_ICONO_AND=(()=>{ try{ const u=new URL(location.href); if(u.searchParams.get("i")!=="1")return false;
  let guia=null; try{ guia=sessionStorage.getItem("nha-guia-and"); }catch(e){}
  let recarga=false; try{ const n=performance.getEntriesByType("navigation")[0]; recarga=!!(n&&n.type==="reload"); }catch(e){}
  if(guia||recarga){ NHG_REANUDA=guia==="sam"?"sam":"and"; return false; }
  u.searchParams.delete("i"); history.replaceState(history.state,"",u.pathname+u.search+u.hash); return true; }catch(e){ return false; } })();
function nhgMarcaIcono(on,ruta){ try{ const u=new URL(location.href); if(on)u.searchParams.set("i","1"); else u.searchParams.delete("i");
  history.replaceState(history.state,"",u.pathname+u.search+u.hash); }catch(e){}
  try{ if(on)sessionStorage.setItem("nha-guia-and",ruta||"and"); else sessionStorage.removeItem("nha-guia-and"); }catch(e){} }
async function nhaInstalarAndroid(){
  const e=NHA_PROMPT; if(!e)return;
  try{ e.prompt(); const r=await e.userChoice; if(r&&r.outcome==="accepted"){ NHA_PROMPT=null; } }catch(x){}
  try{ nhaPantalla(); }catch(x){}
}
function _nhaBotonInstalar(){ return NHA_PROMPT?`<button class="nha-btn" style="font-size:19px;min-height:60px;margin:6px 0 10px" onclick="nhaInstalarAndroid()">📲 Instalar mi app</button>`:""; }
let NHA={pant:"inicio",codigo:null,m:null,publicada:null,faq:{},pedirArm:false,enviando:false};

// ── Arranque ──────────────────────────────────────────────────────────────────
function nhaCodigo(){
  let c="", hay=false; try{ const u=new URLSearchParams(location.search); hay=u.has("c"); c=(u.get("c")||"").trim().toLowerCase(); }catch(e){}
  if(NHA_COD_RE.test(c))return c; // v47.29: ya no se guarda en el móvil (era lo que cruzaba las cuentas en Android)
  if(hay)return null; // un código mal copiado no abre nunca la cuenta guardada en el móvil
  try{ c=localStorage.getItem("nha-codigo")||""; }catch(e){ c=""; } // abierta desde la pantalla de inicio sin el código en la dirección
  return NHA_COD_RE.test(c)?c:null;
}
function nhaCargarScript(src){
  return new Promise((ok,ko)=>{ const s=document.createElement("script"); s.src=src; s.onload=()=>ok(); s.onerror=()=>ko(new Error("No se pudo cargar "+src)); document.body.appendChild(s); });
}
function nhaEsperarFirebase(){
  if(window._fbReady)return Promise.resolve();
  return new Promise(res=>{ const t=setTimeout(res,8000); window.addEventListener("firebase-ready",()=>{ clearTimeout(t); res(); },{once:true}); });
}
function nhaError(tipo){
  const T={
    "sin-codigo":["🔗","No podemos abrir tu cuenta","Pide tu enlace al coordinador. Te lo manda por WhatsApp y con él se abre tu cuenta."],
    // v46.60: abierta desde un icono que no tiene el código (instalado desde otra página o en otro navegador)
    "icono-ios":["🔗","Este icono no abre tu cuenta","Le falta tu código. Mantén el dedo sobre el icono NH, toca «Eliminar app» y vuelve a instalarla desde tu enlace personal (el que te mandó el coordinador)."],
    "icono-android":["🔗","Este icono no abre tu cuenta","Mantén el dedo sobre el icono NH y quítalo. Después vuelve a ponerlo desde tu enlace personal (el que te mandó el coordinador)."], // v47.29: abrir el enlace ya no arregla el icono
    "no-existe":["🔍","No encontramos tu cuenta","El enlace no es correcto o ya no está en uso. Pide uno nuevo al coordinador."],
    "cerrada":["🚪","Tu cuenta ya está cerrada","Ya no tienes nada pendiente con Nuevos Horizontes. Gracias por haber formado parte."],
    "conexion":["📶","No se ha podido cargar","Comprueba tu conexión a internet y vuelve a abrir la app."]
  }[tipo]||["⚠️","Algo no ha ido bien","Vuelve a abrir la app. Si sigue igual, avisa al coordinador."];
  document.getElementById("app").innerHTML=NHA_ADM_BAR+`<div class="nha-error"><div class="nha-logo nha-luz"><span>NH</span></div><div class="nha-error-ic">${T[0]}</div>
    <div class="nha-error-tit">${T[1]}</div><div class="nha-error-txt">${T[2]}</div>
    ${tipo==="conexion"?`<button class="nha-btn" onclick="location.reload()">Volver a intentarlo</button>`:""}
    ${tipo==="sin-codigo"||tipo==="no-existe"||tipo==="icono-ios"||tipo==="icono-android"?`<button class="nha-btn nha-wa" onclick="nhaPedirEnlace('${tipo==="no-existe"?"no-existe":"sin-codigo"}')">💬 Pedir mi enlace</button><div class="nha-error-txt" style="font-size:14px;margin-top:10px">Se abre WhatsApp con el mensaje ya escrito. Solo tienes que enviarlo.</div>`:""}</div>`;
}
// v45.72: quien abre la app sin su código (o con uno que no vale) lo pide con un toque
// v46.30 (Ángel 09/11/2026): va directo al WhatsApp del coordinador (mismo número que COORD de info/index.html).
const NHA_COORD_WA="34685633486";
function nhaPedirEnlace(tipo){
  const t=tipo==="sin-codigo"?"«No podemos abrir tu cuenta»":"«No encontramos tu cuenta»";
  window.open("https://wa.me/"+NHA_COORD_WA+"?text="+encodeURIComponent("Hola Angel 👋 No me abre la app de Nuevos Horizontes: me sale "+t+". ¿Me vuelves a mandar mi enlace? Gracias."),"_blank");
}
async function nhaArrancar(){
  const c=nhaCodigo(); if(!c)return nhaError(nhaInstalada()&&!NHA_ADM?(nhaSistema().so==="android"?"icono-android":"icono-ios"):"sin-codigo"); // v46.60: icono sin código
  if(navigator.onLine===false)return nhaError("conexion"); // v47.38
  await nhaEsperarFirebase();
  let doc=null;
  try{ doc=await nhaConLimite(window._fbFichas.leer(c),10000); }catch(e){ console.error("[NH app] lectura:",e); return nhaError(e&&e.code==="permission-denied"?"no-existe":"conexion"); }
  if(!doc)return nhaError(window.NH_FIREBASE_MODE?"no-existe":"conexion");
  if(doc.cerrada)return nhaError("cerrada");
  let f=null; try{ f=JSON.parse(doc.payload); }catch(e){}
  // v47.38: antes de bajar los archivos se mira que la ficha esté entera y que la persona esté en ella
  if(!f||!f.datos||!f.mid||!Array.isArray(f.datos.members)||!f.datos.members.some(m=>m&&m.id===f.mid))return nhaError("otro");
  window.NH_APP_ASOCIADOS={mid:f.mid};
  try{ for(const a of NHA_ARCHIVOS)await nhaCargarScript("../js/"+a+".js?v="+(window.NH_APP_V||"")); }
  catch(e){ console.error("[NH app]",e); return nhaError("conexion"); }
  DATA=f.datos;
  (DATA.members||[]).forEach(m=>{ if(!m.history)m.history=[]; if(!m.loans)m.loans=[]; if(!m.closedLoans)m.closedLoans=[]; });
  NHA.codigo=c; NHA.publicada=doc.t||DATA.updatedAt||null;
  _renderPantalla=nhaPantalla; // render() (js/general.js) pinta ahora la app de asociados
  // Los simuladores (js/ayudas.js) se usan tal cual, pero en una pantalla propia («Simular») en vez de en una ventana:
  const _simPintarBase=simPintar; simPintar=function(){ const prev=MODAL; if(!MODAL&&NHA.pant==="simular"&&NHA.m)MODAL={type:"sim",mid:NHA.m.id}; try{ _simPintarBase(); } finally { MODAL=prev; } nhaPedirActualizar(); }; // al mover las barras, el cuadro «Pídelo» también
  const _abrirSimBase=abrirSimulador; abrirSimulador=function(mid,tab){ _abrirSimBase(mid,tab); nhaSimSinCifras(); MODAL=null; if(NHA.pant!=="simular"){ NHA.simDesde=NHA.pant; _nhaApuntarY(); _nhaApilar("simular"); } NHA.pant="simular"; render(); window.scrollTo(0,0); };
  setCurrentMonthYear();      // mes operativo de hoy (solo en pantalla: aquí no se guarda nada)
  SYNC_STATUS="ok";
  render();
  if(NHA.soyYo!==false)nhaTrasConfirmar(); // v47.29: la primera vez desde el icono, solo después de «Sí, soy yo»
}
function nhaTrasConfirmar(){
  nhaAvisarInstalada();
  nhaAvisarAbierta(); // v47.02
  nhaAvisoLista();
}
// v47.29 (prueba final, bloque 4 de la instalación guiada): la PRIMERA vez que se abre desde el icono, antes de enseñar
// nada, «¿Eres María?». Solo con «Sí, soy yo» se da por instalada (nhaAvisarInstalada). Con «No», no se ve ningún dato
// más y se explica cómo arreglarlo. Los iconos que ya se usaron antes (nha-inst-/nha-lista- en el móvil) entran directo.
function nhaIconoYaConfirmado(){ try{ return !!(localStorage.getItem("nha-inst-"+NHA.codigo)||localStorage.getItem("nha-lista-"+NHA.codigo)); }catch(e){ return true; } }
function nhaIconoUsadoAqui(){ try{ return !!(localStorage.getItem("nha-inst-"+NHA.codigo)||localStorage.getItem("nha-lista-"+NHA.codigo)); }catch(e){ return false; } } // ya abrió su cuenta desde el icono en este móvil (Android: el navegador y el icono comparten memoria)
function nhaSoySi(){ if(NHA_ICONO_AND&&!nhaIconoYaConfirmado()){ NHA.soyYo="icono"; render(); window.scrollTo(0,0); return; } // v47.33: en Android falta saber si de verdad entró por el icono
  NHA.soyYo=true; render(); window.scrollTo(0,0); nhaTrasConfirmar(); }
// v47.33: en Android no se puede saber con seguridad si se abrió desde el icono, así que se pregunta. «Sí» → se apunta como
// «Dice que tiene el icono» en la app del coordinador. «Todavía estoy instalándolo» → vuelve a los pasos y no apunta nada.
function nhaIconoSi(){ NHA.soyYo=true; render(); window.scrollTo(0,0); nhaTrasConfirmar(); }
function nhaIconoTodavia(){ NHA_ICONO_AND=false; NHA.soyYo=true; NHA.bienvenida=true; const r=nhaSistema().samsung?"sam":"and"; NHA.guia={pila:[],ruta:r}; nhgMarcaIcono(true,r); render(); window.scrollTo(0,0); }
function nhaIconoPreguntaHTML(){
  return `<div class="nhg"><div class="nhg-top"><div class="nha-logo nha-logo-g nha-luz"><span>NH</span></div>
    <h1 class="nhg-h1">Una pregunta más</h1></div>
    <p class="nhg-soy">¿Has entrado tocando el icono <b>NH</b>?</p>
    <button class="nhg-btn" onclick="nhaIconoSi()">Sí, he tocado el icono</button>
    <button class="nhg-salir" onclick="nhaIconoTodavia()">Todavía estoy instalándolo</button></div>`;
}
function nhaSoyNo(){ NHA.soyYo="no"; render(); window.scrollTo(0,0); }
function nhaSoyYoHTML(m){
  return `<div class="nhg"><div class="nhg-top"><div class="nha-logo nha-logo-g nha-luz"><span>NH</span></div>
    <h1 class="nhg-h1">${NHA_ICONO_AND?"Comprueba tu cuenta":"¡Ya tienes el icono NH!"}</h1></div>
    ${NHA_ICONO_AND?"":`<p class="nhg-p nhg-c">Comprueba que es tu cuenta.</p>`}
    <p class="nhg-soy">¿Eres <b>${nhaPrimerNombre(m)}</b>?</p>
    <button class="nhg-btn" onclick="nhaSoySi()">Sí, soy yo</button>
    <button class="nhg-salir" onclick="nhaSoyNo()">No, no soy yo</button></div>`;
}
function nhaSoyNoHTML(){
  return `<div class="nhg"><div class="nhg-top"><div class="nha-logo nha-logo-g nha-luz"><span>NH</span></div>
    <h1 class="nhg-h1">No sigas</h1></div>
    <p class="nhg-p">Este icono abre la cuenta de <b>otra persona</b>.</p>
    <ol class="nhg-lista"><li><span>Mantén el dedo sobre el icono NH y quítalo.</span></li><li><span>Abre <b>tu</b> enlace (el que te mandó el coordinador) y vuelve a poner el icono.</span></li></ol>
    <button class="nhg-ayuda" onclick="nhgAyuda('otra')">💬 Avisar al coordinador</button></div>`;
}
// v46.60: la primera vez que se abre desde el icono con su cuenta, «✅ Tu app está lista»
function nhaAvisoLista(){
  try{ if(NHA_ADM||!nhaInstalada()||!NHA.codigo)return; const k="nha-lista-"+NHA.codigo; if(localStorage.getItem(k))return;
    localStorage.setItem(k,"1"); setTimeout(()=>toast("✅ Tu app está lista",5000),400); }catch(e){}
}
// v45.61: la primera vez que se abre desde el icono del móvil, se avisa al administrador («✓ instalada»).
// Solo se guarda la fecha y el tipo de móvil. Si falla (sin conexión o sin permiso), se reintenta la próxima vez.
async function nhaAvisarInstalada(){
  try{
    if(NHA_ADM||!nhaInstalada()||!NHA.codigo||!window._fbFichas||!window._fbFichas.instalada)return;
    const k="nha-inst-"+NHA.codigo; if(localStorage.getItem(k))return;
    const s=nhaSistema(); await window._fbFichas.instalada(NHA.codigo,{t:Date.now(),so:s.so==="ios"?"ios":s.so==="android"?"android":"otro"});
    localStorage.setItem(k,"1");
  }catch(e){}
}

// v47.02 (encargo «tanda de la revisión de las apps», paso 2.2): el último día que la persona abre su app (también desde el
// enlace, sin instalar). Solo la fecha (AAAA-MM-DD), como mucho una vez al día, en instalaciones/{código}.u; lo lee solo el
// administrador (Más › App de asociados) para ayudar a quien no le funciona. Nunca guarda nada más. No cuenta en el modo vista.
function _nhaHoyISO(){ const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
async function nhaAvisarAbierta(){
  try{
    if(NHA_ADM||!NHA.codigo||!window._fbFichas||!window._fbFichas.abrio)return;
    const k="nha-abrio-"+NHA.codigo, hoy=_nhaHoyISO(); if(localStorage.getItem(k)===hoy)return;
    await window._fbFichas.abrio(NHA.codigo,hoy); localStorage.setItem(k,hoy);
  }catch(e){}
}

// ── Piezas de la ficha personal (las mismas que el enlace de siempre) ─────────
// Se pinta la ficha personal de la pestaña pedida y se separa: lo de arriba (lo que corresponde
// este mes) y el contenido de la pestaña. Así no se rehace ningún cálculo.
function nhaPartes(m,tab){
  FICHA_TAB=tab; const html=_fichaHTMLpersonal(m,true);
  const t=document.createElement("template"); t.innerHTML=html;
  let fase=0; const arriba=[], cuerpo=[];
  Array.from(t.content.childNodes).forEach(n=>{
    if(n.nodeType!==1)return;
    if(n.classList.contains("fid-card"))return;
    if(fase===0&&n.classList.contains("desg-card")){ arriba.push("<!--NHA-TOCA-->"); return; } // v46.1: se pinta con nhaTocaHTML
    if(n.classList.contains("ft-tabs")){ fase=1; return; }
    if(n.classList.contains("ficha-section")){ fase=2; return; }
    if(/Vista personal · Solo lectura/.test(n.textContent))return;
    if(fase===0)arriba.push(n.outerHTML); else if(fase===1)cuerpo.push(n.outerHTML);
  });
  return {arriba:arriba.join(""),cuerpo:FICHA_TAB===tab?cuerpo.join(""):"",filas:nhaFilas(cuerpo.join(""))};
}
function nhaFilas(html){ // filas «etiqueta → valor» de una pestaña, tal como se pintan
  const t=document.createElement("template"); t.innerHTML=html; const o={};
  t.content.querySelectorAll(".ft-row").forEach(r=>{ const l=r.querySelector(".ft-lbl"), v=r.querySelector(".ft-val"); if(l&&v){ const k=(l.childNodes[0]&&l.childNodes[0].nodeType===3?l.childNodes[0].nodeValue:l.textContent).trim(); if(!(k in o))o[k]={html:v.innerHTML,txt:v.textContent.trim(),lblHtml:l.innerHTML}; } });
  return o;
}
// v46.1 (Ángel 06/11/2026): «Lo que te toca este mes» como una suma: los importes en una columna a la derecha,
// «+» delante de lo que se suma, y el total debajo con su raya. Mismas cifras que totalDelMes (la ficha de siempre).
function _nhaProxCuota(m,rm,ry){ // v46.35: la siguiente cuota sin pagar después del mes de trabajo (mismo importe que cuotaDe)
  const rep=_idxMes(rm,ry); let r=null;
  (m.loans||[]).forEach(l=>(l.pays||[]).forEach((p,i)=>{ if(p.paid)return; const ix=_idxMes(p.m,p.y); if(ix<=rep)return;
    if(!r||ix<r.idx)r={idx:ix,imp:cuotaDe(l,i)}; else if(ix===r.idx)r.imp=_r2(r.imp+cuotaDe(l,i)); }));
  return r;
}
// v47.19 · NH 49 bloque 2: «Para ponerte al día». Lo que falta de meses anteriores, mes a mes: las cuotas sin pagar de
// cualquier mes anterior (no las aplazadas, AY-7) y el aporte del mes anterior (como pendienteMesAnterior). Solo suma cifras que
// la app ya calcula (cuotaDe, aporteNetoMes); no cambia ninguna regla. Sin rojo ni ⚠️: naranja suave y texto neutro (Maestro,
// tabla de días de retraso: «recordatorio amable»; decisión de Ángel de no meter prisa con las fechas).
function _nhaAtrasos(m,rm,ry){
  const rep=_idxMes(rm,ry), por={};
  const add=(ix,imp)=>{ por[ix]=por[ix]||{idx:ix,imp:0,aporteAbierto:false,apl:0,aporteMin:0,aporteAnt:0}; por[ix].imp=_r2(por[ix].imp+imp); return por[ix]; };
  [...(m.loans||[]),...(m.closedLoans||[])].forEach(l=>(l.pays||[]).forEach((p,i)=>{ if(p.paid)return; const ix=_idxMes(p.m,p.y); if(ix>=rep)return;
    if(p.aplazada){ const c=cuotaDe(l,i); add(ix,c).apl=_r2(por[ix].apl+c); return; } // v47.26 · AY-7 (Maestro v19.37): el 5 % sin pagar se sigue debiendo; la cuota aplazada no
    add(ix,cuotaDe(l,i)); }));
  const pa=pendienteMesAnterior(m,rm,ry), ixA=_idxMes(pa.mes,pa.anio), cuoA=por[ixA]?_r2(por[ixA].imp-por[ixA].apl):0, apA=_r2((pa.pendiente||0)-cuoA);
  if(apA>0.004)add(ixA,apA).aporteAnt=apA; if(pa.aporteAbierto)add(ixA,0).aporteAbierto=true;
  // v47.26 · AP-6 (Maestro v19.37): los aportes de antes del mes anterior se siguen debiendo, al mínimo (50 €; 100 € con el compromiso de AY-10), salvo pausa
  if(m.type==="asociado"&&m.joinMonth){ const ji=_idxMes(m.joinMonth,m.joinYear);
    for(let ix=ji;ix<ixA;ix++){ const k=_keyDeIdx(ix), md=DATA.monthlyData&&DATA.monthlyData[k]; if(!md||!cuentaComoActivo(m,k)||enPausaKey(m,k)||(md.aportes&&md.aportes[m.id]))continue;
      const min=_nhaMinimoMes(m,ix); add(ix,min).aporteMin=min; } }
  return Object.values(por).filter(x=>x.imp>0||x.aporteAbierto).sort((a,b)=>a.idx-b.idx);
}
// v47.26 · AP-6: el mínimo de un mes: 100 € si ese mes devolvía una ayuda con el compromiso de AY-10, si no 50 €
function _nhaMinimoMes(m,ix){ const con=[...(m.loans||[]),...(m.closedLoans||[])].some(l=>{ if(!_ayudaConCompromiso(l))return false;
    const g=_idxMes(l.gMonth,l.gYear), ps=l.pays||[], u=ps.length?_idxMes(ps[ps.length-1].m,ps[ps.length-1].y):g; return ix>g&&ix<=u; });
  return con?REGLAS.APORTE_ALTO:REGLAS.APORTE_MINIMO; }
function _nhaAlDiaHTML(m,rm,ry,t){
  if(m.baja)return pendienteMesAnteriorHTML(m,rm,ry); // quien ya ha salido: como antes
  const L=_nhaAtrasos(m,rm,ry); if(!L.length)return "";
  const mesTxt=ix=>{ const s=_txtIdx(ix); return s.charAt(0).toLowerCase()+s.slice(1); };
  const ab=L.filter(x=>x.aporteAbierto), tot=_r2(L.reduce((s,x)=>s+x.imp,0)+(t.pendiente||0));
  let h=`<div class="nha-aldia">`;
  L.forEach(x=>{ const cu=_r2(x.imp-x.apl-x.aporteMin-(x.aporteAnt||0)); // v47.26: qué hay en cada mes
    const nt=[cu>0.004?"tu cuota":"",x.apl>0?"el 5 % de tu cuota aplazada":"",x.aporteMin>0?"tu aporte de ese mes (el mínimo)":"",(x.aporteAnt>0||x.aporteAbierto)?"tu aporte de ese mes":""].filter(Boolean);
    h+=`<div class="nha-aldia-f"><span>De ${escH(mesTxt(x.idx))}${(x.apl>0||x.aporteMin>0||x.aporteAbierto)?`<small>${nt.join(" y ")}</small>`:""}</span><b>${x.imp>0?`${fmtEur(x.imp)}&nbsp;€`:"Tú eliges"}</b></div>`; });
  h+=`<div class="nha-aldia-t"><span>Para ponerte al día</span><b>${fmtEur(tot)}&nbsp;€</b></div>`;
  if(ab.length)h+=`<div class="nha-aldia-n">Más ${ab.length===1?"el aporte":"los aportes"} que elijas de ${ab.map(x=>escH(mesTxt(x.idx))).join(" y ")}.</div>`;
  return h+`</div>`;
}
function nhaTocaHTML(m){ return _enVistaPersonal(_nhaToca)(m); }
function _nhaToca(m){
  const rm=DATA.reportMonth, ry=DATA.reportYear, esTerc=m.type==="tercero", t=totalDelMes(m,rm,ry);
  const F=[]; // [etiqueta, nota, importe (null = sin importe), texto]
  if(!esTerc){
    if(enPausaMes(m,rm,ry))F.push(["Tu aporte","",null,"En pausa"]);
    else{ const a=aporteMostradoMes(m,rm,ry), dr=descuentoReferidoMes(m.id,rm,ry);
      F.push(["Tu aporte",t.aportePagado?"Ya pagado":(a.base?AYUDA_ELIGE_APORTE:""),a.importe]);
      const d=Math.min(dr.descuento,a.importe); if(d>0)F.push([dr.nReferidos===1?"Descuento por tu referido":`Descuento por ${dr.nReferidos} referidos`,"",-d]); }
  }
  t.cuotas.forEach(c=>{ const n=(c.loan.pays||[]).length, k=c.idx+1;
    F.push([c.aplazada?"Cuota aplazada de tu ayuda":n<=1?"Cuota única de tu ayuda":k>=n?"Última cuota de tu ayuda":`Cuota ${k} de ${n} de tu ayuda`,c.paid?"Ya pagada":"",c.inst]); });
  const nNum=F.filter(f=>f[2]!=null).length;
  let h=`<div class="desg-card nha-toca"><div class="desg-titulo">Lo que te toca este mes</div><div class="desg-mes">${escH(MONTHS_FULL[MONTHS.indexOf(rm)])} ${ry}</div>`;
  if(!F.length)h+=`<div class="nha-s-f"><span>Este mes no tienes cuotas</span></div>`;
  let i=0;
  F.forEach(([l,nota,imp,txt])=>{ let v;
    if(imp==null)v=escH(txt);
    else{ const sg=imp<0?"−":(i>0?"+":""); v=`${sg?`<s>${sg}</s>`:""}${fmtEur(Math.abs(imp))}&nbsp;€`; i++; }
    h+=`<div class="nha-s-f"><span>${escH(l)}${nota?`<small>${escH(nota)}</small>`:""}</span><b>${v}</b></div>`; });
  if(nNum>1)h+=`<div class="nha-s-t"><span>Total de ${escH(MONTHS_FULL[MONTHS.indexOf(rm)].toLowerCase())}</span><b>${fmtEur(t.total)}&nbsp;€</b></div>`;
  if(nNum>0)h+=`<div class="nha-s-est"><span class="nha-s-chip${t.alDia?" ok":""}">${t.alDia?"Al día":t.pendiente<t.total?`Falta ${fmtEur(t.pendiente)}&nbsp;€`:"Falta por pagar"}</span></div>`;
  // v46.35: si este mes no hay cuota pero quedan, se dice cuál es la próxima; y un enlace al detalle de la ayuda
  if(!t.cuotas.length){ const px=_nhaProxCuota(m,rm,ry); if(px)h+=`<div class="nha-s-prox">Tu próxima cuota: <b>${fmtEur(px.imp)}&nbsp;€</b> en ${escH(_txtIdx(px.idx))}</div>`; }
  if((m.loans||[]).some(l=>(l.pays||[]).some(p=>!p.paid)))h+=`<button class="nha-ver" onclick="nhaIr('ayudas')">Ver las cuotas de mi ayuda ›</button>`;
  return h+_nhaAlDiaHTML(m,rm,ry,t)+`</div>`; // v47.19: antes pendienteMesAnteriorHTML (solo el mes anterior, sin total)
}
function nhaGrupo(m){ return (DATA.gruposCierre||[]).find(g=>g&&g.principalId===m.id)||null; }
function nhaPrimerNombre(m){ return escH(String(m.name||"").trim().split(/\s+/)[0]||""); }
function nhaIniciales(m){ return escH(String(nombreCorto(m)||"").trim().split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase()); } // v46.85: del nombre corto
// v47.05 · NH 48 bloque 2: cada pantalla recuerda dónde estabas (NHA.y, solo en memoria). Desde el menú de abajo (deMenu) y con
// «Volver» se vuelve a ese sitio; tocar la pestaña en la que ya estás sube arriba; un enlace dentro de una pantalla abre la otra arriba.
function _nhaApuntarY(){ if(!NHA.y)NHA.y={}; NHA.y[NHA.pant]=window.scrollY||0; }
// v47.06 · NH 48 bloque 3: el recorrido (NHA.pila, solo en memoria). Cada pantalla nueva apunta la que dejas; «‹ Volver» quita la
// última y vuelve a ella. Si vas desde el menú a la pantalla que está arriba del montón, cuenta como volver. «Inicio» abajo lo vacía.
function _nhaApilar(p){ if(!NHA.pila)NHA.pila=[]; const top=NHA.pila[NHA.pila.length-1];
  if(top===p)NHA.pila.pop(); else if(p!==NHA.pant){ NHA.pila.push(NHA.pant); if(NHA.pila.length>30)NHA.pila.shift(); } }
function nhaIr(p,deMenu){ const ya=p===NHA.pant; _nhaApuntarY(); _nhaApilar(p); if(p==="inicio"&&deMenu)NHA.pila=[]; NHA.pant=p; MODAL=null; render(); window.scrollTo(0,deMenu&&!ya?(NHA.y[p]||0):0); }
// v45.59: «‹ Atrás» arriba en cualquier pantalla que no sea Inicio (vuelve a la anterior o a Inicio)
function nhaAtras(){ if(NHA.pant==="permanencia"&&NHA.mpVista){ nhaMpVer(null); return; } // v46.83: de Ampliar/Pausar/Terminar, a Mi permanencia
  _nhaApuntarY(); const p=(NHA.pila&&NHA.pila.pop())||"inicio"; NHA.pant=p; MODAL=null; render(); window.scrollTo(0,(NHA.y&&NHA.y[p])||0); } // v47.05: al sitio donde estabas · v47.06: un paso atrás (NHA.pila)
// v47.07 · NH 48 bloque 4: el Atrás del móvil (gesto o botón) hace lo mismo que «‹ Volver»: cierra la ventana abierta, vuelve un paso
// y, en Inicio, avisa «Pulsa Atrás otra vez para salir». Una sola entrada propia en el historial, puesta al tocar la pantalla; la app
// nunca llama a history.back(). Para la ficha del administrador vista «como asociado» (NHA_ADM) no se toca el historial.
function nhaGuardaAtras(){ try{ if(!NHA_ADM&&!(history.state&&history.state.nhSim))history.pushState({nhSim:1,nhNav:1},""); }catch(e){} }
function nhaAtrasNavegador(){
  if(NHA_ADM)return;
  if(MODAL){ MODAL=null; render(); nhaGuardaAtras(); return; }
  if(NHA.instPanel&&!NHA.bienvenida){ NHA.instPanel=false; render(); nhaGuardaAtras(); return; }
  if(!NHA.bienvenida&&NHA.pant!=="inicio"){ nhaAtras(); nhaGuardaAtras(); return; }
  if(NHA.bienvenida&&NHA.guia&&NHA.guia.ruta){ nhgAtras(); nhaGuardaAtras(); return; } // v47.29: atrás en los pasos de instalar
  try{ toast("Pulsa Atrás otra vez para salir de la app",3000); }catch(e){}
}
function nhaFecha(ts){ return ts?new Date(ts).toLocaleDateString("es-ES",{day:"numeric",month:"long",year:"numeric"}):"—"; }
const _nhaDots=`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>`;

// ── Pantalla ──────────────────────────────────────────────────────────────────
function nhaPantalla(){
  const app=document.getElementById("app");
  const m=DATA.members.find(x=>x.id===READONLY_ID); NHA.m=m;
  if(!m){ nhaError("no-existe"); return; }
  const salidaPend=!!(m.baja&&m.baja.v18&&!m.baja.pagada&&salidaResumenDatos(m));
  if(m.baja&&!salidaPend){ nhaError("cerrada"); return; }
  if(NHA.soyYo==null)NHA.soyYo=NHA_ADM||!nhaInstalada()||nhaIconoYaConfirmado(); // v47.29 · bloque 4
  if(NHA.soyYo===false){ app.innerHTML=nhaSoyYoHTML(m); return; }
  if(NHA.soyYo==="no"){ app.innerHTML=nhaSoyNoHTML(); return; }
  if(NHA.soyYo==="icono"){ app.innerHTML=nhaIconoPreguntaHTML(); return; }
  if(NHG_REANUDA&&!NHA_ADM){ NHA.guia={pila:[],ruta:NHG_REANUDA}; NHA.bienvenida=true; NHG_REANUDA=null; } // v47.33: recargó en los pasos de Android
  // v47.29 · bloque 2: la bienvenida sale la primera vez y, si ya usó el icono en este móvil y vuelve por el enlace, cada vez
  // (con «Busca NH en tu pantalla de inicio»), sin bloquear: «Entrar aquí ahora» entra con un toque
  if(NHA.bienvenida==null)NHA.bienvenida=!NHA_ADM&&!nhaInstalada()&&(!nhaBienvenidaVista()||nhaIconoUsadoAqui());
  if(NHA.bienvenida){ app.innerHTML=nhaBienvenidaHTML(m); return; }
  const esTerc=m.type==="tercero", g=nhaGrupo(m);
  const puedeSim=!esTerc&&!!m.joinMonth;
  // Barra de abajo. El responsable de un grupo tiene además «Mi grupo». v45.56: los simuladores ya no van aquí:
  // están en Inicio (los dos), en Ayudas («¿Cuánto puedo pedir?») y en Aportes («¿Cuánto puedo ganar?»).
  const pants=[["inicio","home","Inicio"]].concat(esTerc?[]:[["aportes","wallet","Aportes"]],[["ayudas","hand","Ayudas"]],g?[["grupo","users","Mi grupo"]]:[],[["mas","","Más"]]);
  const validas=pants.map(p=>p[0]).concat(puedeSim||esTerc?["simular"]:[],puedeSim&&NHA_PRUEBA_INV?["invitar"]:[],nhaMpPuede(m)&&!salidaPend?["permanencia"]:[]); // v46.83: Mi permanencia // v46.56: el tercero también simula su ayuda
  if(!validas.includes(NHA.pant))NHA.pant="inicio";
  let h=`<header class="nha-top${NHA.pant!=="inicio"?" sec":""}">${NHA.pant!=="inicio"?`<button class="nha-atras" onclick="nhaAtras()" aria-label="Volver a la pantalla anterior"><span aria-hidden="true">‹</span> Volver</button>`:""}<div class="nha-logo nha-luz"><span>NH</span></div><div class="nha-top-txt"><div class="nha-top-hola">Hola, ${nhaPrimerNombre(m)}</div><div class="nha-top-sub">Asociación Nuevos Horizontes</div></div></header><main class="nha-main">`;
  if(NHA.pant!=="simular")NHA.simGuia=false; // v47.22: los pasos para pedir solo cuando se llega desde la pregunta
  if(NHA.pant==="inicio")h+=nhaInicioHTML(m,salidaPend,g);
  else if(NHA.pant==="aportes")h+=nhaAportesHTML(m);
  else if(NHA.pant==="ayudas")h+=nhaAyudasHTML(m);
  else if(NHA.pant==="grupo")h+=nhaGrupoHTML(m,g);
  else if(NHA.pant==="simular")h+=nhaSimularHTML(m);
  else if(NHA.pant==="invitar")h+=nhaInvitarHTML(m);
  else if(NHA.pant==="permanencia")h+=nhaMpHTML(m); // v46.83 · GE-9
  else h+=nhaMasHTML(m);
  h+=`<div class="nha-pie">Datos al ${escH(nhaFecha(NHA.publicada))} · <button class="nha-pie-b" onclick="location.reload()">🔄 Actualizar</button><br>Solo consulta: los pagos los anota el coordinador · ${escH(APP_VERSION)}</div></main>`;
  h+=`<nav class="nha-nav">${pants.map(([id,ic,txt])=>`<button class="nha-nav-btn${NHA.pant===id?" on":""}" onclick="nhaIr('${id}',1)">${ic?_icSVG(ic):_nhaDots}<span>${txt}</span></button>`).join("")}</nav>`;
  if(MODAL){
    let c="";
    if(MODAL.type==="history")c=historyModalHTML();
    if(c)h+=`<div class="modal-bg" onclick="closeModal()"><div class="modal-sheet" onclick="event.stopPropagation()"><div class="modal-handle"></div>${c}</div></div>`;
  }
  if(NHA.instPanel&&!nhaInstalada()&&!NHA_ADM)h+=nhaInstPanelHTML(); // v46.60: hoja «Ponla en tu móvil», en la misma pantalla
  app.innerHTML=NHA_ADM_BAR+h;
}
// Título de cada pantalla: con el icono de la sección
function nhaTitulo(m,t,sub,ic){
  return `<div class="nha-tit"><div class="nha-tit-ic">${_icSVG(ic||"user")}</div><div><h1>${t}</h1></div></div>`; // v45.60: sin subtítulo (repetía el título)
}

// ── Inicio ──
// v46.58 (encargo «ajustes-simulador-ayuda»): el botón «¿Cuánto puedo pedir?» lleva la cifra de la persona (limiteAyudaDe:
// asociado según permanencia y aporte; tercero y Asociado Libre, 500 €). Tercero que ya tuvo su ayuda (AY-8, desde el
// 01/12/2026): «Tu próxima ayuda, como asociado · desde 700 €».
function nhaPedirBotonHTML(m){
  const cifra=t=>`<small class="nha-acc-cifra">${t}</small>`;
  if(m.type==="tercero"&&terceroYaTuvoSuAyuda(m))return `<span class="nha-acc-txt"><b>Tu próxima ayuda, como asociado</b>${cifra("desde "+fmtEur(limiteAyudaCon(12,REGLAS.APORTE_MINIMO))+"&nbsp;€")}</span>`;
  { const pz=pausaBloqueaAyuda(m); if(pz)return `<span class="nha-acc-txt"><b>¿Cuánto puedo pedir?</b>${cifra("Desde "+_txtIdx(pz.desde+pz.meses))}</span>`; } // v47.24 · PE-8
  const L=limiteAyudaNuevaDe(m); // v46.65 (Maestro v18.87): menos lo que le queda por devolver
  return `<span class="nha-acc-txt"><b>¿Cuánto puedo pedir?</b>${cifra(L>=REGLAS.AYUDA_MIN?"Hasta "+fmtEur(L)+"&nbsp;€":"Ahora, ninguna más")}</span>`;
}
function nhaInicioHTML(m,salidaPend,g){
  const esTerc=m.type==="tercero", p=nhaPartes(m,"resumen"), f=p.filas;
  let h="";
  // v45.70: abierta desde el navegador (sin el icono NH): aviso para instalarla; desaparece al abrirla desde el icono
  // v46.35: el aviso grande de instalar, solo la primera vez que se entra; después, una línea
  // v46.78: mientras no esté instalada, un botón fijo «Instalar la app» (siempre, no solo la primera vez) que vuelve a abrir la guía
  if(!NHA_ADM&&!nhaInstalada())h+=`<button class="nha-inst-fijo" onclick="nhaInstAbrir()"><span class="nha-item-ic">${_icSVG("mobile")}</span><b>Poner el icono NH en mi móvil</b><span class="nha-fl-c">›</span></button>`; // v47.29: mismo texto que el botón de la bienvenida; lleva directo a los pasos
  if(salidaPend)h+=salidaAvisoFichaHTML(m); else if(pausaVigente(m))h+=pausaAvisoFichaHTML(m);
  if(!salidaPend)h+=p.arriba.replace("<!--NHA-TOCA-->",nhaTocaHTML(m)); // lo que corresponde este mes
  if(!salidaPend)h+=nhaSolicitudHTML(m); // v46.55 · AY-9: tu solicitud de ayuda (vista previa «Asociado») (v45.63: no a quien ya ha salido: sus cuotas se descuentan de lo que recibe)
  if(!esTerc&&!salidaPend&&f["Total aportado al fondo"]){ // v46.93: con salida pendiente no va «Lo que llevas» (el aviso de salida ya da lo que recibe)
    h+=nhaLlevasHTML(m,f); // v46.9: una sola caja como suma (antes dos cuadros y «Llevas acumulado» aparte)
    if(!salidaPend)h+=nhaPermanenciaHTML(m,f); // v46.56: sin la tarjeta «Dos llaves» (Maestro v18.82: lo explica el simulador guiado)
  } else if(esTerc){
    h+=nhaTerceroAyudaHTML(m); // v46.9: cómo va su ayuda (antes «Tipo · Avalista · 1 activo · 1 cerrado»)
  }
  if(salidaPend)return h;
  h+=nhaImportanteHTML(m,g);
  if(esTerc)h+=`<div class="nha-accesos nha-acc-fila"><button onclick="abrirSimulador('${esc(m.id)}','ayuda')"><span class="nha-acc-ic">${_icSVG("bulb")}</span>${nhaPedirBotonHTML(m)}</button></div>`; // v46.56: también los terceros (sin asociarse o asociándose)
  if(!esTerc&&m.joinMonth)h+=`<div class="nha-accesos nha-acc-fila"><button onclick="abrirSimulador('${esc(m.id)}','ayuda')"><span class="nha-acc-ic">${_icSVG("bulb")}</span>${nhaPedirBotonHTML(m)}</button>
    <button onclick="abrirSimulador('${esc(m.id)}','ben')"><span class="nha-acc-ic">${_icSVG("sprout")}</span><b>¿Cuánto puedo ganar?</b><small>Simula tus beneficios</small></button></div>`;
  if(!esTerc&&m.joinMonth&&NHA_PRUEBA_INV)h+=`<button class="nha-invitar" onclick="nhaIr('invitar')"><span class="nha-acc-ic">${_icSVG("share")}</span><span><b>Invitar a alguien</b><small>Mándale la información por WhatsApp</small></span><span class="nha-fl-c">›</span></button>`; // v46.18
  return h;
}
// ── v46.55 · TU SOLICITUD DE AYUDA (Maestro v18.80 · AY-9; encargo «lista de espera», vista previa «Asociado» y
// «AsociadoSiguiente») ──────────────────────────────────────────────────────────────────────────────────────────
// Tarjeta en Inicio con su solicitud: importe, cuotas y cómo va (la pediste · el coordinador la ha apuntado · se decide en
// el cierre, como tarde el 24; o, si pasó de mes, que no alcanzó el dinero y sigue apuntada). Nunca su puesto en la lista
// ni las de otros (la ficha solo trae las suyas). «Cambiar o anular mi solicitud» envía una petición (tipo "solicitud").
function _nhaFechaLarga(dma){ const m=/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(String(dma||"").trim()); return m?`${+m[1]} de ${MONTHS_FULL[+m[2]-1].toLowerCase()}`:""; }
function _nhaMesDe(key){ const m=/^(\d{4})-(\d{2})$/.exec(key||""); return m?MONTHS_FULL[+m[2]-1].toLowerCase():""; }
// v46.64 (AY-10, AY-1): cuotas que puede pedir al cambiar su solicitud, las mismas que el simulador (_simgK): cuotasMaxDe =
// cuotasMaxCon con su permanencia y su aporte que cuenta (terceros y Asociado Libre, 5) y la última cuota dentro de su permanencia,
// contando desde el mes de la solicitud. Nunca menos de las que ya tiene la solicitud (las pudo apuntar así el coordinador).
function _nhaSolCuotasMax(m,s){
  let k=cuotasMaxDe(m); const c=(m.ciclo!=null?m.ciclo:12);
  if(c!==0&&!_ayudaCorta(m)&&m.joinMonth){ const p=String((s&&s.mes)||"").split("-"), base=p.length===2&&+p[0]&&+p[1]?(+p[0])*12+(+p[1]-1):_idxMes(DATA.reportMonth,DATA.reportYear); k=Math.min(k,Math.max(0,_finCon(m,c)-(base+1)+1)); }
  return Math.max(1,k,(s&&s.cuotas)|0);
}
// v46.64: si Firebase rechaza la petición (sus reglas no la admiten), no es la conexión: que avise al coordinador.
// ── v47.38 · ENVIAR PETICIONES CON MALA COBERTURA ────────────────────────────────────────────────
// Cada petición tiene un nombre que no cambia al reintentar: así, aunque se toque dos veces, solo llega una. Firebase no deja
// escribir dos veces la misma (allow update: if false). Si no contesta en 8 s se suelta el botón, pero el envío sigue vivo mientras
// la app esté abierta: al volver la conexión sale solo y se avisa. En el móvil solo se guarda una huella y la hora, ningún dato.
function nhaConLimite(p,ms){ let t; return Promise.race([p,new Promise((_,ko)=>{ t=setTimeout(()=>ko(Object.assign(new Error("tiempo"),{code:"nha-tiempo"})),ms); })]).finally(()=>clearTimeout(t)); }
const _NHA_FIJAS=["perm2","pausa","salida"]; // su nombre es <código>_<tipo> y la hora tiene que ser la de ahora (reglas de Firebase)
const _nhaEnVuelo={}; // tipo → {k, p}: lo que aún no ha contestado
function _nhaPend(){ try{ return JSON.parse(localStorage.getItem("nha-env-"+NHA.codigo)||"{}")||{}; }catch(e){ return {}; } }
function _nhaPendPon(k,ts){ try{ const o=_nhaPend(); Object.keys(o).forEach(x=>{ if(Date.now()-o[x]>864e5)delete o[x]; }); if(ts)o[k]=ts; else delete o[k]; if(Object.keys(o).length)localStorage.setItem("nha-env-"+NHA.codigo,JSON.stringify(o)); else localStorage.removeItem("nha-env-"+NHA.codigo); }catch(e){} }
function _nhaHuella(o){ const s=JSON.stringify(o); let h=5381; for(let i=0;i<s.length;i++)h=(Math.imul(h,33)^s.charCodeAt(i))>>>0; return o.tipo+"-"+h.toString(36)+s.length.toString(36); }
// obj sin «creada». hecho(ts,obj): lo que se apunta en el móvil cuando ha llegado (se llama una vez, también si llega tarde).
async function nhaEnviar(obj,hecho){
  if(navigator.onLine===false)throw Object.assign(new Error("sin red"),{code:"nha-sin-red"});
  const k=_nhaHuella(obj), t=obj.tipo, fija=_NHA_FIJAS.includes(t); let v=_nhaEnVuelo[t];
  if(v&&v.k!==k)throw Object.assign(new Error("otra en camino"),{code:"nha-otra"});
  if(!v){
    const antes=_nhaPend()[k], ts=(!fija&&antes)||Date.now(), o=Object.assign({},obj,{creada:ts}), id=NHA.codigo+"_"+(fija?t:ts);
    v=_nhaEnVuelo[t]={k,tarde:false};
    _nhaPendPon(k,ts);
    v.p=(async()=>{
      if(fija&&antes){ const ya=await window._fbFichas.leerPeticion(id); if(ya)return ya.creada||ts; } // el intento anterior sí llegó
      try{ const ok=await window._fbFichas.pedir(id,o); if(!ok)throw new Error("sin conexión"); }
      catch(e){ if(!(e&&e.code==="permission-denied"&&antes&&!fija))throw e; } // reintento de una que ya había llegado
      return ts;
    })();
    v.p.then(x=>{ delete _nhaEnVuelo[t]; _nhaPendPon(k,0); hecho(x,o); if(v.tarde){ render(); toast("✓ Ya se ha enviado tu petición. El coordinador la revisará.",6000); } },
      e=>{ delete _nhaEnVuelo[t]; if(e&&e.code==="permission-denied")_nhaPendPon(k,0); if(v.tarde)toast("Tu petición no se ha podido enviar. Vuelve a pedirla.",7000); });
  }
  else if(window._fbFichas.reconectar)window._fbFichas.reconectar().catch(()=>{}); // ya estaba en camino: solo se reintenta la conexión
  v.tarde=false;
  try{ return await nhaConLimite(v.p,8000); }catch(e){ if(e&&e.code==="nha-tiempo")v.tarde=true; throw e; }
}
function _nhaErrEnvio(e){ const c=e&&e.code;
  if(c==="nha-sin-red")return "📶 No tienes conexión. No se ha enviado nada: prueba cuando tengas internet.";
  if(c==="nha-tiempo")return "📶 Hay poca cobertura. No cierres la app: se enviará sola en cuanto se pueda y te avisaremos.";
  if(c==="nha-otra")return "Tu petición anterior aún se está enviando. Espera un momento.";
  return e&&e.code==="permission-denied"?"No se ha podido enviar: avisa al coordinador":"No se ha podido enviar. Revisa tu conexión e inténtalo otra vez."; }
function nhaSolicitudActual(m){
  const kRep=getMesKey(DATA.reportMonth,DATA.reportYear);
  const mias=(DATA.solicitudes||[]).filter(s=>s&&(!s.mid||s.mid===m.id)&&!s.anulada);
  const pend=mias.filter(s=>s.estado==="pendiente").sort((a,b)=>String(a.mes||"").localeCompare(String(b.mes||"")));
  return pend.length?pend[0]:null; // 17/11/2026 (Ángel): si no se otorga, la tarjeta desaparece; el coordinador se lo dice en persona
}
function _nhaSolCam(){ try{ const o=JSON.parse(localStorage.getItem("nha-solcam-"+NHA.codigo)||"null"); return o&&typeof o==="object"?o:null; }catch(e){ return null; } }
function _nhaSolCamSet(o){ try{ if(o)localStorage.setItem("nha-solcam-"+NHA.codigo,JSON.stringify(o)); else localStorage.removeItem("nha-solcam-"+NHA.codigo); }catch(e){} }
function nhaSolicitudHTML(m){
  const s=m?nhaSolicitudActual(m):null; if(!s)return "";
  const {cuotas}=ayudaCuotas(s.capital,s.cuotas,DATA.rate), kRep=getMesKey(DATA.reportMonth,DATA.reportYear);
  const hist=(s.historial||[]).filter(h=>h&&h.motivo==="dinero"), ult=hist[hist.length-1];
  const futuro=String(s.mes||kRep)>kRep, mesSol=_nhaMesDe(s.mes||kRep);
  // 17/11/2026 (Ángel): tono tranquilo, sin fechas que esperar ni hablar de falta de dinero
  const etiqueta=ult?"Sigue en la lista":futuro?`Apuntada para ${mesSol}`:"Apuntada en la lista";
  const ok=`<span class="nha-sol-ok"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
  const paso=(hecho,tit,sub)=>`<div class="nha-sol-paso">${hecho?ok:`<span class="nha-sol-no"></span>`}<div><b>${tit}</b>${sub?`<span>${sub}</span>`:""}</div></div>`;
  let h=`<div class="nha-sol-cab"><div>Tu solicitud de ayuda</div><div class="nha-sol-imp">${fmtEur(s.capital)} €</div>
    <div>${s.cuotas} ${s.cuotas===1?"cuota":"cuotas"} de ${fmtEur(cuotas[0])} €</div><div class="nha-sol-eti">${etiqueta}</div></div>
    <div class="nha-card nha-sol"><div class="nha-sol-tit">¿Cómo va?</div>`;
  if(s.pedida)h+=paso(true,"La pediste",_nhaFechaLarga(s.pedida));
  if(s.fecha)h+=paso(true,"El coordinador la ha apuntado",_nhaFechaLarga(s.fecha));
  if(ult)h+=paso(false,"Sigue en la lista, de las primeras","No tienes que pedirla otra vez");
  else h+=paso(false,"En espera","Cuando esté lista, te avisamos por WhatsApp");
  h+=`</div>`;
  {
    const pc=_nhaSolCam(), u=s.camUlt;
    const pendCam=pc&&pc.sid===s.id&&!(u&&u.ts>pc.ts)?pc:null;
    if(pendCam)h+=`<div class="nha-dl-pend">⏳ Has pedido ${pendCam.accion==="anular"?"anular tu solicitud":`cambiarla a ${fmtEur(pendCam.capital)} € en ${pendCam.cuotas} ${pendCam.cuotas===1?"cuota":"cuotas"}`}. Te contesta el coordinador.</div>`;
    else {
      if(u&&u.estado==="rechazada"&&Date.now()-u.ts<30*864e5)h+=`<div class="nha-dl-nota" style="margin:0 4px 8px">El cambio que pediste no se ha hecho: tu solicitud sigue como está.</div>`;
      h+=`<button class="nha-sol-link" onclick="NHA.solCam=!NHA.solCam;NHA.solCamArm=null;render()" aria-expanded="${NHA.solCam?"true":"false"}"><span>Cambiar o anular mi solicitud</span><span class="nha-sol-fl"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="${NHA.solCam?"M4 7l5 5 5-5":"M7 4l5 5-5 5"}" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button>`;
      if(NHA.solCam){
        const arm=NHA.solCamArm, capV=NHA.solCapTxt!=null?NHA.solCapTxt:String(s.capital), nV=NHA.solN||s.cuotas;
        h+=`<div class="nha-card nha-sol-cam">
          <div class="nha-txt" style="margin-bottom:8px">Se lo pides al coordinador. Hasta que lo haga, tu solicitud sigue igual.</div>
          <label class="nha-sol-lbl" for="nha-sol-cap">Nuevo importe (€)</label>
          <input id="nha-sol-cap" class="nha-sol-in" type="number" inputmode="numeric" min="${REGLAS.AYUDA_MIN}" max="${REGLAS.AYUDA_MAX}" step="50" value="${escH(capV)}" oninput="NHA.solCapTxt=this.value">
          <label class="nha-sol-lbl" for="nha-sol-n">Cuotas</label>
          <select id="nha-sol-n" class="nha-sol-in" onchange="NHA.solN=+this.value">${Array.from({length:_nhaSolCuotasMax(m,s)},(_,i)=>i+1).map(n=>`<option value="${n}"${n===nV?" selected":""}>${n} ${n===1?"cuota":"cuotas"}</option>`).join("")}</select>
          <button class="nha-btn${arm==="cambiar"?" arm":""}"${NHA.enviando?" disabled":""} onclick="nhaSolCamPedir('cambiar')">${arm==="cambiar"?"Toca otra vez para enviarlo":"Pedir el cambio"}</button>
          <button class="nha-btn nha-sol-anu${arm==="anular"?" arm":""}"${NHA.enviando?" disabled":""} onclick="nhaSolCamPedir('anular')">${arm==="anular"?"Toca otra vez para anularla":"Anular mi solicitud"}</button></div>`;
      }
    }
  }
  return h;
}
let _nhaSolT=null;
async function nhaSolCamPedir(accion){
  const m=NHA.m, s=m&&nhaSolicitudActual(m); if(!s||NHA.enviando)return;
  if(NHA_ADM){ toast("Es la vista del administrador: desde aquí no se envían peticiones",4000); return; }
  let cap=null, n=null;
  if(accion==="cambiar"){
    cap=Math.round(parseFloat(String(NHA.solCapTxt!=null?NHA.solCapTxt:s.capital).replace(",","."))||0); n=NHA.solN||s.cuotas;
    if(cap<REGLAS.AYUDA_MIN||cap>REGLAS.AYUDA_MAX){ toast(`El importe tiene que estar entre ${REGLAS.AYUDA_MIN} y ${fmtEur(REGLAS.AYUDA_MAX)} €`,4000); return; }
    { const L=limiteAyudaNuevaDe(m,undefined,{sid:s.id},_idxDeClave(s.mes)); if(cap>L){ toast(`Con lo que te queda por devolver, ahora puedes pedir como mucho ${fmtEur(L)} €`,4500); return; } } // v46.65: su solicitud no cuenta
    if(n>_nhaSolCuotasMax(m,s)){ toast(`Con tu permanencia y tu aporte, como mucho ${_nhaSolCuotasMax(m,s)} cuotas`,4000); return; } // v46.64 (AY-10)
    if(cap===s.capital&&n===s.cuotas){ toast("Cambia el importe o las cuotas",3500); return; }
  }
  if(NHA.solCamArm!==accion){ NHA.solCamArm=accion; render(); clearTimeout(_nhaSolT); _nhaSolT=setTimeout(()=>{ if(NHA.solCamArm===accion){ NHA.solCamArm=null; render(); } },5000); return; }
  clearTimeout(_nhaSolT); NHA.solCamArm=null;
  const obj={c:NHA.codigo,tipo:"solicitud",sid:String(s.id),accion};
  if(accion==="cambiar"){ obj.capital=cap; obj.cuotas=n; }
  NHA.enviando=true; render();
  try{
    await nhaEnviar(obj,ts=>_nhaSolCamSet({sid:s.id,accion,capital:cap,cuotas:n,ts}));
    NHA.enviando=false; NHA.solCam=false; NHA.solCapTxt=null; NHA.solN=null; render(); toast("✓ Enviado. El coordinador lo revisará.",5000);
  }catch(e){ console.error("[NH app] petición:",e); NHA.enviando=false; render(); toast(_nhaErrEnvio(e),5000); }
}
// ── v46.53/v46.56 · PEDIR MÁS PERMANENCIA O MÁS APORTE (Maestro v18.82 · AY-10; AP-4) ─────────────────────────────
// Desde la v46.56 los botones «Quiero ampliar a X meses» y «Quiero aportar 100 € al mes» están en el simulador guiado
// («Para conseguirlo», nhaQuieroHTML). Son peticiones (peticiones/{código_ms}); el coordinador las aprueba en su Inicio.
// Bajar el aporte NO se pide desde aquí: se habla con el coordinador (decisión de Ángel 16/11/2026, AP-4). Lo pedido se
// recuerda en este móvil hasta que llega la respuesta (m.cambioUlt, más nueva que la petición).
function _nhaCam(){ try{ const o=JSON.parse(localStorage.getItem("nha-cam-"+NHA.codigo)||"{}"); return o&&typeof o==="object"?o:{}; }catch(e){ return {}; } }
function _nhaCamSet(o){ try{ localStorage.setItem("nha-cam-"+NHA.codigo,JSON.stringify(o)); }catch(e){} }
function _nhaCamEstado(m,tipo){ // "pedido" · "rechazado" · ""
  const ts=_nhaCam()[tipo], u=m.cambioUlt;
  if(u&&u.tipo===tipo&&(!ts||u.ts>ts))return u.estado==="rechazada"&&Date.now()-u.ts<30*864e5?"rechazado":"";
  return ts?"pedido":"";
}
function nhaQuieroHTML(m,b){ // b = {tipo:"perm"|"aporte", v, t}
  const e=_nhaCamEstado(m,b.tipo);
  if(e==="pedido")return `<div class="nha-dl-pend">⏳ Ya lo has pedido${b.tipo==="perm"?": ampliar tu permanencia":": subir tu aporte"}. Te contesta el coordinador.</div>`;
  const arm=NHA.camArm===b.tipo;
  return (e==="rechazado"?`<div class="nha-dl-nota">El coordinador no lo ha aprobado esta vez. Si quieres, háblalo con él.</div>`:"")
    +`<button class="nha-btn nha-dl-btn${arm?" arm":""}"${NHA.enviando?" disabled":""} onclick="nhaCamPedir('${b.tipo}',${+b.v})">${arm?"Toca otra vez para enviarlo":b.t}</button>`;
}
let _nhaCamT=null;
async function nhaCamPedir(tipo,v){
  const m=NHA.m; if(!m||NHA.enviando)return;
  if(NHA_ADM){ toast("Es la vista del administrador: desde aquí no se envían peticiones",4000); return; }
  if(NHA.camArm!==tipo){ NHA.camArm=tipo; render(); clearTimeout(_nhaCamT); _nhaCamT=setTimeout(()=>{ if(NHA.camArm===tipo){ NHA.camArm=null; render(); } },5000); return; }
  clearTimeout(_nhaCamT); NHA.camArm=null;
  const pv=v===36?"36":"24", av=REGLAS.APORTE_OPCIONES.includes(v)&&v>=REGLAS.APORTE_ALTO?v:REGLAS.APORTE_ALTO;
  const obj=tipo==="perm"?{c:NHA.codigo,tipo:"perm",perm:pv}:{c:NHA.codigo,tipo:"aporte",aporte:av};
  NHA.enviando=true; render();
  try{
    await nhaEnviar(obj,ts=>{ const o=_nhaCam(); o[tipo]=ts; _nhaCamSet(o); });
    NHA.enviando=false; render(); toast("✓ Enviado. El coordinador lo revisará.",5000);
  }catch(e){ console.error("[NH app] petición:",e); NHA.enviando=false; render(); toast(_nhaErrEnvio(e),5000); }
}
// ── v46.18 (Ángel 08/11/2026): invitar a un familiar o amigo. Mensaje de WhatsApp + enlace a la página pública
// info/ (sin datos de nadie).
// v46.27 (Ángel 09/11/2026): sin «Tu WhatsApp» (el amigo contesta en el mismo chat), sin «Así le llegará» ni «Copiar
// el mensaje»: solo elegir qué le interesa y «Enviar por WhatsApp». El bono, en positivo. El enlace ya no lleva &w=
// (info/ lo sigue leyendo para los mensajes enviados antes).
// v46.18: EN PRUEBA. «Invitar a alguien» y el aviso del bono solo se ven abriendo la app con &prueba=1
// (se recuerda en ese móvil; &prueba=0 lo quita). Cuando Ángel lo apruebe, se quita esta condición.
const NHA_PRUEBA_INV=true; // v46.26 (Ángel 08/11/2026): «Invitar a alguien» y el aviso del bono, para todos (antes solo con &prueba=1)
function _nhaInvTexto(m){
  const q=NHA.inv||"todo", nom=m.name.split(" ")[0];
  // v46.76 (Ángel 28/11/2026): el enlace lleva solo «Nombre I.» (nombre de pila + inicial del apellido), no el nombre completo
  const pz=m.name.split(/\s+/).filter(Boolean), corto=pz.length>1?pz[0]+" "+pz[1].charAt(0).toUpperCase()+".":nom;
  const url=new URL("../info/",location.href); url.search=""; url.searchParams.set("p",q); url.searchParams.set("de",corto);
  const ej=12*REGLAS.APORTE_MINIMO+12*REGLAS.BENEFICIO_ANIO1;
  const lin=q==="ayuda"?`💶 Ayudas de hasta ${fmtEur(REGLAS.AYUDA_MAX)} €, según tu permanencia y tu aporte, que se devuelven poco a poco.` // v46.76: como el vídeo v3 (AY-10)
    :q==="ahorro"?`🌱 Aportas desde ${REGLAS.APORTE_MINIMO} € al mes y ganas beneficios: con ${REGLAS.APORTE_MINIMO} € al mes, en 12 meses recibes ${fmtEur(ej)} €.`
    :`💶 Ayudas cuando las necesitas y 🌱 beneficios por lo que aportas.`;
  return `Hola 👋 Te paso información de *Nuevos Horizontes*, el fondo de apoyo mutuo del que formo parte. Somos personas de confianza que aportamos cada mes y nos apoyamos cuando alguien lo necesita.\n${lin}\nMíralo aquí, son 2 minutos: ${url.href}\n— ${nom}`;
}
function nhaInvitarHTML(m){
  const q=NHA.inv||"todo", ch=(v,txt)=>`<button class="${q===v?"on":""}" onclick="NHA.inv='${v}';render()">${txt}</button>`;
  return nhaTitulo(m,"Invitar a alguien","Mándale la información por WhatsApp.","share")+
  `<div class="nha-card"><div class="nha-card-tit">Elige qué le interesa a tu amigo o familiar</div><div class="nha-chips">${ch("ayuda","💶 Pedir una ayuda")}${ch("ahorro","🌱 Ahorrar cada mes")}${ch("todo","🤝 Las dos cosas")}</div>
    <button class="nha-btn-wa" onclick="window.open('https://wa.me/?text='+encodeURIComponent(_nhaInvTexto(NHA.m)),'_blank')">💬 Enviar por WhatsApp</button>
  </div>
  <div class="nha-card nha-txt" style="font-size:15px;background:#E3F1E7;border-color:#CFE6D6">🤝 Cada persona que invitas hace el fondo <b>más fuerte para todos</b>. Y si se asocia, tú recibes un <b>bono de ${REGLAS.BONO_REFERIDO} €</b> en tu aporte.</div>`;
}
function nhaPermanenciaHTML(m,f){
  const meses=memberMonths(m), c=m.ciclo;
  const fin=f["Permanencia"]?((f["Permanencia"].html.match(/<span[^>]*>([^<]*)<\/span>/)||[])[1]||""):"";
  if(c===0)return `<div class="nha-perm"><div class="nha-perm-top"><span class="nha-perm-ic">${_icSVG("sprout")}</span><b>Tu permanencia</b><span class="nha-perm-n">Indefinida</span></div>
    <div class="nha-perm-txt">Llevas ${meses} ${meses===1?"mes":"meses"} en el fondo.</div>${nhaMpPuede(m)?`<button class="nha-ver" onclick="nhaMpAbrir()">Mi permanencia: pausar o terminar ›</button>`:""}</div>`;
  if(c==null)return "";
  const pct=Math.max(0,Math.min(100,Math.round(meses/c*100)));
  return `<div class="nha-perm"><div class="nha-perm-top"><span class="nha-perm-ic">${_icSVG("sprout")}</span><b>Tu permanencia</b><span class="nha-perm-n">${Math.max(0,Math.min(meses,c))} de ${c} meses</span></div>
    <div class="nha-barra"><div style="width:${pct}%"></div></div>
    <div class="nha-perm-txt">${(()=>{ const fi=finPermanenciaIdx(m), rep=_idxMes(DATA.reportMonth,DATA.reportYear);
      if(fi!=null&&fi-rep<=1)return `<b>${fi<rep?"Terminó en":"Termina en"} ${escH(_txtIdx(fi))}.</b>`; // v46.9: lo demás lo dice el aviso
      return `${fin?`Llega ${escH(fin)}.`:""} Puedes ampliarla cuando quieras.`; })()}</div>${m.joinMonth?`<button class="nha-ver" onclick="abrirSimulador('${esc(m.id)}','ben')">¿Cuánto recibiré al terminar? ›</button>`:""}${nhaMpPuede(m)?`<button class="nha-ver" onclick="nhaMpAbrir()">Mi permanencia: ampliar, pausar o terminar ›</button>`:""}</div>`;
}
// ── v46.83 · MI PERMANENCIA (Maestro v19.09 · GE-9; decisión de Ángel del 03/12/2026, opción A) ──────────────────────────────
// Tres peticiones: ampliar (perm2), pausar (pausa) y terminar (salida). Antes de enviar, ve cómo le afecta (cuentas en
// js/reglas.js: ampliarDatos, pausaPeticionPosible, terminarDatos). Se envían a peticiones/<código>_<tipo> (una pendiente de
// cada tipo; las reglas de Firebase no dejan otra hasta que el coordinador responde). Lo pendiente se lee de ahí (vale aunque
// cambie de móvil) y, si no se puede leer, de este móvil. La respuesta llega en su ficha: m.petUlt[tipo].
// «Terminar» va la última y discreta, y antes de las cifras enseña la pausa (no invitar a salir, decisión del 25/10/2026).
const NHA_MP_TIPOS=["perm2","pausa","salida"];
function nhaMpPuede(m){ return !!m&&m.type==="asociado"&&!!m.joinMonth&&m.ciclo!=null&&!m.baja; }
function _nhaMpLocal(){ try{ const o=JSON.parse(localStorage.getItem("nha-mp-"+NHA.codigo)||"{}"); return o&&typeof o==="object"?o:{}; }catch(e){ return {}; } }
function _nhaMpLocalSet(o){ try{ localStorage.setItem("nha-mp-"+NHA.codigo,JSON.stringify(o)); }catch(e){} }
async function nhaMpCargar(){ // lo pendiente, desde Firebase (su petición, por su nombre exacto)
  if(!window._fbFichas||!window._fbFichas.leerPeticion||!NHA.codigo)return;
  const o={}; let ok=true;
  for(const t of NHA_MP_TIPOS){ try{ o[t]=await window._fbFichas.leerPeticion(NHA.codigo+"_"+t); }catch(e){ ok=false; } }
  if(ok){ NHA.mpPend=o; if(NHA.pant==="permanencia")render(); }
}
function nhaMpAbrir(v){ NHA.mpVista=v||null; NHA.mpArm=null; nhaIr("permanencia"); if(!v)nhaMpCargar(); }
function nhaMpVer(v){ NHA.mpVista=v||null; NHA.mpArm=null; render(); window.scrollTo(0,0); }
// Estado de cada tipo: {estado:"pendiente"|"confirmada"|"rechazada"|"", ts, detalle, motivo}
function nhaMpEstado(m,t){
  const r=(m.petUlt||{})[t], srv=NHA.mpPend?NHA.mpPend[t]:undefined, loc=_nhaMpLocal()[t];
  if(srv)return {estado:"pendiente",ts:srv.creada,detalle:loc&&loc.detalle};
  if(srv===undefined&&loc&&!(r&&r.ts>loc.ts))return {estado:"pendiente",ts:loc.ts,detalle:loc.detalle};
  if(srv===null&&loc&&!(r&&r.ts>loc.ts)&&Date.now()-loc.ts<3*864e5)return {estado:"pendiente",ts:loc.ts,detalle:loc.detalle}; // ya respondida, pero su ficha aún no ha llegado
  if(r&&(r.estado==="rechazada"?Date.now()-r.ts<30*864e5:Date.now()-r.ts<60*864e5))return {estado:r.estado,ts:r.ts,enviada:r.enviada,detalle:r.detalle,motivo:r.motivo};
  return {estado:""};
}
const _nhaF=ts=>ts?new Date(ts).toLocaleDateString("es-ES",{day:"2-digit",month:"2-digit",year:"numeric"}):"";
const _nhaE=v=>fmtEur(v)+"&nbsp;€";
function _nhaMpFila(l,v){ return `<div class="nha-mp-fila"><span>${l}</span><b>${v}</b></div>`; }
function nhaMpHTML(m){
  const v=NHA.mpVista;
  if(v==="perm2")return nhaMpAmpliarHTML(m);
  if(v==="pausa")return nhaMpPausaHTML(m);
  if(v==="salida")return nhaMpTerminarHTML(m);
  let h=nhaTitulo(m,"Mi permanencia","","sprout");
  const fin=finPermanenciaIdx(m), d=m.ciclo>0?ampliarDatos(m):null, pagados=aportesConBeneficio(m,_idxMes(DATA.reportMonth,DATA.reportYear)).length;
  h+=`<div class="nha-card">
    ${_nhaMpFila("Permanencia",m.ciclo===0?"Indefinida":m.ciclo+" meses")}
    ${_nhaMpFila("Empezaste",escH(_txtIdx(_idxMes(m.joinMonth,m.joinYear))))}
    ${fin!=null?_nhaMpFila("Tu último aporte",escH(_txtIdx(fin))):""}
    ${_nhaMpFila("Aportes pagados",m.ciclo>0?`${pagados} de ${m.ciclo+0}`:String(pagados))}
    ${_nhaMpFila("Beneficio acumulado",_nhaE(beneficioGuardado(m)))}
    ${_nhaMpFila("Ayuda máxima que puedes pedir",_nhaE(limiteAyudaDe(m)))}</div>`;
  // Tus peticiones (pendientes y respuestas)
  const est=NHA_MP_TIPOS.map(t=>[t,nhaMpEstado(m,t)]).filter(([t,e])=>e.estado);
  if(est.length){ const nomb={perm2:"Ampliar mi permanencia",pausa:"Pausar mis aportes",salida:"Terminar mi permanencia"};
    h+=`<div class="nha-card"><div class="nha-card-tit">Tus peticiones</div>${est.map(([t,e])=>{
      const pill=e.estado==="pendiente"?`<span class="nha-mp-pill pend">⏳ Esperando</span>`:e.estado==="confirmada"?`<span class="nha-mp-pill ok">✓ Confirmada</span>`:`<span class="nha-mp-pill no">✕ No aprobada</span>`;
      const sub=e.estado==="pendiente"?`Enviada el ${_nhaF(e.ts)}. Te contesta el coordinador.`:e.estado==="confirmada"?`Confirmada el ${_nhaF(e.ts)}.`:`No aprobada el ${_nhaF(e.ts)}.${e.motivo?` «${escH(e.motivo)}»`:""} Si quieres, háblalo con el coordinador.`;
      return `<div class="nha-mp-est"><div class="nha-mp-est-t"><b>${escH(e.detalle||nomb[t])}</b>${pill}</div><div class="nha-mp-sub">${sub}</div></div>`; }).join("")}</div>`; }
  // Las tres peticiones (Terminar, la última y discreta)
  const pend=t=>nhaMpEstado(m,t).estado==="pendiente";
  if(d)h+=`<button class="nha-mp-b b1" onclick="nhaMpVer('perm2')"><b>Ampliar mi permanencia</b><small>${pend("perm2")?"Ya lo has pedido":`Pasar de ${d.de} a ${d.a} meses`}</small></button>`;
  h+=`<button class="nha-mp-b b2" onclick="nhaMpVer('pausa')"><b>Pausar mis aportes</b><small>${pend("pausa")?"Ya lo has pedido":"De 1 a 3 meses, sin dejar de ser asociado"}</small></button>`;
  h+=`<button class="nha-mp-b b3" onclick="nhaMpVer('salida')"><b>Terminar mi permanencia</b><small>${pend("salida")?"Ya lo has pedido":"Ver qué cobrarías y cuándo"}</small></button>`;
  h+=`<div class="nha-mp-nota">Todo lo que pidas aquí le llega al coordinador. Hasta que lo confirme, sigue valiendo lo de ahora.</div>`;
  return h;
}
function _nhaMpEnviarHTML(m,t,txt,clase,deshab){
  const e=nhaMpEstado(m,t);
  if(e.estado==="pendiente")return `<div class="nha-dl-pend">⏳ Ya lo has pedido el ${_nhaF(e.ts)}. Te contesta el coordinador.</div>`;
  if(NHA_ADM)return `<div class="nha-mp-nota">Vista del administrador: desde aquí no se envían peticiones.</div>`;
  const arm=NHA.mpArm===t;
  return `<button class="nha-btn ${clase||""}${arm?" arm":""}"${deshab||NHA.enviando?" disabled":""} onclick="nhaMpEnviar('${t}')">${arm?"Toca otra vez para enviarlo":txt}</button>`;
}
function nhaMpAmpliarHTML(m){
  const d=ampliarDatos(m); let h=nhaTitulo(m,"Ampliar mi permanencia","","sprout");
  if(!d)return h+`<div class="nha-card nha-txt">${m.ciclo===36?"Ya tienes la permanencia más larga (36 meses). Para seguir después, habla con el coordinador.":"Tu permanencia no se puede ampliar desde aquí: habla con el coordinador."}</div>`;
  const up=x=>`<span class="nha-mp-up">${x}</span>`;
  h+=`<div class="nha-card"><div class="nha-card-tit">De ${d.de} a ${d.a} meses</div>
    ${_nhaMpFila("Tu último aporte",`${escH(_txtIdx(d.finAntes))} → ${up(escH(_txtIdx(d.finNuevo)))}`)}
    ${_nhaMpFila("Ayuda máxima",`${_nhaE(d.maxAntes)} → ${up(_nhaE(d.maxNuevo))}`)}
    ${_nhaMpFila("Cuotas máximas",`${d.cuotasAntes} → ${up(d.cuotasNuevo)}`)}
    ${_nhaMpFila(`Beneficio por cada 50 € ${d.a===24?"el 2.º año":"el 3.er año"}`,up(_nhaE(d.tarifaNueva)))}
    ${_nhaMpFila("Beneficio total previsto",`${_nhaE(d.benAntes)} → ${up(_nhaE(d.benNuevo))}`)}</div>
    <div class="nha-mp-nota">Cuentas con tu aporte de ${d.aporte} € al mes, pagándolo todos los meses.</div>
    <div class="nha-mp-aviso">Ampliar no se puede deshacer: la permanencia nunca baja. Si amplías para pedir una ayuda más grande y te vas antes de devolverla, la devuelves de una vez.</div>`;
  return h+_nhaMpEnviarHTML(m,"perm2",`Pedir pasar a ${d.a} meses`);
}
function nhaMpPausaHTML(m){
  let h=nhaTitulo(m,"Pausar mis aportes","","cal");
  const rep=_idxMes(DATA.reportMonth,DATA.reportYear);
  if(NHA.mpDesde==null||NHA.mpDesde<rep+1)NHA.mpDesde=rep+1; if(!NHA.mpMeses)NHA.mpMeses=1;
  const desde=NHA.mpDesde, n=NHA.mpMeses, r=pausaPeticionPosible(m,desde), fin=finPermanenciaIdx(m);
  const chip=(t,on,fn)=>`<button class="nha-mp-chip${on?" on":""}" onclick="${fn}">${t}</button>`;
  h+=`<div class="nha-card"><div class="nha-card-tit">¿Cuántos meses?</div>
    <div class="nha-mp-chips">${REGLAS.PAUSA_MESES.map(k=>chip(k+(k===1?" mes":" meses"),n===k,`NHA.mpMeses=${k};NHA.mpArm=null;render()`)).join("")}</div>
    <div class="nha-card-tit" style="margin-top:10px">¿Desde cuándo?</div>
    <div class="nha-mp-chips">${[rep+1,rep+2].map(i=>chip(escH(_txtIdx(i)),desde===i,`NHA.mpDesde=${i};NHA.mpArm=null;render()`)).join("")}</div>
    ${_nhaMpFila("Sin aportar",escH(n===1?_txtIdx(desde):_mesSolo(desde)+" – "+_txtIdx(desde+n-1)))}
    ${_nhaMpFila("Vuelves a aportar",escH(_txtIdx(desde+n)))}
    ${fin!=null?_nhaMpFila("Tu último aporte",`${escH(_txtIdx(fin))} → <span class="nha-mp-up">${escH(_txtIdx(fin+n))}</span>`):""}</div>
  <div class="nha-card"><div class="nha-card-tit">Condiciones</div><ul class="nha-mp-ul">
    <li>Esos meses no aportas y no ganan beneficio.</li>
    <li>Sigues siendo asociado y no pierdes lo que llevas (no es un impago).</li>
    <li>Mientras dure, no puedes pedir ayudas nuevas. Si avalas a alguien, lo sigues avalando.</li>
    <li>${m.ciclo===0?"Con la indefinida, una pausa cada 12 meses.":"Solo una pausa en cada permanencia."}</li>
    <li>Tienes que estar al día hasta el mes anterior a la pausa.</li>
    <li>Si no vuelves en ${escH(_txtIdx(desde+n))}, sales como si tu último aporte fuera el de ${escH(_txtIdx(desde-1))}.</li></ul></div>`;
  h+=r.ok?`<div class="nha-mp-ok">✓ Puedes pedirla.${r.aviso?" "+escH(r.aviso):""}</div>`:`<div class="nha-mp-stop">${escH(r.motivo)}</div>`;
  return h+_nhaMpEnviarHTML(m,"pausa",`Pedir pausa de ${n} ${n===1?"mes":"meses"}`,"",!r.ok);
}
function nhaMpTerminarHTML(m){
  let h=nhaTitulo(m,"Terminar mi permanencia","","hand");
  const t=terminarDatos(m,Date.now()), hoy=new Date(), aval=m.avalaActiva, fin=t.tipo==="fin";
  if(!fin&&!pausaVigente(m))h+=`<div class="nha-mp-alt"><b>¿Es algo pasajero?</b> Puedes <b>pausar tus aportes de 1 a 3 meses</b> y seguir siendo asociado, sin perder lo que llevas. <button class="nha-mp-link" onclick="nhaMpVer('pausa')">Ver la pausa ›</button></div>`;
  else if(fin)h+=`<div class="nha-mp-alt"><b>Este es el último mes de tu permanencia.</b> Si quieres seguir, puedes <button class="nha-mp-link" onclick="nhaMpVer('perm2')">ampliarla ›</button></div>`;
  if(aval)h+=`<div class="nha-mp-stop"><b>Ahora no puedes terminar:</b> avalas la ayuda de otra persona y todavía la está devolviendo (última cuota prevista: ${escH(_txtIdx(aval.hasta))}). Cuando termine, podrás pedirlo. Si lo necesitas antes, habla con el coordinador.</div>`;
  h+=`<div class="nha-card"><div class="nha-card-tit">${aval?"Lo que cobrarías cuando puedas":`Si lo pides hoy (${hoy.getDate()} de ${MONTHS_FULL[hoy.getMonth()].toLowerCase()})`}</div>
    ${fin?`<div class="nha-mp-tipo">🏁 Terminas tu permanencia de ${m.ciclo} meses: recibes tus aportes y <b>todo tu beneficio</b>.</div>`:""}
    ${_nhaMpFila("Tu último aporte",escH(_txtIdx(t.ultimoIdx)))}
    ${_nhaMpFila("Cobras",`entre el 5 y el 10 de ${escH(_txtIdx(t.pagoIdx))}`)}
    ${_nhaMpFila(`Tus aportes (${t.n})`,_nhaE(t.capital))}
    ${_nhaMpFila(fin?"Tu beneficio":t.anios?`Beneficio que conservas (${t.anios} ${t.anios===1?"año":"años"})`:"Beneficio que conservas",_nhaE(t.conservado))}
    ${t.retirado>0?_nhaMpFila("Beneficio ya retirado","− "+_nhaE(t.retirado)):""}
    ${t.ayuda.n>0?`${_nhaMpFila("<b>Te corresponde</b>",_nhaE(t.corresponde))}${_nhaMpFila("Se descuenta lo que te queda de tu ayuda (capital + 5 %)","− "+_nhaE(t.ayuda.importe))}`:""}
    <div class="nha-mp-fila total"><span>${_aportePagadoKey(m,_keyDeIdx(t.ultimoIdx))?"Cobrarías, aproximadamente":"Si pagas tu último aporte, cobrarías unos"}</span><b>${_nhaE(Math.max(0,t.cobra))}</b></div></div>`; // v47.25 · SA-1: la misma cifra que «Si salgo hoy»
  if(t.perdido>0)h+=`<div class="nha-mp-aviso">${t.anios===0?"Con menos de 12 aportes pagados solo se devuelven los aportes":"Saliendo antes de terminar, solo conservas el beneficio de los años completos (12 aportes cada uno)"}: <b>perderías ${_nhaE(t.perdido)} de beneficio</b>.${t.espera?` Si sigues hasta ${escH(_txtIdx(t.espera.idx))} (${t.espera.anios*12} aportes), conservas ${_nhaE(t.espera.conservado)}.`:""}</div>`;
  if(t.ayuda.n>0)h+=`<div class="nha-mp-aviso">Tienes una ayuda sin terminar de devolver. Antes de salir, el coordinador te ofrecerá otras opciones (aplazar una cuota, pagarla con tu beneficio…). Si sales, lo que te queda se descuenta de lo que cobras.${t.cobra<0?" Tus aportes y tu beneficio no alcanzan: lo que falte lo hablas con el coordinador.":""}</div>`;
  if(t.enPausa)h+=`<div class="nha-mp-nota">Como estás en pausa, cuenta como si tu último aporte fuera el de ${escH(_txtIdx(t.ultimoIdx))}, y cobras al terminar la pausa.</div>`; // v47.24 · PE-8
  h+=`<div class="nha-mp-nota">${fin||t.enPausa?"":`Si lo pides a partir del día ${REGLAS.AVISO_DIA_CORTE+1}, tu último aporte sería el del mes siguiente. `}Es una cifra aproximada: la cierra el coordinador.</div>`;
  return h+_nhaMpEnviarHTML(m,"salida","Pedir terminar mi permanencia","nha-mp-btn-disc",!!aval);
}
let _nhaMpT=null;
async function nhaMpEnviar(t){
  const m=NHA.m; if(!m||NHA.enviando)return;
  if(NHA_ADM){ toast("Es la vista del administrador: desde aquí no se envían peticiones",4000); return; }
  if(NHA.mpArm!==t){ NHA.mpArm=t; render(); clearTimeout(_nhaMpT); _nhaMpT=setTimeout(()=>{ if(NHA.mpArm===t){ NHA.mpArm=null; render(); } },5000); return; }
  clearTimeout(_nhaMpT); NHA.mpArm=null;
  let obj, det;
  if(t==="perm2"){ const d=ampliarDatos(m); if(!d)return; obj={c:NHA.codigo,tipo:"perm2",perm:String(d.a)}; det=`Ampliar a ${d.a} meses`; }
  else if(t==="pausa"){ const r=pausaPeticionPosible(m,NHA.mpDesde); if(!r.ok){ toast(r.motivo,5000); return; }
    const n=NHA.mpMeses, d=NHA.mpDesde; obj={c:NHA.codigo,tipo:"pausa",meses:n,desde:_keyDeIdx(d)};
    det=`Pausa de ${n} ${n===1?"mes":"meses"} (${n===1?_txtIdx(d):_mesSolo(d)+" – "+_txtIdx(d+n-1)})`; }
  else { if(m.avalaActiva)return; obj={c:NHA.codigo,tipo:"salida"}; det="Terminar mi permanencia"; }
  NHA.enviando=true; render();
  try{
    await nhaEnviar(obj,(ts,env)=>{ const o=_nhaMpLocal(); o[t]={ts,detalle:det}; _nhaMpLocalSet(o);
      if(NHA.mpPend)NHA.mpPend[t]=Object.assign({},env,{creada:ts}); });
    NHA.enviando=false; NHA.mpVista=null; render(); window.scrollTo(0,0); toast("✓ Enviado. El coordinador lo revisará.",5000);
  }catch(e){ console.error("[NH app] petición:",e); NHA.enviando=false; render();
    toast(e&&e.code==="permission-denied"?"Ya tienes una petición igual esperando respuesta, o no se ha podido enviar: avisa al coordinador":_nhaErrEnvio(e),6000); }
}
// v46.9: lo que lleva en el fondo, como una suma (mismas cifras que su ficha)
function nhaLlevasHTML(m,f){
  const num=k=>f[k]?f[k].html:"—", ret=Object.keys(f).find(k=>/^Beneficio ya retirado/.test(k));
  const desde=f["Mes de ingreso"]?f["Mes de ingreso"].txt.toLowerCase():"", tot=f["Llevas acumulado hasta ahora"]?f["Llevas acumulado hasta ahora"].txt:"";
  if(/^0(,00)?\s*€$/.test(String(tot).trim()))return `<div class="nha-card nha-llevas"><div class="nha-card-tit">Lo que llevas</div><div class="nha-txt">Empiezas este mes: tu primer aporte es el de ${escH(MONTHS_FULL[MONTHS.indexOf(DATA.reportMonth)].toLowerCase())}. Aquí irás viendo lo que llevas aportado y tus beneficios.</div></div>`;
  return `<div class="nha-card nha-llevas"><div class="nha-card-tit">Lo que llevas</div>
    <div class="nha-l-f"><span>Has aportado${desde?`<small>Desde ${escH(desde)}</small>`:""}</span><b>${num("Total aportado al fondo")}</b></div>
    <div class="nha-l-f nha-l-c"><span>Beneficio acumulado</span><b class="nha-verde">${num("Beneficios acumulados").replace(/^\+\s*/,"<s>+</s>")}</b></div>
    ${ret?`<div class="nha-l-f"><span>${f[ret].lblHtml}</span><b>${f[ret].html.replace(/^−\s*/,"<s>−</s>")}</b></div>`:""}
    <div class="nha-l-t"><span>Llevas en total</span><b>${num("Llevas acumulado hasta ahora")}</b></div><button class="nha-ver" onclick="nhaIr('aportes')">Ver mis aportes y beneficios ›</button></div>`;
}
// v46.9: tercero: cómo va su ayuda (cuotas pagadas, barra y cuándo termina) y su aval
function nhaTerceroAyudaHTML(m){
  const av=avalistaNombre(m); let h="";
  (m.loans||[]).forEach(l=>{ const n=(l.pays||[]).length, pag=l.pays.filter(p=>p.paid).length, u=l.pays[n-1], pct=n?Math.round(pag/n*100):0;
    h+=`<div class="nha-perm nha-terc"><div class="nha-perm-top"><span class="nha-perm-ic">${_icSVG("hand")}</span><b>Tu ayuda de ${fmtEur(l.capital)}&nbsp;€</b><span class="nha-perm-n">${pag} de ${n} ${n===1?"cuota":"cuotas"}</span></div>
      <div class="nha-barra"><div style="width:${pct}%"></div></div>
      <div class="nha-perm-txt">${pag>=n?"Ya la has devuelto entera.":`Te ${n-pag===1?"queda 1 cuota":"quedan "+(n-pag)+" cuotas"}. La última es en ${escH(MONTHS_FULL[MONTHS.indexOf(u.m)].toLowerCase())} ${u.y}.`}</div></div>`; });
  if(av)h+=`<div class="nha-card nha-txt" style="padding:12px 16px">Tu aval: <b>${escH(av)}</b></div>`;
  return h;
}
function nhaImportanteHTML(m,g){
  const items=[], rep=_idxMes(DATA.reportMonth,DATA.reportYear);
  (m.loans||[]).forEach(l=>{ const i=(l.pays||[]).findIndex(p=>!p.paid); if(i<0)return;
    const p=l.pays[i], pag=l.pays.filter(x=>x.paid).length, ult=esUltimaCuota(l,i);
    if(p.m===DATA.reportMonth&&p.y===DATA.reportYear)return; // v46.1: la de este mes ya sale en «Lo que te toca»
    if(_idxMes(p.m,p.y)<rep){ items.push([_icSVG("cal"),`Cuota de ${MONTHS_FULL[MONTHS.indexOf(p.m)].toLowerCase()}, sin pagar`,`${fmtEur(cuotaDe(l,i))} € de tu ayuda de ${fmtEur(l.capital)} € · llevas ${pag} de ${l.n} pagadas`,"ayudas"]); return; } // v47.19: ya pasó: no es la «próxima»
    items.push([_icSVG("cal"),`${ult?"Última cuota":"Próxima cuota"} de tu ayuda de ${fmtEur(l.capital)} €`,`${fmtEur(cuotaDe(l,i))} € · ${MONTHS_FULL[MONTHS.indexOf(p.m)].toLowerCase()} ${p.y} · llevas ${pag} de ${l.n} pagadas`,"ayudas"]); });
  (DATA.solicitudes||[]).forEach(s=>{ if(s.mid&&s.mid!==m.id)return; // v45.63: solo las suyas (la ficha ya trae solo las suyas)
    const mi=s.mes&&/^\d{4}-\d{2}$/.test(s.mes)?MONTHS_FULL[parseInt(s.mes.slice(5))-1].toLowerCase():"";
    if(s.estado==="pendiente"&&!nhaSolicitudActual(m))items.push([_icSVG("clip"),`Tu solicitud de ${fmtEur(s.capital)} € está apuntada`,`${s.cuotas} ${s.cuotas===1?"cuota":"cuotas"}${mi?` · para ${mi}`:""}. Te avisaremos cuando se decida.`,"ayudas"]);
    else if(s.estado==="otorgada"&&s.mesOtorgada===getMesKey(DATA.reportMonth,DATA.reportYear))items.push([_icSVG("check"),`Tu ayuda de ${fmtEur(s.capital)} € está aprobada`,`Este mes. La verás en «Ayudas».`,"ayudas"]);
  });
  // v46.18: bono por referido (lo apunta el administrador al dar de alta a la persona que trajo)
  if(NHA_PRUEBA_INV){ const r=(DATA.referidos&&DATA.referidos[m.id])||{}, kRep=getMesKey(DATA.reportMonth,DATA.reportYear);
    Object.keys(r).sort().forEach(k=>{ if(k<kRep)return; const v=r[k]||{}, ns=nombresCortosTxt(v.nombres).split(",").map(x=>x.trim()).filter(Boolean), n=v.n||ns.length||1; /* v46.85: nombres cortos */
      const mes=MONTHS_FULL[parseInt(k.slice(5))-1].toLowerCase()+" "+k.slice(0,4), y=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" y "+a[a.length-1];
      items.push([_icSVG("gift"),`${escH(y(ns))} ${ns.length>1?"se han dado":"se ha dado"} de alta gracias a ti`,k===kRep?`Tu bono de ${fmtEur(REGLAS.BONO_REFERIDO*n)} € ya está en «Lo que te toca» de este mes.`:`Recibirás tu bono de ${fmtEur(REGLAS.BONO_REFERIDO*n)} € en el aporte de ${mes}.`,"inicio"]); }); }
  const pe=nhaPeticionLocal();
  if(pe&&!(DATA.solicitudes||[]).some(s=>s.origen==="app"&&s.estado!=="no"&&Math.abs((s.capital||0)-pe.capital)<0.01))
    items.push([_icSVG("mobile"),`Has pedido una ayuda de ${fmtEur(pe.capital)} €`,`El ${new Date(pe.ts).toLocaleDateString("es-ES",{day:"numeric",month:"long"})}. El coordinador lo revisará y te avisará.`,"ayudas"]);
  if(g){ const ms=[g.principalId,...(g.miembros||[])].map(id=>DATA.members.find(x=>x.id===id)).filter(x=>x&&activoEnReporte(x)&&enGrupoMes(x)); // v46.88 · GE-10
    const tot=_r2(ms.reduce((s,x)=>s+totalDelMes(x,DATA.reportMonth,DATA.reportYear).total,0)), pend=_r2(ms.reduce((s,x)=>s+totalDelMes(x,DATA.reportMonth,DATA.reportYear).pendiente,0));
    items.push([_icSVG("users"),pend>0?`Tu grupo: cobrado ${fmtEur(_r2(tot-pend))} de ${fmtEur(tot)} €`:`Tu grupo: todo cobrado (${fmtEur(tot)} €)`,pend>0?"Toca para ver quién falta":"Toca para verlo",`grupo`]); } // v46.9: la cifra una sola vez
  { const av=(typeof avisosPermanencia==="function"?avisosPermanencia(DATA.reportMonth,DATA.reportYear):[]).find(a=>a.m.id===m.id&&(a.tipo==="fin"||a.tipo==="pasada"||a.tipo==="vuelta"));
    // v46.82 (Maestro PE-5): con 12 o 24 meses, si no dice nada, la permanencia se amplía sola y tiene el primer mes ampliado para decir que termina, sin perder beneficio; con 36 meses no sigue sola. Sin fecha de cobro a propósito: si lo dice en el último mes cobra el mes siguiente, y si lo dice en el primer mes ampliado, el otro (PE-5, ejemplo de Rosa). «tipo vuelta» solo existe tras «✓ Ampliar a N meses» (ampliarSola, sin decisión); la ampliación que pide la persona se anota en ⚙️ y no deja aviso
    if(av){ const sig=av.tipo==="vuelta"?m.ampliaSola.a:permSiguiente(m.ciclo), idxR=_idxMes(DATA.reportMonth,DATA.reportYear); let t,s;
      if(av.tipo==="fin"){ const tp=salidaPrevistaFin(m,av.fin).total; /* v46.74: la misma cifra que ve el coordinador en Avisos y Permanencias */
        t=`Tu permanencia termina en ${_txtIdx(av.fin)}`;
        s=sig?`Si no dices nada, tu permanencia pasa sola a ${sig} meses. Si prefieres terminar, díselo al coordinador antes de que acabe ${_txtIdx(av.fin+1)} y cobras unos ${fmtEur(tp)} €. No pierdes beneficio.`
             :`Con ${m.ciclo} meses no sigue sola: habla con el coordinador para decidir si sigues (sin fecha de fin) o terminas. Si terminas, cobras en ${_txtIdx(av.fin+1)} unos ${fmtEur(tp)} €.`; }
      else if(sig){ t=`Tu permanencia se ha ampliado a ${sig} meses`;
        s=`Terminó en ${_txtIdx(av.fin)} y no dijiste nada, así que sigue sola.`+(idxR===av.fin+1?` Si prefieres terminar, díselo al coordinador antes de que acabe ${_txtIdx(idxR)}: no pierdes beneficio.`:` Mira cuánto ganas ahora.`); }
      else { t=`Tu permanencia terminó en ${_txtIdx(av.fin)}`; s=`Con ${m.ciclo} meses no sigue sola: habla con el coordinador para decidir si sigues (sin fecha de fin) o terminas.`; }
      items.unshift([_icSVG("sprout"),t,s,"sim-ben"]); } } // v46.9
  if(!items.length)return ""; // v46.9: sin avisos, no se pinta la caja
  let h=`<div class="nha-card"><div class="nha-card-tit">Tus avisos</div>`;
  items.forEach(([ic,t,s,ir])=>{ t=t.replace(/ €/g,"&nbsp;€"); s=s.replace(/ €/g,"&nbsp;€"); h+=`<button class="nha-item" onclick="${ir==="sim-ben"?`abrirSimulador('${esc(m.id)}','ben')`:`nhaIr('${ir}')`}"><span class="nha-item-ic">${ic}</span><span class="nha-item-txt"><b>${t}</b><span>${s}</span></span><span class="nha-item-fl">›</span></button>`; });
  return h+`</div>`;
}

// ── Aportes (y beneficios) ──
function nhaSalHoyHTML(m){ // v46.39: «¿Y si salgo hoy?» debajo de lo acumulado; mismo cuadro que el simulador (siSalesHoyHTML)
  if(m.type==="tercero"||m.baja||!m.joinMonth||typeof siSalesHoyHTML!=="function")return ""; const c=siSalesHoyHTML(m); if(!c)return "";
  return `<div class="nha-card"><button class="nha-ver" style="margin-top:0;border-top:none;padding-top:0" onclick="NHA.salHoy=!NHA.salHoy;render()">Si salgo hoy, ¿cuánto recibo? ›</button>${NHA.salHoy?`<div style="margin-top:10px">${c}</div>`:""}</div>`;
}
function nhaAportesHTML(m){
  const a=nhaPartes(m,"aportes"), b=nhaPartes(m,"beneficios");
  return nhaTitulo(m,"Mis aportes y beneficios","Lo que has aportado y tus beneficios.","wallet")+a.cuerpo.replace(/<div class="ft-card-title">💰 Tus aportes<\/div>/,"")+(b.cuerpo?`<div class="nha-sec">Beneficios</div>`+b.cuerpo:"")+nhaSalHoyHTML(m)+nhaSimBotonesHTML(m,"ben");
}
// ── Ayudas ──
// v47.39: «a, b y c». Se une la lista, no el texto ya escrito: los decimales también llevan coma (133,33 €)
function nhaListaY(l){ return l.length<2?l.join(""):l.slice(0,-1).join(", ")+" y "+l[l.length-1]; }
function nhaAyudasHTML(m){
  const a=nhaPartes(m,"ayudas"), esTerc=m.type==="tercero";
  let h=nhaTitulo(m,"Mis ayudas","Tus cuotas, mes a mes.","hand");
  const sal=m.baja&&m.baja.v18&&!m.baja.pagada?m.baja:null; // v45.64: quien ya ha salido: lo que le falte se descuenta de lo que recibe (SA-10)
  if(sal&&sal.ayudaDescontada>0)h+=`<div class="nha-aviso" style="font-size:15px">Lo que te queda por pagar de tu ayuda (<b>${fmtEur(sal.ayudaDescontada)}&nbsp;€</b>) <b>no tienes que pagarlo</b>: ya está descontado de lo que recibes al salir.</div>`;
  if(!sal&&m.loans&&m.loans.length){ const pd=pendAll(m); let fin=null; // v46.35: resumen arriba (lo que queda y cuándo termina)
    m.loans.forEach(l=>(l.pays||[]).forEach(p=>{ if(!p.paid){ const ix=_idxMes(p.m,p.y); if(fin==null||ix>fin)fin=ix; } }));
    // v47.20 · NH 49 bloque 3: «Te quedan 4 cuotas de 125 €» (si no son iguales, «4 cuotas: 2 de 134 € y 2 de 133 €»)
    const imps=[]; m.loans.forEach(l=>(l.pays||[]).forEach((p,i)=>{ if(!p.paid)imps.push(cuotaDe(l,i)); }));
    const por={}; imps.forEach(v=>por[v]=(por[v]||0)+1); const ks=Object.keys(por).map(Number).sort((a,b)=>b-a), nC=imps.length;
    const cuo=n=>n===1?"1 cuota":n+" cuotas";
    const frase=!nC?"":ks.length===1?`Te ${nC===1?"queda":"quedan"} <b>${cuo(nC)} de ${fmtEur(ks[0])}&nbsp;€</b>`
      :ks.length<=3?`Te quedan <b>${cuo(nC)}</b>: ${nhaListaY(ks.map(k=>`${por[k]} de ${fmtEur(k)}&nbsp;€`))}`:`Te quedan <b>${cuo(nC)}</b>`;
    if(pd>0&&fin!=null)h+=`<div class="nha-card nha-resumen">${frase}<small>${fmtEur(pd)}&nbsp;€ en total · Terminas en ${escH(_txtIdx(fin))}</small></div>`; }
  h+=a.cuerpo;
  if(sal)return h;
  if(!esTerc&&m.joinMonth)h+=`<div class="nha-card nha-pedir"><div class="nha-card-tit">¿Necesitas una ayuda?</div>
    <div class="nha-txt">Mira cuánto puedes pedir y en cuántos meses devolverlo. Si te encaja, desde ahí mismo se lo pides al coordinador.</div>
    <button class="nha-btn" onclick="abrirSimulador('${esc(m.id)}','ayuda')">💡 ¿Cuánto puedo pedir?</button></div>`;
  else if(esTerc)h+=`<div class="nha-card"><div class="nha-txt">Para pedir una ayuda, habla con tu aval o con el coordinador.</div></div>`;
  return h;
}
// ── Mi grupo (solo el responsable) ──
function nhaGrupoHTML(m,g){
  const rm=DATA.reportMonth, ry=DATA.reportYear, ids=[g.principalId,...(g.miembros||[])];
  const ms=ids.map(id=>DATA.members.find(x=>x.id===id)).filter(x=>x&&enGrupoMes(x,rm,ry)), act=ms.filter(activoEnReporte); // v46.88 · GE-10: sin los terceros que ya terminaron
  const tot=_r2(act.reduce((s,x)=>s+totalDelMes(x,rm,ry).total,0)), pend=_r2(act.reduce((s,x)=>s+totalDelMes(x,rm,ry).pendiente,0)), abiertos=_nAbiertosG(ms,rm,ry);
  let h=nhaTitulo(m,"Mi grupo","Lo de este mes de cada persona de tu grupo.","users");
  const nOk=act.filter(x=>totalDelMes(x,rm,ry).alDia).length, pct=tot>0?Math.round((tot-pend)/tot*100):100;
  h+=`<div class="nha-grupo"><div class="nha-grupo-mes">${escH(MONTHS_FULL[MONTHS.indexOf(rm)])} ${ry} · ${act.length} ${act.length===1?"persona":"personas"}</div>
    <div class="nha-grupo-lbl">Total del grupo este mes</div><div class="nha-grupo-num">${fmtEur(tot)}&nbsp;€${abiertos>0?`<span> + los aportes</span>`:""}</div>
    <div class="nha-grupo-barra"><div style="width:${pct}%"></div></div>
    <div class="nha-grupo-2"><div><small>Anotado por el coordinador</small><b>${fmtEur(_r2(tot-pend))}&nbsp;€</b></div><div class="${pend>0?"falta":""}"><small>Falta por anotar</small><b>${fmtEur(pend)}&nbsp;€</b></div></div>
</div>`; // v46.1: sin «N al día · N pendientes» (lo dicen «Quién falta» y «Al día»)
  if(_nBaseG(ms,rm,ry)>0)h+=`<div class="nha-nota">Los aportes aún sin pagar se cuentan con 50 €: cada uno puede aportar 50, 100, 150 o 200 €.</div>`;
  h+=nhaCtlResumenHTML(m,act,rm,ry);
  // Estado de cada persona (una fila); al tocarla se abre su detalle, el mismo del reporte de grupo
  h+=`<div class="nha-card nha-gest">
    ${false?`<div class="nha-leyenda"><span class="nha-ctl-c nha-ley-c"></span><span>Toca el <b>círculo</b> cuando esa persona te pague: se marca como pagado a ti.</span></div><div class="nha-leyenda"><span class="nha-ley-fl">›</span><span>Toca su <b>nombre</b> o la <b>flecha</b> para ver todo su detalle.</span></div>${act.some(x=>{const t=totalDelMes(x,rm,ry);return !t.alDia&&nhaCtlAporteLibre(x,t);})?`<div class="nha-leyenda"><span class="nha-ley-fl" style="font-size:13px">▾</span><span>Si alguien pone <b>más de 50 €</b> de aporte, toca su botón <b>«▾&nbsp;50&nbsp;€»</b> y elige cuánto.</span></div>`:""}`:""}`; // v45.66: título con el nombre del responsable; las instrucciones, plegadas
  const ctl=nhaCtlLeer(), falta=[], listos=[];
  // v46.1 (Ángel 06/11/2026): «Quién falta» y «Al día»; cada persona como una suma (importes a la derecha, total debajo)
  act.forEach(x=>{ const t=totalDelMes(x,rm,ry), ab=!!DESP["nhag-"+x.id];
    const marca=!t.alDia&&ctl[x.id]!=null?ctl[x.id]:null;
    const lib=nhaCtlAporteLibre(x,t), cls=t.alDia?"ok":marca!=null?"dado":"pend";
    const circ=t.alDia?`<span class="nha-ctl-c ok" title="Al día">✓</span>`
      :`<button class="nha-ctl-c${marca!=null?" on":""}" aria-label="${marca!=null?"Quitar la marca":"Me lo ha dado"}" onclick="nhaCtlToca('${esc(x.id)}')">${marca!=null?"✓":""}</button>`;
    const abrir=`onclick="nhaGFila('${esc(x.id)}')"`;
    const lin=[];
    if(!t.alDia&&marca==null){
      if(!t.esTerc&&!t.aportePagado&&t.aporteImporte>0)lin.push(`<div class="nha-gl2"><span>Aporte</span>${lib?`<button class="nha-gsel2" onclick="NHA.ctlPreg=NHA.ctlPreg==='${esc(x.id)}'?null:'${esc(x.id)}';render()"><span class="nha-ap-fl">▾</span>${fmtEur(t.aporteImporte)}&nbsp;€</button>`:`<b>${fmtEur(t.aporteImporte)}&nbsp;€</b>`}</div>`);
      t.cuotas.filter(c=>!c.paid).forEach(c=>{ const n=c.loan.pays.length, k=c.idx+1;
        const et=c.aplazada?"Cuota aplazada":k===n?(n===1?"Cuota de su ayuda":"Última cuota"):`Cuota ${k} de ${n}`;
        lin.push(`<div class="nha-gl2"><span>${et}</span><b>${lin.length?"<s>+</s>":""}${fmtEur(c.inst)}&nbsp;€</b></div>`); });
      if(lin.length>1)lin.push(`<div class="nha-gl2 nha-gt"><span>Total</span><b>${fmtEur(t.pendiente)}&nbsp;€</b></div>`);
    }
    const der=t.alDia?`<span class="nha-gtag">${t.total>0?`Pagó ${fmtEur(t.total)}&nbsp;€`:"Al día"}</span>`:marca!=null?`<span class="nha-gtag">Te dio ${fmtEur(marca)}&nbsp;€</span>`:"";
    let f=`<div class="nha-gf ${cls}">${circ}<div class="nha-gb"><div class="nha-gtop"><button class="nha-gnom" ${abrir}>${escH(nombreCorto(x))}${x.id===m.id?" (tú)":""}</button>${der}</div>${lin.join("")}</div><button class="nha-gfl" ${abrir} aria-label="Ver detalle"><span class="nha-item-fl" style="transform:rotate(${ab?90:0}deg)">›</span></button></div>`;
    if(NHA.ctlPreg===x.id)f+=nhaCtlPreguntaHTML(x,t);
    if(ab)f+=`<div class="nha-gdet">${fichaResumenHTML(x)}${t.alDia?"":`<button class="nha-btn nha-wa" onclick="nhaCtlWaPersona('${esc(x.id)}')">💬 Enviar a ${nhaPrimerNombre(x)} lo que le queda</button>`}<button class="nha-gdet-cerrar" onclick="nhaGFila('${esc(x.id)}')">Cerrar ✕</button></div>`;
    (t.alDia||marca!=null?listos:falta).push(f); });
  h+=falta.length?`<div class="nha-sec-t">Quién falta <span class="nha-n pend">${falta.length}</span></div>${falta.join("")}`:`<div class="nha-vacio">Todos han pagado este mes.</div>`;
  h+=`</div>`;
  if(listos.length)h+=`<div class="nha-card nha-gest"><div class="nha-sec-t">Al día <span class="nha-n ok">${listos.length}</span></div>${listos.join("")}</div>`;
  return h;
}
// v46.98 (Maestro v19.28 · GE-7, Ángel 09/12/2026): la cuenta con el responsable es una herramienta interna del coordinador
// («Cuenta con…»): ya no sale en Mi grupo (se quitó «Tu cuenta con el coordinador», nhaCuentaJefeHTML, de la v46.88) ni llega en su ficha.
// ── «Tu control» del responsable (v45.56, decisión de Ángel 30/10/2026) ──
// Marcas SOLO en el móvil del responsable (localStorage, por código y mes). No se escribe nada en
// Firestore, ni en la app del administrador, ni en el Excel: lo que cuenta es lo que anota el administrador.
function nhaCtlKey(){ return "nha-ctl-"+NHA.codigo+"-"+DATA.reportYear+"-"+DATA.reportMonth; }
function nhaCtlLeer(){ try{ const o=JSON.parse(localStorage.getItem(nhaCtlKey())||"{}"); return o&&typeof o==="object"?o:{}; }catch(e){ return {}; } }
function nhaCtlGuardar(o){
  try{
    const k=nhaCtlKey(), pre="nha-ctl-"+NHA.codigo+"-";
    for(let i=localStorage.length-1;i>=0;i--){ const kk=localStorage.key(i); if(kk&&kk.startsWith(pre)&&kk!==k)localStorage.removeItem(kk); } // meses pasados: fuera
    if(Object.keys(o).length)localStorage.setItem(k,JSON.stringify(o)); else localStorage.removeItem(k);
  }catch(e){}
}
function _nhaCtlPersona(id){ return (DATA.members||[]).find(x=>String(x.id)===String(id)); }
function nhaCtlToca(id){
  const x=_nhaCtlPersona(id); if(!x)return; const rm=DATA.reportMonth, ry=DATA.reportYear, t=totalDelMes(x,rm,ry), o=nhaCtlLeer();
  if(o[id]!=null){ delete o[id]; nhaCtlGuardar(o); NHA.ctlPreg=null; render(); return; }
  o[id]=t.pendiente; nhaCtlGuardar(o); NHA.ctlPreg=null; render(); // v45.58: casi todos ponen 50 €; si puso más, «Cambiar»
}
// Aporte sin pagar y sin aporte habitual anotado (> 50 €): el asociado elige cuánto pone (AP-2)
function nhaCtlAporteLibre(x,t){ return x.type==="asociado"&&!t.aportePagado&&t.aporteImporte>0&&aporteBaseDe(x)<=APORTE_MINIMO; }
function nhaCtlPreguntaHTML(x,t){
  const otros=_r2(t.pendiente-APORTE_MINIMO);
  return `<div class="nha-ctl-preg"><div>¿Cuánto ha puesto <b>${nhaPrimerNombre(x)}</b> de aporte este mes? <small style="display:inline">Al elegirlo, queda marcada como que te ha pagado.</small></div><div class="nha-ctl-ops">${REGLAS.APORTE_OPCIONES.map(v=>`<button onclick="nhaCtlMarca('${esc(x.id)}',${_r2(otros+v)})">${v} €</button>`).join("")}</div>
    ${otros>0?`<small>Se suma a lo demás que le toca (${fmtEur(otros)} €).</small>`:""}<button class="nha-ctl-x" onclick="NHA.ctlPreg=null;render()">Cancelar</button></div>`;
}
function nhaGFila(id){ const k="nhag-"+id; DESP[k]=!DESP[k]; NHA.ctlPreg=null; render(); }
function nhaCtlMarca(id,imp){ const o=nhaCtlLeer(); o[id]=imp; nhaCtlGuardar(o); NHA.ctlPreg=null; render(); }
function nhaCtlBorrar(){
  if(!NHA.ctlBorrarArm){ NHA.ctlBorrarArm=true; render(); setTimeout(()=>{ if(NHA.ctlBorrarArm){ NHA.ctlBorrarArm=false; render(); } },4000); return; }
  NHA.ctlBorrarArm=false; nhaCtlGuardar({}); render();
}
function nhaCtlResumenHTML(m,act,rm,ry){
  const ctl=nhaCtlLeer(); let rec=0, nRec=0, falta=0, nFalta=0;
  act.forEach(x=>{ const t=totalDelMes(x,rm,ry); if(t.alDia)return; if(ctl[x.id]!=null){ rec+=ctl[x.id]; nRec++; } else { falta+=t.pendiente; nFalta++; } });
  rec=_r2(rec); falta=_r2(falta);
  return `<div class="nha-card nha-ctl"><div class="nha-card-tit">Tu control <span style="font-weight:600;font-size:13px;color:#5E6B62">· solo en tu móvil</span></div>
    <div class="nha-ctl-2"><div><small>Has recogido</small><b>${fmtEur(rec)}&nbsp;€</b><span>${nRec} ${nRec===1?"persona":"personas"}</span></div><div class="${falta>0?"falta":""}"><small>Te falta recoger</small><b>${fmtEur(falta)}&nbsp;€</b><span>${nFalta} ${nFalta===1?"persona":"personas"}</span></div></div>
    <button class="nha-ctl-info" onclick="DESP['nha-ctl-info']=!DESP['nha-ctl-info'];render()">ℹ️ ¿Cómo funciona? <span class="nha-fl-c" style="transform:rotate(${DESP["nha-ctl-info"]?90:0}deg)">›</span></button>
    ${DESP["nha-ctl-info"]?`<div class="nha-ctl-info-t">Toca el <b>círculo</b> de cada persona cuando te pague; si ha puesto más de 50 € de aporte, toca su «▾ 50 €» y elige cuánto. Toca su <b>nombre</b> para ver todo su detalle. <b>Solo se guarda en este móvil</b> y no cambia los datos de nadie: lo que cuenta es lo que anota el coordinador. Las marcas se borran solas al empezar el mes.</div>`:""}
    <button class="nha-btn nha-wa" onclick="nhaCtlWaAdmin()">💬 Enviar al coordinador</button>
    ${nRec?`<button class="nha-ctl-borrar" onclick="nhaCtlBorrar()">${NHA.ctlBorrarArm?"Toca otra vez para borrar tus marcas":"Borrar mis marcas"}</button>`:""}</div>`;
}
function _nhaMesTxt(){ return MONTHS_FULL[MONTHS.indexOf(DATA.reportMonth)].toLowerCase()+" "+DATA.reportYear; }
function _nhaWa(txt,num){ window.open("https://wa.me/"+(num||"")+"?text="+encodeURIComponent(txt),"_blank"); } // v46.30: con num va directo a ese chat
// A una persona: SOLO lo suyo de este mes
function nhaCtlWaPersona(id){
  const x=_nhaCtlPersona(id); if(!x)return; const rm=DATA.reportMonth, ry=DATA.reportYear, t=totalDelMes(x,rm,ry);
  const nom=String(x.name||"").trim().split(/\s+/)[0], L=[`Hola ${nom} 👋`,`Esto es lo que te toca pagar en ${_nhaMesTxt()}:`,""];
  if(x.type!=="tercero"&&!t.aportePagado&&t.aporteImporte>0){ const lib=nhaCtlAporteLibre(x,t); L.push(`• Tu aporte: ${fmtEur(t.aporteImporte)} €${lib?" (si quieres, puedes poner más: 100, 150 o 200 €)":""}`); }
  t.cuotas.filter(c=>!c.paid).forEach(c=>{ const tot=(c.loan.pays||[]).length, num=c.idx+1, mesAy=MONTHS_FULL[MONTHS.indexOf(c.loan.gMonth)]||"";
    L.push(`• Cuota ${num} de ${tot} de tu ayuda${mesAy?" de "+mesAy.toLowerCase():""}: ${fmtEur(c.inst)} €${num===tot?". ¡Es la última!":""}`); });
  L.push("",`Total: ${fmtEur(t.pendiente)} €`,"","Gracias 🙏");
  _nhaWa(L.join("\n"));
}
// Al administrador: quién ha pagado y quién falta (según las marcas de este móvil)
function nhaCtlWaAdmin(){
  const m=NHA.m, g=nhaGrupo(m); if(!g)return; const rm=DATA.reportMonth, ry=DATA.reportYear, ctl=nhaCtlLeer();
  const ms=[g.principalId,...(g.miembros||[])].map(id=>DATA.members.find(x=>x.id===id)).filter(Boolean).filter(activoEnReporte).filter(x=>enGrupoMes(x,rm,ry)); // v46.88 · GE-10
  const pag=[], fal=[]; let tot=0;
  ms.forEach(x=>{ const t=totalDelMes(x,rm,ry); if(t.alDia)return; if(ctl[x.id]!=null){ pag.push(`• ${nombreCorto(x)}: ${fmtEur(ctl[x.id])} €`); tot+=ctl[x.id]; } else fal.push(`• ${nombreCorto(x)}: ${fmtEur(t.pendiente)} €`); });
  const L=[`Grupo de ${String(m.name||"").trim().split(/\s+/)[0]} · ${_nhaMesTxt()}`];
  if(pag.length)L.push("","Me han pagado:",...pag,`Total recogido: ${fmtEur(_r2(tot))} €`); else L.push("","Todavía no me ha pagado nadie.");
  if(fal.length)L.push("","Faltan:",...fal);
  _nhaWa(L.join("\n"),NHA_COORD_WA); // v46.30: directo al WhatsApp del coordinador
}
// ── Más ──
function nhaMasHTML(m){
  const esTerc=m.type==="tercero", aval=esTerc?"":avalFichaHTML(m);
  let h=nhaTitulo(m,"Más",esTerc?"Tu aval, preguntas frecuentes y cómo instalarla.":"Tu persona autorizada, tu aval y preguntas frecuentes.","settings");
  h+=nhaConfianzaHTML(m); // v46.45 · SA-11
  if(nhaMpPuede(m))h+=`<button class="nha-invitar" onclick="nhaMpAbrir()"><span class="nha-acc-ic">${_icSVG("sprout")}</span><span><b>Mi permanencia</b><small>Ampliar, pausar o terminar</small></span><span class="nha-fl-c">›</span></button>`; // v46.83 · GE-9
  if(aval)h+=`<div class="ft-card"><div class="ft-card-title">🤝 Aval</div>${aval}</div>`;
  if(!esTerc&&m.joinMonth&&NHA_PRUEBA_INV)h+=`<button class="nha-invitar" onclick="nhaIr('invitar')"><span class="nha-acc-ic">${_icSVG("share")}</span><span><b>Invitar a alguien</b><small>Mándale la información por WhatsApp</small></span><span class="nha-fl-c">›</span></button>`; // v46.18
  h+=`<div class="nha-card"><div class="nha-card-tit" style="margin-bottom:4px">Tamaño de letra</div><div class="nha-txt" style="margin:0 0 10px">Agranda toda la app en este teléfono.</div>${tamanoLetraHTML()}</div>`; // v47.11 · NH 48b bloque 3
  h+=`<div class="nha-sec">Preguntas frecuentes</div>`+nhaFaqHTML();
  h+=`<div class="nha-sec">Tu enlace es privado</div><div class="nha-card nha-txt">Con tu enlace se ve tu cuenta: <b>no lo compartas</b>. Si crees que alguien más lo tiene, pídele al coordinador uno nuevo y el antiguo dejará de funcionar.</div>`;
  h+=`<div class="nha-sec">Tus datos</div><div class="nha-card nha-txt">La app guarda la fecha en que la instalas, el tipo de móvil y el último día que la abres, para ayudarte si no te funciona. Si quieres ver, corregir o borrar tus datos, habla con el coordinador o escribe a <a href="mailto:coordinacion.nuevoshorizontes@gmail.com" style="overflow-wrap:anywhere;word-break:break-word">coordinacion.nuevoshorizontes@gmail.com</a>.</div>`; // v47.28 · GE-11 (Maestro v19.38)
  return h;
}
// v47.28 · SA-11 y GE-11: el asociado avisa a su persona autorizada desde su propio WhatsApp (la app no guarda su teléfono)
function nhaAutAvisar(){
  _nhaWa("Hola. Te he elegido como mi persona autorizada en Nuevos Horizontes: si un día salgo y no puedo ir, podrás recoger mi dinero. Nuevos Horizontes guarda solo tu nombre para eso. Si quieres verlo, corregirlo o que lo borren, habla con el coordinador o escribe a coordinacion.nuevoshorizontes@gmail.com.");
}
// ── v46.45 · Tu persona de confianza (Maestro v18.69 · SA-11) ──
// La ficha trae m.autorizado {nombre, desde} y m.autorizadoUlt {nombre, estado, ts} (última decisión del coordinador).
// Pedir elegirla o cambiarla deja una petición (tipo «autorizado») que el coordinador aprueba en su app; mientras tanto
// se recuerda en este móvil (nha-aut-<código>) y sigue valiendo la persona anterior.
function nhaAutLocal(m){
  try{ const p=JSON.parse(localStorage.getItem("nha-aut-"+NHA.codigo)||"null"); if(!p||!p.ts)return null;
    const u=m&&m.autorizadoUlt; if(u&&u.ts&&u.ts>=p.ts){ localStorage.removeItem("nha-aut-"+NHA.codigo); return null; } // ya lo resolvió el coordinador
    if(Date.now()-p.ts>90*864e5)return null; return p; }catch(e){ return null; }
}
function nhaConfianzaHTML(m){
  if(!m||m.type==="tercero"||m.baja||!m.joinMonth)return "";
  const a=m.autorizado, pend=nhaAutLocal(m), ab=!!NHA.confVer, abC=!!(NHA.confAb||NHA.confForm); // v46.46: la tarjeta entera se pliega (cerrada por defecto)
  const chip=pend?`<span class="nha-conf-chip pend">Cambio pedido</span>`:a?`<span class="nha-conf-chip si">Elegida</span>`:`<span class="nha-conf-chip no">Sin elegir</span>`;
  let h=`<div class="nha-card nha-conf"><button class="nha-conf-head" aria-expanded="${abC}" onclick="NHA.confAb=!(NHA.confAb||NHA.confForm);NHA.confForm=false;NHA.confArm=false;render()"><span class="nha-card-tit" style="margin:0">Tu persona autorizada</span><span class="nha-conf-head-d">${chip}<span class="nha-conf-fl${abC?" ab":""}" aria-hidden="true"></span></span></button>`;
  if(!abC)return h+`</div>`;
  h+=`<div class="nha-conf-cuerpo">`;
  if(a)h+=`<button class="nha-ver nha-conf-ver" style="margin-top:0;border-top:none;padding-top:0" aria-expanded="${ab}" onclick="NHA.confVer=!NHA.confVer;render()">${ab?"Ocultar el nombre ▴":"Ver ▾"}</button>`+
    (ab?`<div class="nha-conf-nom"><b>${escH(a.nombre)}</b>${a.desde&&/^\d{4}-\d{2}-\d{2}$/.test(a.desde)?`<small>desde el ${a.desde.slice(8,10)}/${a.desde.slice(5,7)}/${a.desde.slice(0,4)}</small>`:""}</div>`:"");
  else h+=`<div class="nha-txt">Aún no has elegido a tu persona autorizada. Si un día sales y no puedes venir, nadie podrá recoger tu dinero por ti.</div>`;
  if(pend)h+=`<div class="nha-conf-pend">${a?`Has pedido cambiarla por <b>${escH(pend.nombre)}</b>. Hasta que el coordinador apruebe el cambio, sigue valiendo la persona que ya tenías.`:`Has pedido elegir a <b>${escH(pend.nombre)}</b>. Valdrá cuando el coordinador lo apruebe.`}</div>`;
  if((a||pend)&&!NHA.confForm)h+=`<button class="nha-btn-wa" onclick="nhaAutAvisar()">💬 Avisarle por WhatsApp</button><div class="nha-txt" style="font-size:14px;color:#555;margin-top:6px">Dile que es tu persona autorizada y que Nuevos Horizontes guarda solo su nombre.</div>`; // v47.28 · SA-11 y GE-11 (Maestro v19.38)
  h+=`<div class="nha-txt" style="margin-top:10px">Si un día sales de la asociación y no puedes venir, tu persona autorizada puede recoger tu dinero por ti. Solo ella. Nadie más.</div>
    <div class="nha-conf-pasos-t">Para recogerlo:</div>
    <ol class="nha-conf-pasos">
      <li>Ponte en contacto con el coordinador.</li>
      <li>El coordinador le dirá cuánto dinero tiene que recoger. Es lo mismo que tú ves en tu app.<button class="nha-conf-link" onclick="NHA.salHoy=true;nhaIr('aportes');setTimeout(()=>{const b=[...document.querySelectorAll('.nha-ver')].find(x=>x.textContent.indexOf('salgo hoy')>=0);if(b)b.scrollIntoView({behavior:'smooth',block:'start'});},80)">Ver cuánto recibiría ›</button></li>
      <li>Tu persona autorizada viene con su documento de identidad (DNI, permiso de residencia o pasaporte).</li>
      <li>Firma el recibo que se le entrega.</li>
    </ol>`;
  if(NHA.confForm)h+=`<div class="nha-conf-form"><label for="nha-aut-in" class="nha-txt" style="display:block;font-weight:700;margin-bottom:6px">Nombre y apellidos de tu persona autorizada</label>
    <input id="nha-aut-in" class="nha-input" type="text" maxlength="80" autocomplete="off" value="${escH(NHA.confTxt||"")}" oninput="NHA.confTxt=this.value;if(NHA.confArm){NHA.confArm=false;render();const i=document.getElementById('nha-aut-in');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}}">
    <div class="nha-txt" style="font-size:14px;color:#555;margin-top:6px">Le llegará al coordinador. ${a?"Hasta que lo apruebe, sigue valiendo la persona que ya tenías.":"Valdrá cuando lo apruebe."}</div>
    <div class="nha-txt" style="font-size:14px;margin-top:6px"><b>Díselo a esa persona:</b> Nuevos Horizontes guardará solo su nombre para poder entregarle tu dinero si tú no puedes venir.</div>
    <button class="nha-btn${NHA.confArm?" arm":""}" ${NHA.enviando?"disabled":""} onclick="nhaAutPedir()">${NHA.enviando?"Enviando…":NHA.confArm?"Toca otra vez para enviarlo":"Enviar al coordinador"}</button>
    <button class="nha-ver" onclick="NHA.confForm=false;NHA.confArm=false;NHA.confAb=true;render()">Cancelar</button></div>`;
  else h+=`<button class="nha-btn" onclick="NHA.confForm=true;NHA.confTxt='';NHA.confArm=false;render();setTimeout(()=>{const i=document.getElementById('nha-aut-in');if(i)i.focus();},60)">${a||pend?"Cambiar mi persona autorizada":"Elegir mi persona autorizada"}</button>`;
  return h+`</div></div>`;
}
let _nhaAutT=null;
async function nhaAutPedir(){
  const m=NHA.m; if(!m||NHA.enviando)return;
  const n=String(NHA.confTxt||"").replace(/\s+/g," ").trim().slice(0,80);
  if(n.length<5||n.split(" ").length<2){ toast("Escribe su nombre y al menos un apellido",4000); return; }
  if(typeof _normNombre==="function"&&_normNombre(n)===_normNombre(m.name)){ toast("Tiene que ser otra persona, no tú",4000); return; }
  if(!NHA.confArm){ NHA.confArm=true; render(); clearTimeout(_nhaAutT); _nhaAutT=setTimeout(()=>{ if(NHA.confArm){ NHA.confArm=false; render(); } },5000); return; }
  clearTimeout(_nhaAutT); NHA.confArm=false;
  const obj={c:NHA.codigo,tipo:"autorizado",nombre:n};
  NHA.enviando=true; render();
  try{
    await nhaEnviar(obj,ts=>{ try{ localStorage.setItem("nha-aut-"+NHA.codigo,JSON.stringify({nombre:n,ts})); }catch(e){} });
    NHA.enviando=false; NHA.confForm=false; NHA.confAb=true; NHA.confTxt=""; render();
    toast("✓ Enviado. El coordinador lo revisará.",5000);
  }catch(e){ console.error("[NH app] persona autorizada:",e); NHA.enviando=false; render(); toast(_nhaErrEnvio(e),5000); }
}
// ── Simular (pantalla propia) ──
function nhaSimularHTML(m){
  if(!SIM||SIM.mid!==m.id){ const t=SIM&&SIM.tab; SIM={mid:m.id,tab:t||"ayuda",ciclo:(m.ciclo!=null?m.ciclo:12),cap:500,n:1,ap:50}; nhaSimSinCifras(); }
  const prev=MODAL; MODAL={type:"sim",mid:m.id}; let s=""; try{ s=simuladorHTML(); } finally { MODAL=prev; }
  const t=document.createElement("template"); t.innerHTML=s; const tit=t.content.querySelector(".modal-title"); if(tit){ const bar=tit.nextElementSibling; tit.remove(); if(bar)bar.remove(); } // título y pestañas propios
  const seg=(id,ic,txt)=>`<button class="${SIM.tab===id?"on":""}" onclick="SIM.tab='${id}';render()">${_icSVG(ic)}<span>${txt}</span></button>`;
  // v47.10 (NH 48b bloque 2): un solo «‹ Volver», el de arriba; ya no se repite «‹ Volver a …» ni el «← Volver» del simulador
  t.content.querySelectorAll(".sim-volver").forEach(x=>x.remove());
  return nhaTitulo(m,"Haz tus cuentas","Con tus datos. Es solo una simulación: no cambia nada.","sim")
    +(m.type==="tercero"?"":`<div class="nha-seg">${seg("ayuda","bulb","¿Cuánto puedo pedir?")}${seg("ben","sprout","¿Cuánto puedo ganar?")}</div>`)
    +(NHA.simGuia&&SIM.tab==="ayuda"?`<div class="nha-card nha-guia"><div class="nha-card-tit" style="font-size:16px">Cómo pedir una ayuda</div><ol><li>Elige cuánto quieres y en cuántos meses.</li><li>Si te encaja, toca <b>«Pedir esta ayuda»</b> (abajo).</li><li>El coordinador la revisa y te avisa. Si se aprueba, la verás en «Ayudas».</li></ol></div>`:"") // v47.22
    +`<div class="nha-card nha-sim">${t.innerHTML}${nhaPedirHTML(m)}</div>`;
}
// v45.55: el simulador de ayuda empieza sin cifras; las cuentas salen cuando la persona mueve las dos barras
// v46.56: el simulador guiado sí empieza con cifras (lo que puede pedir hoy); «Pídelo» sale al elegir una cantidad (3.)
function nhaSimSinCifras(){ if(!SIM)return; delete SIM.p; SIM.tocCap=false; SIM.tocN=false; }
function nhaSimListo(){ return !!SIM&&SIM.tocCap!==false; }
function nhaSimBotonesHTML(m,solo){
  if(m.type==="tercero"||!m.joinMonth)return "";
  return `<div class="ficha-section nha-sims"><div class="ficha-sec-title">🧮 Simuladores</div>
    <div class="nha-txt" style="margin:-2px 0 10px">Haz cuentas con tus datos. Es solo una simulación: no cambia nada.</div>
    <div style="display:flex;gap:8px">${solo!=="ben"?`<button class="nha-sim-b" onclick="abrirSimulador('${esc(m.id)}','ayuda')">💡 ¿Cuánto<br>puedo pedir?</button>`:""}
    <button class="nha-sim-b nha-sim-b2" onclick="abrirSimulador('${esc(m.id)}','ben')">🌱 ¿Cuánto<br>puedo ganar?</button></div></div>`;
}

// ── Pedir una ayuda (desde el simulador) ──
function nhaPeticionLocal(){ try{ const p=JSON.parse(localStorage.getItem("nha-pet-"+NHA.codigo)||"null"); if(p&&Date.now()-p.ts<45*864e5)return p; }catch(e){} return null; }
function nhaPedirInfo(m){
  { const pz=pausaBloqueaAyuda(m); if(pz){ const t=pausaAyudaTexto(pz); return {ok:false,html:t.charAt(0).toUpperCase()+t.slice(1)+"."}; } } // v47.24 · PE-8
  const need=_simPermNecesaria(m,SIM.cap,SIM.n), cur=(m.ciclo!=null?m.ciclo:12);
  if(need===null){
    { const pd=ayPendienteAplica(_idxMes(DATA.reportMonth,DATA.reportYear))?capitalPendienteDe(m):0, L=limiteAyudaNuevaDe(m); // v46.65 (Maestro v18.87)
      if(pd>0&&SIM.cap>L&&SIM.cap<=limiteAyudaDe(m))return {ok:false,html:`Te quedan <b>${fmtEur(pd)}&nbsp;€</b> por devolver de tus ayudas: ahora puedes pedir hasta <b>${fmtEur(L)}&nbsp;€</b>.`}; }
    const alto=aporteQueCuenta(m)<REGLAS.APORTE_ALTO&&[cur,24,36].some(c=>(cur===0?c===0:c>=cur)&&SIM.cap<=limiteAyudaCon(c,REGLAS.APORTE_ALTO)&&SIM.n<=cuotasMaxCon(c,REGLAS.APORTE_ALTO));
    return {ok:false,html:alto?(aporteAltoPendiente(m)?`Para pedirla, tu aporte de ${aporteHabitualDe(m)} € cuenta desde que pagues tu primer mes a ${REGLAS.APORTE_ALTO} €.`:`Con tu aporte de hoy no llega: primero pide aportar ${REGLAS.APORTE_ALTO} € al mes (arriba, «Para conseguirlo»).`)
      :`Con estos datos no se puede pedir. Prueba con menos cantidad o menos cuotas.`}; }
  return {ok:true,html:`Le llegará al coordinador: <b>${fmtEur(SIM.cap)}&nbsp;€</b> en <b>${SIM.n} ${SIM.n===1?"cuota":"cuotas"}</b>${need!==cur?`, ampliando tu permanencia a <b>${need===0?"indefinida":need+" meses"}</b>`:""}. Él lo revisa y te avisa.`};
}
function nhaPedirActualizar(){
  const m=NHA.m, el=document.getElementById("nha-pedir-info"); if(!m||!SIM||!el)return;
  const caja=document.querySelector(".nha-pedir-caja"); if(caja)caja.style.display=nhaSimListo()?"":"none";
  const i=nhaPedirInfo(m); el.innerHTML=i.html; const c=document.getElementById("nha-pedir-ctl"); if(c)c.style.display=i.ok?"":"none";
  if(NHA.pedirArm){ NHA.pedirArm=false; const b=document.querySelector(".nha-pedir-caja .nha-btn"); if(b){ b.classList.remove("arm"); b.textContent="Pedir esta ayuda"; } }
}
function nhaPedirHTML(m){
  if(!SIM||SIM.tab!=="ayuda"||m.type==="tercero"||!m.joinMonth)return "";
  const i=nhaPedirInfo(m);
  return `<div class="nha-pedir-caja"${nhaSimListo()?"":` style="display:none"`}><div class="nha-card-tit" style="font-size:16px">¿Te encaja? Pídelo</div>
    <div class="nha-txt" id="nha-pedir-info">${i.html}</div><div id="nha-pedir-ctl"${i.ok?"":` style="display:none"`}>
    <textarea id="nha-nota" class="m-input" rows="2" maxlength="300" placeholder="Si quieres, añade un comentario (opcional)"></textarea>
    <button class="nha-btn${NHA.pedirArm?" arm":""}" ${NHA.enviando?"disabled":""} onclick="nhaPedir()">${NHA.enviando?"Enviando…":NHA.pedirArm?"Toca otra vez para enviarla":"📝 Pedir esta ayuda"}</button></div></div>`;
}
let _nhaArmT=null;
async function nhaPedir(){
  const m=NHA.m; if(!m||!SIM||NHA.enviando)return;
  const nota=((document.getElementById("nha-nota")||{}).value||"").trim().slice(0,300);
  if(!NHA.pedirArm){ NHA.pedirArm=true; NHA._nota=nota; render(); const t=document.getElementById("nha-nota"); if(t)t.value=nota; clearTimeout(_nhaArmT); _nhaArmT=setTimeout(()=>{ NHA.pedirArm=false; if(MODAL){ const v=(document.getElementById("nha-nota")||{}).value; render(); const t2=document.getElementById("nha-nota"); if(t2&&v)t2.value=v; } },5000); return; }
  clearTimeout(_nhaArmT); NHA.pedirArm=false;
  const need=_simPermNecesaria(m,SIM.cap,SIM.n), cur=(m.ciclo!=null?m.ciclo:12); if(need===null)return;
  const obj={c:NHA.codigo,tipo:"ayuda",capital:SIM.cap,cuotas:SIM.n,mes:getMesKey(DATA.reportMonth,DATA.reportYear),nota:nota||NHA._nota||""};
  if(need!==cur)obj.perm=String(need);
  NHA.enviando=true; render();
  try{
    await nhaEnviar(obj,ts=>{ try{ localStorage.setItem("nha-pet-"+NHA.codigo,JSON.stringify({capital:obj.capital,cuotas:obj.cuotas,ts})); }catch(e){} });
    NHA.enviando=false; MODAL=null; SIM=null; NHA.pant="inicio"; NHA.pila=[]; render(); window.scrollTo(0,0);
    toast("✓ Enviada. El coordinador la revisará y te avisará.",5000);
  }catch(e){ console.error("[NH app] petición:",e); NHA.enviando=false; render(); toast(_nhaErrEnvio(e),5000); }
}

// ── Preguntas frecuentes (borrador para revisar con el administrador) ──
function nhaFaq(){
  const R=REGLAS, B=[R.BENEFICIO_ANIO1,R.BENEFICIO_ANIO2,R.BENEFICIO_ANIO3];
  const tabla=(cab,filas)=>`<table class="nha-tabla"><tr>${cab.map(c=>`<th>${c}</th>`).join("")}</tr>${filas.map(f=>`<tr>${f.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
  // v45.55 (revisión de Ángel 30/10/2026): mismas tablas y ejemplos que la Guía para asociados (puntos 4 y 9)
  const mh=NHA.m, hoy=(mh&&mh.type!=="tercero"&&!mh.baja&&mh.joinMonth&&typeof siSalesHoyHTML==="function")?siSalesHoyHTML(mh):""; // v46.39: el ejemplo, con sus datos de hoy
  const lucia={ap:29*R.BLOQUE_APORTE, b1:12*B[0], b2:12*B[1], b3:5*B[2]};
  return [
    ["¿Qué es el aporte del mes?",`Es lo que pones cada mes en el fondo. Lo mínimo son <b>${R.APORTE_MINIMO} €</b>, y cada mes puedes elegir:`+tabla(["Puedes aportar"],[[R.APORTE_OPCIONES.map(v=>v+" €").join(" · ")]])+`Todo lo que aportas es tuyo: se te devuelve cuando termina tu permanencia.`],
    ["¿Cómo gano beneficios?",`Por cada <b>${R.BLOQUE_APORTE} €</b> que pones en un mes, ganas <b>${B[0]} €</b>. Si te quedas más tiempo, ganas más:`
      +tabla(["Si pones al mes…","Meses 1 a 12","Meses 13 a 24","Desde el mes 25"],R.APORTE_OPCIONES.map(v=>[v+" €",...B.map(b=>(v/R.BLOQUE_APORTE)*b+" €")]))
      +`Los meses 13 a 24 se ganan si tu permanencia es de 24 meses o más; desde el mes 25, si es de 36 meses.<br><br>`
      +`<b>Ejemplo:</b> Pedro pone ${R.BLOQUE_APORTE} € cada mes. En febrero gana ${B[0]} € por lo que puso en enero, en marzo otros ${B[0]} € por febrero, y así cada mes. Cuando lleva 12 meses pagados tiene <b>${12*B[0]} € de beneficio acumulado</b>.<br><br>`
      +`Lo que pones un mes empieza a ganar al mes siguiente. El beneficio se guarda y lo recibes al terminar tu permanencia. Haz tus cuentas en «¿Cuánto puedo ganar?».`],
    ["¿Cuánta ayuda puedo pedir?",`Depende de tu permanencia y de tu aporte:`+tabla(["Permanencia","Con "+R.APORTE_MINIMO+" € al mes","Con "+R.APORTE_ALTO+" € o más"],[[12,"12 meses"],[24,"24 meses"],[36,"36 meses o indefinida"]].map(([c,t])=>[t,...[R.APORTE_MINIMO,R.APORTE_ALTO].map(a=>"hasta "+_miles(limiteAyudaCon(c,a))+" €<br>"+cuotasMaxCon(c,a)+" cuotas")]))
      +`El aporte de ${R.APORTE_ALTO} € cuenta desde que pagas tu primer mes a ${R.APORTE_ALTO} €. Si pides más de lo que podrías con ${R.APORTE_MINIMO} €, mantienes ese aporte hasta pagar tu última cuota. Por encima de ${_miles(R.AYUDA_MAX_SIN_APROBACION)} € o de ${R.CUOTAS_SIN_APROBACION} cuotas, la aprueba antes el coordinador. La última cuota cae, como mucho, en el último mes de tu permanencia. Si ya tienes una ayuda o una solicitud, lo que te queda por devolver se resta: con un máximo de 1.000 € y 250 € por devolver, puedes pedir hasta 750 €.<br><br>Si necesitas más, puedes ampliar tu permanencia o aumentar tus aportes, y con ello también tus beneficios. Pruébalo en «¿Cuánto puedo pedir?».`], // v46.56: AY-10 (Maestro v18.82)
    ["¿Cómo pido una ayuda?",`En <b>Ayudas → ¿Cuánto puedo pedir?</b> elige la cantidad y los meses. Si te encaja, toca <b>«Pedir esta ayuda»</b>. Al coordinador le llega tu petición, la revisa y te avisa. Si se aprueba, la verás en «Ayudas».`],
    ["¿Qué es la permanencia?",`Es el tiempo que te comprometes a estar en el fondo: <b>12, 24 o 36 meses</b>. Cuanto más larga, más beneficio ganas y más grandes son las ayudas que puedes pedir. Puedes ampliarla cuando quieras.`],
    ["¿Puedo descansar unos meses?",`Sí. Puedes pedir una <b>pausa de 1 a 3 meses</b> sin aportar, en <b>Más → Mi permanencia → Pausar mis aportes</b>. La aprueba el coordinador.<br><br>Para pedirla tienes que estar al día con tus aportes y haber pagado tus ayudas (la última cuota la puedes pagar en el primer mes de pausa).`], // v47.21: como la Guía (punto 8) y GE-9; antes «Habla con el coordinador»
    ["Si salgo hoy, ¿cuánto recibo?",`<b>Siempre recuperas todo lo que aportaste.</b> Del beneficio, te llevas el de los bloques de 12 meses que completaste; el del bloque que dejas a medias se queda en el fondo.`
      +tabla(["Si te vas…","Recibes"],[["Antes de pagar 12 meses","Todo lo que aportaste"],["Con 12 a 23 meses pagados","Lo aportado + el beneficio de los meses 1 a 12"],["Con 24 a 35 meses pagados","Lo aportado + el beneficio de los meses 1 a 24"]])
      +(hoy?`<b>Con tus datos de hoy:</b><div style="margin-top:8px">${hoy}</div>`:`<b>Ejemplo:</b> Lucía eligió 36 meses, pone ${R.BLOQUE_APORTE} € al mes y se va en el mes 29:`
      +tabla(["Concepto","Importe","¿Se lo lleva?"],[["Sus aportes (29 × "+R.BLOQUE_APORTE+" €)",fmtEur(lucia.ap)+" €","Sí"],["Beneficio meses 1 a 12",lucia.b1+" €","Sí"],["Beneficio meses 13 a 24",lucia.b2+" €","Sí"],["Beneficio meses 25 a 29",lucia.b3+" €","No, quedó a medias"],["<b>Recibe</b>","<b>"+fmtEur(lucia.ap+lucia.b1+lucia.b2)+" €</b>",""]]))],
    ["¿Qué gano si traigo a alguien?",`Si eres asociado y traes a una persona nueva al fondo, te descontamos <b>${R.BONO_REFERIDO} €</b> de tu aporte de ese mes por cada una (como mucho ${R.REFERIDOS_MAX_MES} al mes).<br><br>Además, quien recomienda a alguien es <b>su aval</b>: si esa persona no paga, respondes por ella, y no puedes irte mientras tenga una ayuda activa.`], // v46.82: GE-1, SA-6, SA-10
    ["¿Quién ve mis datos?",`Solo tú, con tu enlace, y el coordinador. Si eres responsable de un grupo, ves también lo del mes de las personas de tu grupo. Para guardarlos y ayudarse en su trabajo, el coordinador usa servicios de Google y herramientas de inteligencia artificial.`], // v47.28 · GE-11
  ];
}
// v45.64: a un tercero solo le salen las preguntas que le afectan (no aporta, no tiene permanencia ni beneficio)
function nhaFaqTercero(){
  const R=REGLAS;
  return [
    ["¿Puedo pedir otra ayuda?",`Con el aval de un asociado se puede recibir <b>una sola ayuda</b> como tercero, de 100 a ${R.AYUDA_MAX_CORTA} € y en 1 a ${R.CUOTAS_MAX_CORTA} cuotas (para las que se piden desde el 1 de diciembre de 2026). Para otra ayuda, puedes asociarte: con tu permanencia y tu aporte podrás pedir más. Míralo en «¿Cuánto puedo pedir?».`], // v46.56: AY-8
    ["¿Y si un mes no puedo pagar la cuota?",`Avisa cuanto antes al coordinador o a tu aval. Si no pagas, responde tu aval por ti.`],
    ["¿Quién ve mis datos?",`Solo tú, con tu enlace, y el coordinador. Para guardarlos y ayudarse en su trabajo, el coordinador usa servicios de Google y herramientas de inteligencia artificial.`], // v47.28 · GE-11
  ];
}
// v47.21 · NH 49 bloque 4: cada pregunta lleva a donde se hace (solo si esa persona puede usarlo)
function _nhaFaqIr(q){
  const m=NHA.m; if(!m)return null; const id=esc(m.id), esTerc=m.type==="tercero", aso=!esTerc&&!!m.joinMonth;
  const sim=t=>`abrirSimulador('${id}','${t}')`, mp=nhaMpPuede(m)?["Mi permanencia","nhaMpAbrir()"]:null;
  const ir={
    "¿Qué es el aporte del mes?":aso?["Ver mis aportes","nhaIr('aportes')"]:null,
    "¿Cómo gano beneficios?":aso?["¿Cuánto puedo ganar?",sim("ben")]:null,
    "¿Cuánta ayuda puedo pedir?":aso?["¿Cuánto puedo pedir?",sim("ayuda")]:null,
    "¿Cómo pido una ayuda?":aso?["Pedir una ayuda",`abrirSimulador('${id}','ayuda');NHA.simGuia=true;render()`]:null, // v47.22: con los pasos arriba
    "¿Qué es la permanencia?":mp,
    "¿Puedo descansar unos meses?":mp?["Pausar mis aportes","nhaMpAbrir();nhaMpVer('pausa')"]:null, // v47.22: el apartado exacto
    "Si salgo hoy, ¿cuánto recibo?":mp?["Ver qué cobraría","nhaMpAbrir();nhaMpVer('salida')"]:null,
    "¿Qué gano si traigo a alguien?":aso&&NHA_PRUEBA_INV?["Invitar a alguien","nhaIr('invitar')"]:null,
    "¿Puedo pedir otra ayuda?":esTerc?["¿Cuánto puedo pedir?",sim("ayuda")]:null,
  };
  return ir[q]||null;
}
function nhaFaqHTML(){
  const esTerc=NHA.m&&NHA.m.type==="tercero";
  return `<div class="nha-card nha-faq">`+(esTerc?nhaFaqTercero():nhaFaq()).map(([q,a],i)=>{ const ab=!!NHA.faq[i], ir=ab?_nhaFaqIr(q):null;
    return `<button class="nha-faq-q${ab?" ab":""}" onclick="NHA.faq[${i}]=!NHA.faq[${i}];render()"><span>${q}</span><span class="nha-faq-fl">›</span></button>${ab?`<div class="nha-faq-a">${a}${ir?`<button class="nha-ver nha-faq-ir" onclick="${ir[1]}">${ir[0]} ›</button>`:""}</div>`:""}`; }).join("")+`</div>`;
}

// ── Bienvenida e instalación (la primera vez que se abre el enlace, si aún no está instalada) ──
function nhaInstalada(){ try{ return NHA_ICONO_AND||window.navigator.standalone===true||matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: fullscreen)").matches; }catch(e){ return false; } }
function nhaBienvenidaVista(){ try{ return localStorage.getItem("nha-bv-"+NHA.codigo)==="1"; }catch(e){ return false; } }
function nhaEntrar(){ nhgCallar(); try{ localStorage.setItem("nha-bv-"+NHA.codigo,"1"); }catch(e){} nhgMarcaIcono(false); NHA.guia=null; NHA.bienvenida=false; NHA.pant="inicio"; NHA.pila=[]; render(); window.scrollTo(0,0); }
function nhaVerBienvenida(){ NHA.bienvenida=true; MODAL=null; render(); window.scrollTo(0,0); }
function nhaSistema(){
  const ua=navigator.userAgent||"", ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  // v46.61: sin CriOS (retoque 3). «dentro»: el userAgent no dice «Safari» = navegador dentro de otra app (regla inspirada en
  // inapp-spy, MIT). Solo decide el texto del aviso: los pasos se enseñan siempre. Prueba real del 19/11 (iPhone, iOS 27.2.1):
  // WhatsApp abre los enlaces directamente en Safari, así que no se añade nada propio de WhatsApp.
  if(ios)return {so:"ios",chrome:/CriOS/.test(ua),dentro:!/Safari/.test(ua),otra:/FxiOS|EdgiOS|FBAN|FBAV|Instagram|Line\//.test(ua)};
  if(/Android/.test(ua))return {so:"android",samsung:/SamsungBrowser/.test(ua),otra:/FBAN|FBAV|Instagram|; wv\)/.test(ua)};
  return {so:"otro"};
}
const NHA_SVG={
  share:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M8 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-2"/></svg>`,
  mas:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>`,
  puntos:`<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`,
  menu:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></svg>`
};
// v46.60 (encargo «instalación», 19/11/2026): los pasos se enseñan SIEMPRE en esta misma pantalla. Antes «Ver cómo
// instalarla» llevaba a instalar/, una dirección sin el código: el icono creado desde allí no abría la cuenta (iPhone y
// Android). En Android el camino principal es el menú ⋮ (el aviso automático de Chrome necesita un service worker, que la
// app no tiene por la regla crítica 4); el botón verde sale solo si Chrome lo ofrece.
// v46.61 (retoques de instalar, 19/11/2026): pasos cortos, como mucho 2 frases; lo excepcional va a «¿Te atascas?»
// (nhaAtascoHTML). Los textos coinciden con las tarjetas de nh_pruebas\2026-11-19_instalacion (generar_html.py).
// «⌄» dibujado: con la letra de la app el carácter sale como una «v» pequeña (igual que en las tarjetas)
const NHA_CHEV='(<svg role="img" aria-label="flecha hacia abajo" style="width:1.1em;height:1.1em;vertical-align:-.2em" viewBox="4 4 16 16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>)';
function nhaAvisoAbrirFuera(so){
  const s=nhaSistema();
  return `<div class="nha-aviso nha-aviso-fuera">${so==="ios"&&s.chrome?`¿No ves cómo instalarla? En Chrome, <b>Compartir</b> está arriba a la derecha.`
    :so==="ios"&&s.dentro&&!nhaInstalada()?`¿No ves cómo instalarla? Toca <b>···</b> y elige <b>Abrir en Safari</b>.`
    :so==="ios"?`¿No ves los botones? Están en la barra de abajo: toca <b>≡</b> o <b>···</b>.`
    :so==="android"?`¿No ves cómo instalarla? Toca <b>⋮</b> y elige <b>Abrir en Chrome</b>.`
    :`¿No ves cómo instalarla? Toca <b>···</b> (o <b>⋮</b>) y elige <b>Abrir en Safari</b> o <b>Abrir en Chrome</b>.`}</div>`;
}
function nhaPasosHTML(so){
  const s=nhaSistema(), paso=(n,ic,t,cls)=>`<div class="nha-paso"><div class="nha-paso-n">${n}</div><div class="nha-paso-t">${t}</div>${ic?`<div class="nha-paso-ic${cls?" "+cls:""}">${ic}</div>`:""}</div>`;
  const icono=`<span class="nha-mini-logo">NH</span>`;
  if(so==="ios")return `<div class="nha-so">📱 iPhone</div>`
    +paso(1,NHA_SVG.menu,`Toca <b>≡</b> (abajo, a la izquierda de la dirección; en otros iPhone es <b>···</b>) y luego <b>Compartir</b>. Si ya ves <b>Compartir</b>, tócalo directamente.`,"nha-paso-ic-late")
    +paso(2,NHA_SVG.mas,`Toca <b>«Ver más»</b> ${NHA_CHEV}, desliza un poco hacia arriba y toca <b>«Añadir a pantalla de inicio»</b>. Si no aparece, al final de la lista toca <b>«Editar acciones»</b>.`)
    +paso(3,icono,`Si ves <b>«Abrir como app web»</b>, déjalo encendido y toca <b>«Añadir»</b> arriba a la derecha (no hace falta escribir nada). Luego busca el icono <b>NH Asociados</b> en tu pantalla y ábrela siempre desde ahí.`);
  // Android: el menú ⋮ es el camino principal; el botón verde (si Chrome lo ofrece) va debajo, como atajo (retoque 5 adaptado)
  return `<div class="nha-so">📱 Android</div>`
    +(so==="android"&&s.samsung?paso(1,NHA_SVG.menu,`Toca el <b>menú ☰</b> (las tres rayas, abajo).`,"nha-paso-ic-late")+paso(2,NHA_SVG.mas,`Toca <b>«Añadir página a»</b> y luego <b>«Pantalla de inicio»</b>.`)
      :paso(1,NHA_SVG.puntos,`Toca los <b>tres puntos ⋮</b> de arriba a la derecha de Chrome.`,"nha-paso-ic-late")+paso(2,NHA_SVG.mas,`Toca <b>«Instalar y crear acceso directo»</b> (o <b>«Instalar aplicación»</b>). Luego toca <b>«Instalar»</b>.`))
    +paso(3,icono,`¡Ya está! Toca el icono <b>NH Asociados</b> y entrarás directo a tu cuenta.`)
    +(so==="android"&&NHA_PROMPT?`<div class="nha-atajo"><div class="nha-txt">Atajo: toca <b>«📲 Instalar mi app»</b> y luego <b>«Instalar»</b>.</div>${_nhaBotonInstalar()}</div>`
      :`<div class="nha-atajo nha-txt">A veces sale un botón verde <b>«📲 Instalar mi app»</b>. Si sale, también vale.</div>`);
}
function nhaAtascoHTML(so){ // «¿Te atascas?»: lo que no es lo normal (mismos casos que las tarjetas)
  const L=so==="ios"?[
    ["No veo «Compartir»","Toca primero <b>≡</b> o <b>···</b> en la barra de abajo. En Chrome, <b>Compartir</b> está arriba a la derecha."],
    ["No sale «Añadir a pantalla de inicio»","Toca <b>«Ver más»</b> "+NHA_CHEV+". Si tampoco está, al final de la lista toca <b>«Editar acciones»</b> y añádelo."],
    ["Se ha abierto dentro de otra app","Toca el icono de la brújula o <b>«Abrir en Safari»</b>, y sigue desde ahí."],
    ["El icono no abre mi cuenta","Si pone «Este icono no abre tu cuenta», mantén el dedo sobre el icono, toca <b>«Eliminar app»</b> y vuelve a empezar <b>desde tu enlace</b>. ¿No lo tienes? Toca <b style='white-space:nowrap'>«💬 Pedir mi enlace»</b>."],
    ["Sigo sin poder","Escribe al <b>coordinador</b>. Te ayuda en un momento."]
  ]:[
    ["No sale el botón verde","No pasa nada. Hazlo con los tres puntos <b>⋮</b> (pasos 1 y 2)."],
    ["No veo «Instalar y crear acceso directo»","En algunos móviles pone <b>«Añadir a pantalla de inicio»</b>. Tócalo y luego <b>«Añadir»</b>."],
    ["Uso Samsung Internet","Toca el menú <b>☰</b> (las tres rayas, abajo), luego <b>«Añadir página a»</b> y <b>«Pantalla de inicio»</b>."],
    ["Se ha abierto dentro de WhatsApp","Toca los tres puntos <b>⋮</b> y <b>«Abrir en Chrome»</b>, y sigue desde ahí."],
    ["El icono no abre mi cuenta","Abre una vez tu enlace en <b>Chrome</b>; si sigue igual, bórralo y vuelve a empezar <b>desde tu enlace</b>. ¿No lo tienes? Toca <b style='white-space:nowrap'>«💬 Pedir mi enlace»</b>."],
    ["Sigo sin poder","Escribe al <b>coordinador</b>. Te ayuda en un momento."]
  ];
  return `<details class="nha-atasco"><summary>¿Te atascas?</summary>${L.map(([p,r])=>`<div class="nha-atasco-f"><div class="nha-atasco-p">${p}</div><div>${r}</div></div>`).join("")}</details>`;
}
function nhaInstAbrir(){ MODAL=null; NHA.bienvenida=true; nhgEmpezar(); } // v47.29: el botón de Inicio lleva directo a los pasos de su móvil (antes, a la portada)
function nhaInstCerrar(){ NHA.instPanel=false; render(); }
function _nhaInstFoco(){ setTimeout(()=>{ const e=document.getElementById("nhaInstHoja"); if(e)e.focus(); },60); }
function nhaInstPanelHTML(){ // hoja «Ponla en tu móvil» (misma dirección: conserva el código)
  const s=nhaSistema(), so=s.so==="ios"||s.so==="android"?s.so:"ios", otro=so==="ios"?"android":"ios";
  return `<div class="nha-inst-panel" onclick="if(event.target===this)nhaInstCerrar()"><div class="nha-inst-hoja" id="nhaInstHoja" role="dialog" aria-modal="true" aria-labelledby="nhaInstTit" tabindex="-1">
      <div class="nha-inst-cab"><div class="nha-card-tit" id="nhaInstTit">Ponla en tu móvil</div><button class="nha-inst-x" onclick="nhaInstCerrar()" aria-label="Cerrar">✕</button></div>
      <div class="nha-txt" style="margin-bottom:6px">Solo la primera vez. Hazlo aquí, en esta pantalla. Son 3 pasos:</div>
      ${nhaPasosHTML(so)}${nhaAvisoAbrirFuera(s.so)}${nhaAtascoHTML(so)}
      <button class="nha-bv-otro" onclick="this.nextElementSibling.style.display='block';this.style.display='none'">¿Tienes otro móvil? Ver los pasos</button><div style="display:none">${nhaPasosHTML(otro)}${nhaAtascoHTML(otro)}</div>
    </div></div>${so==="ios"&&s.so==="ios"?`<div class="nha-flecha" aria-hidden="true"><span>Los botones de Safari están aquí abajo</span>↓</div>`:""}`;
}
// v46.78 (ficha 10_Propuestas 2026-11-30_claude_guia-instalacion-app, con los ajustes de Ángel): guía nueva de instalación.
// Portada «¿La ponemos en tu móvil?» → un dibujo grande por pantalla (solo los pasos del móvil detectado) → «Ahora hazlo tú»
// (la lista de toques arriba del todo: se lee aunque el menú de Safari o Chrome tape la parte de abajo). Si se abrió dentro
// de WhatsApp, primero cómo abrirla en Safari/Chrome. «Ahora no, usarla así» entra (nhaEntrar: no vuelve a salir sola);
// mientras no esté instalada, Inicio lleva el botón fijo «Instalar la app» (nhaInstAbrir) que vuelve a abrir esta guía.
// Las pantallas antiguas (nhaPasosHTML, nhaAtascoHTML, nhaInstPanelHTML) se quedan sin usar, como respaldo (nhaDibujoHTML se quitó en la v46.81).
// ¿Se abrió dentro de otra app? Android: WhatsApp abre los enlaces en una pestaña de Chrome que se identifica igual que
// Chrome; la pista es document.referrer = «android-app://com.whatsapp…». iPhone: el navegador no dice «Safari» o dice «WhatsApp».
function nhgDentroDe(){
  const ua=navigator.userAgent||"", ref=String(document.referrer||"");
  const wa=/android-app:\/\/com\.whatsapp/i.test(ref)||/WhatsApp/i.test(ua);
  const s=nhaSistema();
  if(s.so==="android")return wa||s.otra?(wa?"whatsapp":"otra"):"";
  if(s.so==="ios")return (s.dentro||wa)&&!s.chrome?(wa?"whatsapp":"otra"):"";
  return "";
}
function nhgAyuda(t){ window.open("https://wa.me/"+NHA_COORD_WA+"?text="+encodeURIComponent(t==="otra"?"Hola Angel, el icono NH de mi móvil abre la cuenta de otra persona. ¿Me ayudas?":"Hola Angel, no consigo poner el icono NH en mi móvil. ¿Me ayudas?"),"_blank"); }
// Capturas reales: cuando lleguen, se guardan en app/instalar/pasos/ y se pone aquí su nombre (p. ej. ios_menu:"ios_menu.jpg").
// Mientras un paso no tenga captura, se ve el dibujo. Ojo: antes de subirlas, comprobar que no salen nombres ni caras de contactos.
// iPhone: capturas reales de Ángel (30/11/2026), recortadas y con la dirección tapada; sin contactos, fotos ni cifras.
const NHG_FOTO={ios_menu:["ios_menu.jpg","left:26%;top:8%;width:11%;height:46%"],ios_compartir:["ios_compartir_c.jpg","left:12%;top:3%;width:66%;height:25%"],
  ios_vermas:["ios_vermas.jpg","left:74%;top:4%;width:21%;height:68%"],ios_anadir:["ios_anadir.jpg","left:5%;top:76%;width:89%;height:16%"],
  ios_confirmar:["ios_confirmar.jpg","left:69%;top:4%;width:28%;height:17%"],and_menu:"",and_instalar:"",and_confirmar:"",
  ios_share:"",sam_menu:"",sam_anadir:"",sam_inicio:"",wa_and_menu:"",wa_and_chrome:"",wa_ios:"",fin:""};
const NHG_FL_ABAJO=`<svg class="nhg-fl-svg" viewBox="0 0 40 56" aria-hidden="true"><path d="M20 2v40" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M6 30l14 18 14-18" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const NHG_FL_ARRIBA=`<svg class="nhg-fl-svg" viewBox="0 0 40 56" aria-hidden="true"><path d="M20 54V14" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M6 26L20 8l14 18" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const nhgFl=(dir,pos)=>`<span class="nhg-fl nhg-fl-${dir}" style="${pos}">${dir==="abajo"?NHG_FL_ABAJO:NHG_FL_ARRIBA}</span>`;
const nhgIcono=`<span class="nhg-ico">NH</span>`;
const nhgFondo=()=>`<div class="nhg-pag"><div class="nhg-pag-logo">NH</div><div class="nhg-pag-t">Hola, ${NHA.m?nhaPrimerNombre(NHA.m):""}</div><div class="nhg-raya"></div><div class="nhg-raya c"></div><div class="nhg-raya"></div></div>`;
// Dibujos de cada paso: la pantalla del móvil en grande; el aro naranja y la flecha marcan dónde tocar
const NHG_DIB={
  ios_menu:()=>`<div class="nhg-tel">${nhgFondo()}<div class="nhg-sbar"><span class="nhg-b">‹</span><span class="nhg-dir"><b class="nhg-aro nhg-tap">≡</b><span>nuevos-horizontes…</span></span><span class="nhg-b">···</span></div>${nhgFl("abajo","left:24%;bottom:64px")}</div>`,
  ios_share:()=>`<div class="nhg-tel">${nhgFondo()}<div class="nhg-sbar"><span class="nhg-b">‹</span><span class="nhg-b">›</span><b class="nhg-aro nhg-tap nhg-b">⬆︎</b><span class="nhg-b">···</span></div>${nhgFl("abajo","left:calc(50% - 26px);bottom:64px")}</div>`,
  ios_compartir:()=>`<div class="nhg-tel">${nhgFondo()}<div class="nhg-menu nhg-menu-ab"><div class="nhg-mi nhg-aro">Compartir <span>⬆︎</span></div><div class="nhg-mi">Añadir a marcadores</div><div class="nhg-mi">Buscar en la página</div></div><div class="nhg-sbar"><span class="nhg-b">‹</span><span class="nhg-dir"><b>≡</b><span>nuevos-horizontes…</span></span><span class="nhg-b">···</span></div>${nhgFl("abajo","left:30%;bottom:252px")}</div>`,
  ios_vermas:()=>`<div class="nhg-tel nhg-osc">${nhgFondo()}<div class="nhg-hoja"><div class="nhg-apps"><i></i><i></i><i></i><i></i></div><div class="nhg-mi">Copiar</div><div class="nhg-mi nhg-aro">Ver más <span>⌄</span></div></div>${nhgFl("abajo","left:40%;bottom:84px")}</div>`,
  ios_anadir:()=>`<div class="nhg-tel nhg-osc">${nhgFondo()}<div class="nhg-hoja"><div class="nhg-mi">Añadir a marcadores</div><div class="nhg-mi nhg-aro">Añadir a pantalla de inicio <span>⊞</span></div><div class="nhg-mi">Imprimir</div></div>${nhgFl("abajo","left:40%;bottom:140px")}</div>`,
  ios_confirmar:()=>`<div class="nhg-tel"><div class="nhg-cab"><span>Cancelar</span><b>Añadir a inicio</b><span class="nhg-aro nhg-azul">Añadir</span></div><div class="nhg-fila">${nhgIcono}<span>NH Asociados</span></div><div class="nhg-fila"><span>Abrir como app web</span><span class="nhg-sw"></span></div>${nhgFl("arriba","right:6%;top:58px")}</div>`,
  and_menu:()=>`<div class="nhg-tel"><div class="nhg-abar"><span class="nhg-dir"><span>nuevos-horizontes…</span></span><b class="nhg-aro nhg-tap">⋮</b></div>${nhgFondo()}${nhgFl("arriba","right:5%;top:62px")}</div>`,
  and_instalar:()=>`<div class="nhg-tel"><div class="nhg-abar"><span class="nhg-dir"><span>nuevos-horizontes…</span></span><b>⋮</b></div><div class="nhg-menu nhg-menu-ar"><div class="nhg-mi">Nueva pestaña</div><div class="nhg-mi">Historial</div><div class="nhg-mi">Compartir…</div><div class="nhg-mi nhg-aro">Añadir a pantalla de inicio</div></div>${nhgFl("abajo","right:22%;top:150px")}</div>`,
  and_confirmar:()=>`<div class="nhg-tel nhg-osc">${nhgFondo()}<div class="nhg-dlg"><b>Añadir a pantalla de inicio</b><div class="nhg-fila">${nhgIcono}<span>NH Asociados</span></div><div class="nhg-dlg-b"><span>Cancelar</span><span class="nhg-aro">Añadir</span></div></div>${nhgFl("arriba","right:12%;top:62%")}</div>`,
  sam_menu:()=>`<div class="nhg-tel">${nhgFondo()}<div class="nhg-sbar"><span class="nhg-b">‹</span><span class="nhg-b">›</span><span class="nhg-b">⌂</span><b class="nhg-aro nhg-tap">☰</b></div>${nhgFl("abajo","right:9%;bottom:64px")}</div>`,
  sam_anadir:()=>`<div class="nhg-tel">${nhgFondo()}<div class="nhg-menu nhg-menu-ab"><div class="nhg-mi">Descargas</div><div class="nhg-mi nhg-aro">Añadir página a</div><div class="nhg-mi">Historial</div></div><div class="nhg-sbar"><span class="nhg-b">‹</span><span class="nhg-b">›</span><span class="nhg-b">⌂</span><b>☰</b></div>${nhgFl("abajo","left:30%;bottom:206px")}</div>`,
  sam_inicio:()=>`<div class="nhg-tel nhg-osc">${nhgFondo()}<div class="nhg-hoja"><div class="nhg-mi">Marcadores</div><div class="nhg-mi nhg-aro">Pantalla de inicio</div></div>${nhgFl("abajo","left:40%;bottom:84px")}</div>`,
  wa_and_menu:()=>`<div class="nhg-tel"><div class="nhg-abar nhg-wa"><b>✕</b><span class="nhg-dir"><span>nuevos-horizontes…</span></span><b class="nhg-aro nhg-tap">⋮</b></div>${nhgFondo()}${nhgFl("arriba","right:5%;top:62px")}</div>`,
  wa_and_chrome:()=>`<div class="nhg-tel"><div class="nhg-abar nhg-wa"><b>✕</b><span class="nhg-dir"><span>nuevos-horizontes…</span></span><b>⋮</b></div><div class="nhg-menu nhg-menu-ar"><div class="nhg-mi">Actualizar</div><div class="nhg-mi">Compartir…</div><div class="nhg-mi nhg-aro">Abrir en Chrome</div></div>${nhgFl("abajo","right:22%;top:118px")}</div>`,
  wa_ios:()=>`<div class="nhg-tel">${nhgFondo()}<div class="nhg-sbar"><span class="nhg-b">‹</span><span class="nhg-b">›</span><span class="nhg-b">⬆︎</span><b class="nhg-aro nhg-tap">🧭</b></div>${nhgFl("abajo","right:9%;bottom:64px")}</div>`,
  fin:()=>`<div class="nhg-tel nhg-home"><div class="nhg-grid"><i></i><i></i><i></i><i></i><i></i>${nhgIcono.replace('nhg-ico','nhg-ico nhg-aro')}<i></i><i></i></div><div class="nhg-home-t">NH Asociados</div>${nhgFl("abajo","left:calc(50% - 26px);top:4px")}</div>`
};
function nhgDibujo(clave,t){ // NHG_FOTO[clave] = "archivo.jpg" o ["archivo.jpg","left:…%;top:…%;width:…%;height:…%"] (aro naranja sobre la captura)
  const v=NHG_FOTO[clave], f=Array.isArray(v)?v[0]:v, aro=Array.isArray(v)?v[1]:"", alt=(f?"Captura: ":"Dibujo: ")+String(t).replace(/<[^>]+>/g,"");
  return `<div class="nhg-dib" role="img" aria-label="${esc(alt)}">${f?`<div class="nhg-foto-c"><img class="nhg-foto" src="instalar/pasos/${esc(f)}" alt="">${aro?`<span class="nhg-foto-aro" style="${esc(aro)}"></span>`:""}</div>`:NHG_DIB[clave]()}</div>`;
}
// v47.29 (instalación guiada, parte 1; propuesta de Codex del 16/12/2026, bloques 2, 3 y 4; opción A de Ángel): la bienvenida
// tiene UN botón grande («Poner el icono NH en mi móvil») y lleva a UNA pantalla por camino: la lista de toques arriba (se lee
// aunque el menú del móvil tape la parte de abajo), una ayuda plegada en cada paso («¿No lo ves?»), la prueba final (tocar NH
// y ver su nombre) y el dibujo del primer toque. «No veo…» cambia de camino sin volver a empezar. iPhone: primero «¿Qué ves
// junto a la dirección?». Sin voz (queda para la parte 2). Todos los textos de los caminos están aquí, en nhgRutas().
// Cada paso: [lo que hay que tocar, ayuda si no lo ve, dibujo (clave de NHG_DIB / NHG_FOTO) o ""]
function nhgRutas(){
  const nav=nhaSistema().so==="android"?"Chrome":"Safari";
  const verMasIos=["Toca <b>«Ver más»</b>, abajo a la derecha","Si no lo ves, sube un poco la ventana con el dedo.","ios_vermas"];
  const anadirIos=["<b>Baja</b> un poco y toca <b>«Añadir a pantalla de inicio»</b>","Si no está, baja hasta el final y toca <b>«Editar acciones»</b> para añadirlo.","ios_anadir"];
  const confIos=["Toca <b>«Añadir»</b>, arriba a la derecha<small>Deja <b>«Abrir como app web»</b> en verde. No escribas nada.</small>","Si no ves «Añadir», mira arriba a la derecha de esa ventana.","ios_confirmar"];
  return {
    ios_share:{t:"Son 4 toques",tira:true,p:[["Toca <b>Compartir</b> (el cuadrado con la flecha ⬆︎)","Está junto a la dirección, abajo o arriba de la pantalla. Si no ves la barra, toca una vez la parte de abajo de la pantalla.","ios_share"],verMasIos,anadirIos,confIos],alt:["No veo «Compartir»","ios_elegir"]},
    ios_menu:{t:"Son 5 toques",tira:true,p:[["Toca las <b>rayas ≡</b> que hay a la izquierda de la dirección","Están en la barra de Safari, abajo. Si no ves la barra, toca una vez la parte de abajo de la pantalla. Si ves <b>···</b>, toca eso.","ios_menu"],["Toca <b>«Compartir»</b>, arriba del menú","Si ya ves la ventana de compartir, pasa al toque siguiente.","ios_compartir"],verMasIos,anadirIos,confIos],alt:["No veo esos botones","ios_elegir"]},
    ios_chrome:{t:"Haz estos 3 toques",p:[["Toca <b>Compartir</b> (⬆︎), arriba a la derecha","Está junto a la dirección, en la parte de arriba de Chrome.",""],["Toca <b>«Añadir a pantalla de inicio»</b>","Si no lo ves, toca <b>«Ver más»</b> y baja un poco.","ios_anadir"],["Toca <b>«Añadir»</b>","No hace falta escribir nada.",""]],alt:["No me sale: lo haré en Safari","copiar"]},
    and:{t:"Haz estos 3 toques",p:[["Toca los <b>tres puntos ⋮</b>, arriba a la derecha","Están al lado de la dirección. Si no los ves, sube un poco la pantalla.","and_menu"],["Toca <b>«Añadir a pantalla de inicio»</b>","En algunos móviles pone <b>«Instalar aplicación»</b> o <b>«Crear acceso directo»</b>. Vale cualquiera.","and_instalar"],["Toca <b>«Añadir»</b>. Si vuelve a preguntar, toca <b>«Añadir»</b> otra vez","La ventana puede llamarse <b>«Crear acceso directo»</b>. No hace falta cambiar el nombre.","and_confirmar"]],alt:["No veo los tres puntos ⋮","sam"]},
    sam:{t:"Haz estos 3 toques",p:[["Toca <b>☰</b> (tres rayas), abajo a la derecha","Si no ves la barra de abajo, sube un poco la pantalla.","sam_menu"],["Toca <b>«Añadir página a»</b>","","sam_anadir"],["Toca <b>«Pantalla de inicio»</b>","Luego toca <b>«Añadir»</b>.","sam_inicio"]],alt:["No veo ☰","and"]},
    dentro_and:{t:"Primero, ábrelo en Chrome",fin:false,p:[["Toca los <b>tres puntos ⋮</b>, arriba a la derecha","","wa_and_menu"],["Toca <b>«Abrir en Chrome»</b>","Se abrirá esta misma pantalla en Chrome. Sigue desde allí.","wa_and_chrome"]],alt:["No sale «Abrir en Chrome»","copiar"]},
    dentro_ios:{t:"Primero, ábrelo en Safari",fin:false,p:[["Toca la <b>brújula 🧭</b> o <b>«Abrir en Safari»</b>","Se abrirá esta misma pantalla en Safari. Sigue desde allí.","wa_ios"]],alt:["No sale","copiar"]},
    copiar:{t:"Ábrelo en "+nav,fin:false,p:[["Vuelve a WhatsApp y <b>mantén el dedo sobre tu enlace</b>","Es el enlace del mensaje del coordinador.",""],["Toca <b>«Copiar»</b>","",""],["Abre <b>"+nav+"</b>, toca la barra de la dirección y elige <b>«Pegar»</b> o <b>«Pegar e ir»</b>","Se abrirá esta misma pantalla. Sigue desde allí.",""]],alt:null},
    ordenador:{t:"Esto se hace en el móvil",fin:false,p:[["Abre tu enlace <b>en el móvil</b>","Es el enlace que te mandó el coordinador por WhatsApp.",""]],alt:null}
  };
}
function nhgRutaInicial(){
  const s=nhaSistema(), d=nhgDentroDe();
  if(d)return s.so==="android"?"dentro_and":"dentro_ios";
  if(s.so==="android")return s.samsung?"sam":"and";
  if(s.so==="ios")return s.chrome?"ios_chrome":"ios_elegir";
  return "ordenador";
}
// Android: mientras se ven sus pasos, la dirección lleva i=1 (el icono la guarda; ver NHA_ICONO_AND). Fuera de ellos, sin marca.
function nhgIrRuta(r){
  const g=NHA.guia||(NHA.guia={pila:[]}); if(!g.pila)g.pila=[];
  const ya=g.pila.indexOf(r); if(ya>=0)g.pila=g.pila.slice(0,ya); // volver a un camino ya visto = volver atrás hasta él (sin bucles)
  else if(g.ruta&&g.ruta!==r)g.pila.push(g.ruta);
  nhgCallar(); g.ruta=r; nhgMarcaIcono(r==="and"||r==="sam",r); render(); window.scrollTo(0,0);
}
// v47.30 (parte 2, bloque 3.6): voz opcional. Solo si la persona toca «Escuchar»; usa la voz en español del propio móvil
// (speechSynthesis): no se manda nada a ningún sitio y solo lee los pasos (nunca nombres ni datos). Se calla al cambiar de
// pantalla, al salir de la guía o si la app pasa a segundo plano. Si el móvil no tiene voz, el botón no sale.
var NHG_UTT=null; // la frase que suena ahora: al cortar una para empezar otra, el aviso de fin de la vieja no apaga la nueva
var NHG_VOZ=false; // var: nhaEntrar la usa y está antes en el archivo
function nhgHayVoz(){ try{ return "speechSynthesis" in window&&typeof SpeechSynthesisUtterance==="function"; }catch(e){ return false; } }
function nhgCallar(){ NHG_VOZ=false; try{ if(nhgHayVoz())speechSynthesis.cancel(); }catch(e){} }
function nhgVozTexto(r){
  const R=nhgRutas()[r]; if(!R)return "";
  const limpio=t=>String(t).replace(/<small>.*?<\/small>/g,"").replace(/<[^>]+>/g,"").replace(/[«»⋮≡·⬆︎⌄☰🧭]/g," ").replace(/\s+/g," ").trim();
  return limpio(R.t)+". "+R.p.map((x,i)=>"Paso "+(i+1)+": "+limpio(x[0])+".").join(" ")+(R.fin===false?"":" Al terminar, ve a la pantalla de inicio, toca el icono N H y mira si sale tu nombre.");
}
function nhgEscuchar(paso){ // v47.33: paso = número del paso (altavoz de cada paso); sin él, todos
  if(!nhgHayVoz())return;
  const quien=paso==null?"todo":paso;
  if(NHG_VOZ!==false){ const era=NHG_VOZ; nhgCallar(); if(era===quien){ render(); return; } }
  const r=NHA.guia&&NHA.guia.ruta; let t=r&&nhgVozTexto(r);
  if(t&&paso!=null){ const R=nhgRutas()[r], x=R&&R.p[paso]; t=x?"Paso "+(paso+1)+": "+String(x[0]).replace(/<small>.*?<\/small>/g,"").replace(/<[^>]+>/g,"").replace(/[«»⋮≡·⬆︎⌄☰🧭]/g," ").replace(/\s+/g," ").trim()+".":""; }
  if(!t)return;
  try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(t); u.lang="es-ES"; u.rate=0.9;
    const v=(speechSynthesis.getVoices()||[]).find(x=>/^es(-|_|$)/i.test(x.lang)); if(v)u.voice=v;
    NHG_UTT=u; u.onend=u.onerror=()=>{ if(NHG_UTT===u&&NHG_VOZ!==false){ NHG_UTT=null; NHG_VOZ=false; render(); } };
    NHG_VOZ=quien; speechSynthesis.speak(u); render(); }catch(e){ NHG_VOZ=false; }
}
const nhgVozBtn=()=>nhgHayVoz()?`<button class="nhg-voz" onclick="nhgEscuchar()" aria-pressed="${NHG_VOZ==="todo"}">${NHG_VOZ==="todo"?"⏹ Parar la voz":"🔊 Escuchar los pasos"}</button>`:"";
const nhgVozPaso=i=>nhgHayVoz()?`<button class="nhg-voz-p" onclick="nhgEscuchar(${i})" aria-pressed="${NHG_VOZ===i}" aria-label="${NHG_VOZ===i?"Parar":"Escuchar el paso "+(i+1)}">${NHG_VOZ===i?"⏹":"🔊"}</button>`:"";
function nhgEmpezar(){ NHA.guia={pila:[]}; nhgIrRuta(nhgRutaInicial()); }
function nhgAtras(){
  const g=NHA.guia; if(g&&g.pila&&g.pila.length){ const r=g.pila.pop(); g.ruta=null; nhgIrRuta(r); return; }
  nhgCallar(); NHA.guia=null; nhgMarcaIcono(false); render(); window.scrollTo(0,0);
}
const nhgSalir=()=>`<button class="nhg-link" onclick="nhaEntrar()">Entrar por ahora sin instalar</button>`;
const nhgAyudaBtn=()=>`<button class="nhg-ayuda" onclick="nhgAyuda()">💬 Necesito ayuda</button>`;
function nhaBienvenidaHTML(m){
  if(NHA.guia&&NHA.guia.ruta)return NHA.guia.ruta==="ios_elegir"?nhgElegirHTML():nhgRutaHTML(NHA.guia.ruta);
  const cab=`<div class="nhg-top"><div class="nha-logo nha-logo-g nha-luz"><span>NH</span></div><h1 class="nhg-h1">Hola, ${nhaPrimerNombre(m)}</h1></div>`;
  if(nhaIconoUsadoAqui())return `<div class="nhg">${cab}
    <p class="nhg-p nhg-c">Ya tienes el icono <b>NH</b> en este móvil.<br>Búscalo en tu pantalla de inicio y tócalo.</p>
    <button class="nhg-btn" onclick="nhaEntrar()">Entrar aquí ahora</button>
    <button class="nhg-link" onclick="nhgEmpezar()">No lo encuentro</button></div>`;
  return `<div class="nhg">${cab}
    <p class="nhg-p nhg-c">Deja <b>NH</b> en tu pantalla de inicio. Así podrás entrar cada mes tocando el icono.</p>
    <button class="nhg-btn" onclick="nhgEmpezar()">Poner el icono NH en mi móvil</button>
    <button class="nhg-link" onclick="nhgAyuda()">Necesito ayuda</button>
    <button class="nhg-link" onclick="nhaEntrar()">Entrar por ahora sin instalar</button>
    <p class="nhg-nota">🛡️ Este enlace es <b>solo tuyo</b>. No lo compartas.</p></div>`;
}
function _nhgCab(){ const s=nhaSistema(); return `<div class="nhg-cab2"><button class="nhg-atras" onclick="nhgAtras()" aria-label="Atrás">‹</button><span class="nhg-num">${s.so==="android"?"📱 Android":s.so==="ios"?"📱 iPhone":"💻 Ordenador"}</span></div>`; }
// iPhone: Safari cambia según el modelo y los ajustes. Se pregunta lo que ve, con dibujos grandes, en vez de adivinarlo.
// Las rayas de Safari (iOS 26): la de abajo es más corta, como en la barra real
const NHG_SVG_RAYAS=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16"/><path d="M4 12h14"/><path d="M4 17h9"/></svg>`;
function nhgElegirHTML(){
  const op=(ic,t,r)=>`<button class="nhg-op" onclick="nhgIrRuta('${r}')"><span class="nhg-op-ic">${ic}</span><span>${t}</span></button>`;
  return `<div class="nhg nhg-paso">${_nhgCab()}
    <h1 class="nhg-h1">¿Qué ves junto a la dirección?</h1>
    <p class="nhg-p"><small>Mira la barra de Safari, abajo o arriba de la pantalla. Toca lo que veas.</small></p>
    ${op(NHA_SVG.share,"Un cuadrado con una flecha","ios_share")}
    ${op(NHG_SVG_RAYAS,"Rayas <b>≡</b> a la izquierda de la dirección","ios_menu")}
    ${op(`<b style="font-size:1.6rem;letter-spacing:1px">···</b>`,"Tres puntos <b>···</b>","ios_menu")}
    <details class="nhg-ay nhg-ay-g"><summary>No veo ninguno</summary><div>Toca una vez la parte de abajo de la pantalla: así sale la barra de Safari. Si sigue sin salir, toca <b>«Necesito ayuda»</b>.</div></details>
    ${nhgAyudaBtn()}${nhgSalir()}</div>`;
}
function nhgRutaHTML(r){
  const R=nhgRutas()[r]||nhgRutas().ordenador, conDib=R.tira?[]:R.p.filter(x=>x[2]);
  // tira (iPhone, 16/12/2026, prueba de Ángel): cada toque lleva su captura debajo, para verlos todos ANTES de salir de la app
  const pasos=R.p.map((x,i)=>`<li><span>${nhgVozPaso(i)}${x[0]}${x[1]?`<details class="nhg-ay"><summary>¿No lo ves?</summary><div>${x[1]}</div></details>`:""}${R.tira&&x[2]?`<span class="nhg-mini">${nhgDibujo(x[2],x[0])}</span>`:""}</span></li>`).join("");
  return `<div class="nhg nhg-paso">${_nhgCab()}
    <h1 class="nhg-h1">${R.t}</h1>
    ${nhgVozBtn()}
    ${R.tira?`<p class="nhg-p nhg-tira-p">Míralos todos antes de empezar. Si te pierdes, cierra con la <b>✕</b> y vuelve aquí: esta lista no se borra.</p>`:""}
    <ol class="nhg-lista${R.tira?" nhg-tira":""}">${pasos}</ol>
    ${R.fin===false?"":`<div class="nhg-fin"><b>Al terminar:</b> ve a la pantalla de inicio del móvil, busca el icono <b>NH</b> y tócalo. Si ves <b>tu nombre</b>, ya está.</div>`}
    ${conDib.length?`<p class="nhg-p nhg-c"><small>Así es el primer toque:</small></p>${nhgDibujo(conDib[0][2],conDib[0][0])}`:""}
    ${conDib.length>1?`<details class="nhg-ay nhg-ay-g"><summary>Ver el dibujo de cada paso</summary>${conDib.slice(1).map(x=>nhgDibujo(x[2],x[0])).join("")}</details>`:""}
    ${R.alt?`<button class="nhg-link" onclick="nhgIrRuta('${R.alt[1]}')">${R.alt[0]}</button>`:""}
    ${nhgAyudaBtn()}${nhgSalir()}</div>`;
}

// ── v46.28 (Ángel 09/11/2026): aviso «Hay una versión nueva». Propio de esta app (el de la app del administrador mira la
// fecha del archivo y aquí recargaba solo): compara el número de versión publicado en app/index.html (NH_APP_V) con el
// de este móvil, así no hay falsos avisos. Se mira al abrir, al volver a la app y cada 3 minutos. «Actualizar» recarga
// sin perder el ?c= (añade _v=, regla crítica 4); la ✕ lo oculta mientras la app siga abierta.
let NHA_UPD_CERRADO=false;
function nhaComprobarVersion(){
  if(NHA_UPD_CERRADO||document.hidden||document.getElementById("nhaUpd")||!window.NH_APP_V)return;
  fetch(location.pathname+"?_check="+Date.now(),{cache:"no-store"}).then(r=>r.ok?r.text():"").then(t=>{
    const v=(String(t).match(/NH_APP_V="([0-9.]+)"/)||[])[1];
    if(v&&v!==String(window.NH_APP_V))nhaAvisoVersion();
  }).catch(()=>{});
}
function nhaAvisoVersion(){
  if(NHA_UPD_CERRADO||document.getElementById("nhaUpd"))return;
  const d=document.createElement("div"); d.id="nhaUpd"; d.className="nha-upd"; d.setAttribute("role","status");
  d.innerHTML=`<div class="nha-upd-ic"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg></div><div class="nha-upd-tx">Hay una versión nueva<small>Toca «Actualizar» para verla</small></div><button class="nha-upd-bt" onclick="nhaActualizarApp()">Actualizar</button><button class="nha-upd-x" aria-label="Cerrar el aviso" onclick="nhaCerrarAvisoVersion()">✕</button>`;
  document.body.appendChild(d);
}
function nhaActualizarApp(){
  try{ const base=location.href.split("#")[0].replace(/([?&])_v=\d+&?/,"$1").replace(/[?&]$/,""); location.replace(base+(base.includes("?")?"&":"?")+"_v="+Date.now()); }
  catch(e){ location.reload(); }
}
function nhaCerrarAvisoVersion(){ NHA_UPD_CERRADO=true; const d=document.getElementById("nhaUpd"); if(d)d.remove(); }

setTimeout(nhaComprobarVersion,4000);
setInterval(nhaComprobarVersion,3*60*1000);
document.addEventListener("visibilitychange",()=>{ if(!document.hidden)nhaComprobarVersion(); else if(NHG_VOZ!==false){ nhgCallar(); render(); } });
window.addEventListener("popstate",()=>{ try{ nhaAtrasNavegador(); }catch(e){} }); // v47.07 · NH 48 bloque 4
document.addEventListener("click",()=>{ try{ nhaGuardaAtras(); }catch(e){} },true);
nhaArrancar();
