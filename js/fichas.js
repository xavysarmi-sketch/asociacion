// Nuevos Horizontes · fichas.js
// v45.52 · FICHAS PRIVADAS PARA LA APP DE ASOCIADOS (fase 1)
// Cada persona tiene un código secreto (m.codigoApp). Su ficha privada lleva SOLO sus datos (y lo
// mínimo de las personas con las que se relaciona: su aval, a quién avala y, si es responsable, su
// grupo), en el mismo formato que DATA, para que la app de asociados calcule con las MISMAS funciones
// que esta app (una sola fuente de reglas). Se guarda en la nube en fichas/{código}.
// Solo declaraciones: no ejecuta nada al cargarse.
const FICHA_VERSION=1;
const _COD_ALFABETO="abcdefghijkmnpqrstuvwxyz23456789"; // sin 0/o/1/l para que no se confundan
function codigoAppNuevo(){
  const a=new Uint8Array(20); crypto.getRandomValues(a);
  return Array.from(a,b=>_COD_ALFABETO[b%32]).join(""); // 20 símbolos de 32 = 100 bits: imposible de adivinar
}
const _copia=o=>o==null?o:JSON.parse(JSON.stringify(o));
// Lo mínimo de otra persona: su nombre, tipo, quién la trajo y si tiene una ayuda en curso (pestaña Aval)
function _personaMinima(o){
  const x={id:o.id,name:o.name,type:o.type,joinMonth:o.joinMonth,joinYear:o.joinYear};
  if(o.nombreCorto)x.nombreCorto=o.nombreCorto; // v46.85: para que la app de asociados use el nombre corto corregido a mano
  if(o.ref)x.ref=o.ref; if(o.referidoPor)x.referidoPor=o.referidoPor;
  if(o.baja)x.baja={month:o.baja.month,year:o.baja.year,pagada:!!o.baja.pagada};
  x.loans=(o.loans||[]).map(l=>({id:l.id,pays:(l.pays||[]).map(p=>({m:p.m,y:p.y,paid:!!p.paid}))}));
  x.closedLoans=[]; x.history=[];
  return x;
}
// ¿Quién tiene ficha en la app? Quien está activo, y quien ha salido pero aún no se le ha pagado.
// Copia de una persona sin lo que es solo para el administrador: teléfono, código y notas internas
function _limpia(o){ const c=_copia(o); delete c.phone; delete c.codigoApp; delete c.origen; delete c.autorizado; delete c.autorizadoUlt; delete c.petUlt; delete c.avalaActiva; // v46.83: lo de «Mi permanencia», solo para él · v46.45: la persona de confianza solo la ve el propio asociado
  ["loans","closedLoans"].forEach(k=>(c[k]||[]).forEach(l=>{ delete l._nota; (l.cambios||[]).forEach(x=>{ delete x.motivo; }); })); // v46.89 · AY-2: el motivo de un cambio es privado
  if(c.baja){ delete c.baja.nota; delete c.baja.motivo; }
  return c; }
// v45.78: un tercero que ya pagó todas sus ayudas tampoco tiene ficha (pasa a históricos); si vuelve a tener una ayuda, se reabre sola
function tieneFichaApp(m){ return !!m&&(!m.baja||!m.baja.pagada)&&!(m.type==="tercero"&&!(m.loans||[]).length); }
function _esResponsable(m){ return gruposCierre().find(g=>g.principalId===m.id)||null; }
// Los datos privados de una persona, con la forma de DATA
function datosPrivadosDe(m){
  const yo=_limpia(m);
  if(m.autorizado)yo.autorizado=_copia(m.autorizado); if(m.autorizadoUlt)yo.autorizadoUlt=_copia(m.autorizadoUlt); // v46.45 (SA-11)
  if(m.petUlt)yo.petUlt=_copia(m.petUlt); // v46.83 · GE-9: la respuesta del coordinador a sus peticiones de «Mi permanencia»
  { const h=avalaHastaIdx(m); if(h!=null)yo.avalaActiva={hasta:h}; } // v46.83 · SA-6: su app no tiene las ayudas de los demás
  const ids=new Set([m.id]), completos=new Set([m.id]);
  const g=_esResponsable(m);
  if(g)[g.principalId,...(g.miembros||[])].forEach(id=>{ ids.add(id); completos.add(id); }); // el responsable ve su grupo
  const rel=new Set();
  if(m.ref)rel.add(m.ref); if(m.referidoPor)rel.add(m.referidoPor);
  DATA.members.forEach(o=>{ if(o.id===m.id)return; if(o.referidoPor===m.id||o.ref===m.id)rel.add(o.id);
    const r=DATA.referidos&&DATA.referidos[m.id]; if(r&&Object.values(r).some(v=>String((v&&v.nombres)||"").split(",").some(x=>_normNombre(x)===_normNombre(o.name))))rel.add(o.id); });
  const miembros=[yo];
  DATA.members.forEach(o=>{ if(o.id===m.id)return;
    if(completos.has(o.id))miembros.push(_limpia(o));
    else if(rel.has(o.id))miembros.push(_personaMinima(o)); });
  const idsDatos=new Set(miembros.filter(o=>completos.has(o.id)).map(o=>o.id));
  const md={};
  Object.entries(DATA.monthlyData||{}).forEach(([k,v])=>{ if(!v)return; const n={aportes:{}};
    Object.keys(v.aportes||{}).forEach(id=>{ if(idsDatos.has(id))n.aportes[id]=v.aportes[id]; });
    if(v.aportesFecha){ n.aportesFecha={}; Object.keys(v.aportesFecha).forEach(id=>{ if(idsDatos.has(id))n.aportesFecha[id]=v.aportesFecha[id]; }); }
    if(v.cierre)n.cierre={fecha:v.cierre.fecha};
    md[k]=n; });
  const sub=(obj)=>{ const o={}; Object.keys(obj||{}).forEach(id=>{ if(idsDatos.has(id))o[id]=_copia(obj[id]); }); return o; };
  // Bonos por referido: los suyos (y los de su grupo) enteros; de los demás, solo la línea que le nombra a él
  const referidos=sub(DATA.referidos);
  Object.entries(DATA.referidos||{}).forEach(([rid,r])=>{ if(idsDatos.has(rid))return;
    Object.entries(r||{}).forEach(([k,v])=>{ const ns=String((v&&v.nombres)||"").split(",").map(x=>x.trim()).filter(x=>[...idsDatos].some(id=>{const o=DATA.members.find(z=>z.id===id);return o&&_normNombre(o.name)===_normNombre(x);}));
      if(ns.length){ (referidos[rid]=referidos[rid]||{})[k]={n:ns.length,nombres:ns.join(", ")}; } }); });
  const d={_version:DATA._version,reportMonth:DATA.reportMonth,reportYear:DATA.reportYear,monthlyFee:DATA.monthlyFee,rate:DATA.rate,
    updatedAt:DATA.updatedAt,members:miembros,monthlyData:md,extras:sub(DATA.extras),referidos,aportesPuntuales:_sinDestino(sub(DATA.aportesPuntuales)),
    gruposCierre:g?[_copia(g)]:[],cuentasGrupo:{},
    solicitudes:(DATA.solicitudes||[]).filter(s=>s&&s.mid===m.id).map(s=>({id:s.id,capital:s.capital,cuotas:s.cuotas,fecha:s.fecha,estado:s.estado,mes:s.mes,mesOtorgada:s.mesOtorgada||null,origen:s.origen||null,
      ...(s.pedida?{pedida:s.pedida}:{}),...(s.anulada?{anulada:true}:{}),...(s.camUlt?{camUlt:_copia(s.camUlt)}:{}), // v46.55: tarjeta «Tu solicitud de ayuda»
      ...(s.historial&&s.historial.length?{historial:s.historial.map(h=>({mes:h.mes,a:h.a,motivo:h.motivo}))}:{})}))};
  if(DATA.diaAvisoProximo!=null)d.diaAvisoProximo=DATA.diaAvisoProximo;
  if(DATA.mesAutoAplicado)d.mesAutoAplicado=DATA.mesAutoAplicado;
  // v46.98 (Maestro v19.28 · GE-7, Ángel 09/12/2026): la cuenta con el responsable es una herramienta interna del coordinador
  // («Cuenta con…»): su ficha NO lleva nada de ella (ni lo que tiene sin entregar, ni el saldo, ni los movimientos con el coordinador).
  // cuentasGrupo va siempre vacío. Antes (v46.69–v46.97) iban los movimientos de su grupo, y desde la v46.88 también lo que tenía sin entregar.
  return d;
}
// A quién fue el dinero de un aporte temporal es cosa del administrador: no va en la ficha.
// v46.81: tampoco los anulados («registrado por error») ni el historial de correcciones.
function _sinDestino(ap){ Object.keys(ap).forEach(k=>{ const l=ap[k]; if(!Array.isArray(l))return; ap[k]=l.filter(x=>x&&!x.anulado); ap[k].forEach(x=>{ delete x.destino; delete x.cambios; delete x.motivo; }); if(!ap[k].length)delete ap[k]; }); return ap; }
function fichaPrivadaDe(m){ return {v:FICHA_VERSION,mid:m.id,datos:datosPrivadosDe(m)}; }

// ══ v45.52 · PUBLICAR LAS FICHAS EN LA NUBE (solo la app del administrador) ═══════════════════
// Las fichas se suben solo en producción (o en las pruebas con el emulador, NH_PRUEBAS_FICHAS),
// con la sesión del administrador, y solo las que han cambiado desde la última vez (se recuerda
// en este aparato una huella de cada una). Nunca se llama desde render(): tras guardar y al abrir.
// DATA.appAsociados = {publicar:true|false, revocados:[códigos ya sin uso]}
const _FICHAS_KEY="nh-fichas-huellas";
// v47.03: además, cuántas quedan pendientes (fichas y enlaces por retirar), el próximo reintento y los avisos de enlace retirado
let FICHAS_ESTADO={enCurso:false,otraVez:false,ultima:null,error:null,escritas:0,programada:false,pendientes:0,pendFichas:0,pendRetiradas:0,intento:0,proximo:null,avisarRetirada:{}};
// v45.61: quién tiene la app instalada en el móvil (instalaciones/{código}); se lee al abrir el panel
let APP_INST=null, APP_INST_TS=0;
async function cargarInstalaciones(forzar){
  if(!_fichasNubeOk()||!window._fbReady||!window._fbFichas||!window._fbFichas.instalaciones)return;
  if(!forzar&&Date.now()-APP_INST_TS<60000)return; APP_INST_TS=Date.now();
  try{ const o=await window._fbFichas.instalaciones(); const antes=JSON.stringify(APP_INST); APP_INST=o||{}; if(antes!==JSON.stringify(APP_INST))render(); }
  catch(e){ console.warn("[NH] No se pudieron leer las instalaciones:",e); }
}
// v47.02: instalaciones/{código} puede tener solo «u» (la abrió desde el enlace sin instalar): instalada solo si tiene «t»
function _instDe(m){ const d=APP_INST&&m&&m.codigoApp?APP_INST[m.codigoApp]||null:null; return d&&d.t?d:null; }
// v47.02 (paso 2.2 del encargo): último día que abrió su app («AAAA-MM-DD»), o null; y cuántas la abrieron en los últimos 30 días
function _abrioDe(m){ const d=APP_INST&&m&&m.codigoApp?APP_INST[m.codigoApp]||null:null; return d&&typeof d.u==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d.u)?d.u:null; }
function _abrioDias(u){ const p=u.split("-").map(Number), d=new Date(p[0],p[1]-1,p[2]), h=new Date(); h.setHours(0,0,0,0); return Math.round((h-d)/864e5); }
function _abrioTxt(u){ const p=u.split("-"); return p[2]+"/"+p[1]; }
let PETICIONES=null, PETICIONES_TS=0, _petArmada=null, _codArmado=null;
function _huella(s){ let h1=0xdeadbeef,h2=0x41c6ce57; for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); h1=Math.imul(h1^c,2654435761); h2=Math.imul(h2^c,1597334677); }
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909); h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (h2>>>0).toString(36)+(h1>>>0).toString(36); }
function _fichasNubeOk(){ return (window.NH_FIREBASE_MODE==="production"&&typeof SESION_OK!=="undefined"&&SESION_OK)||!!window.NH_PRUEBAS_FICHAS; }
function _huellasLeer(){ try{ return JSON.parse(localStorage.getItem(_FICHAS_KEY)||"{}")||{}; }catch(e){ return {}; } }
function _huellasGuardar(o){ try{ localStorage.setItem(_FICHAS_KEY,JSON.stringify(o)); }catch(e){} }
function _appCfg(){ return (DATA&&DATA.appAsociados)||{}; }
function appAsociadosActiva(){ return !!_appCfg().publicar; }
// Enlace de la app de una persona (la carpeta app/ junto a esta app)
function enlaceAppDe(m){ if(!m||!m.codigoApp)return ""; const base=location.origin+location.pathname.replace(/[^/]*$/,""); return base+"app/?c="+m.codigoApp; }
// Con la app ya en marcha, a quien no tenga código se le pone al guardar (no se pinta nada: es parte del guardado)
function asegurarCodigosApp(){ if(!appAsociadosActiva()||!DATA||!DATA.members)return; DATA.members.forEach(m=>{ if(tieneFichaApp(m)&&!m.codigoApp)m.codigoApp=codigoAppNuevo(); }); }
let _pubTimer=null, _reintTimer=null;
// v47.03: los reintentos automáticos de lo que quedó pendiente (30 s, 2 min, 5 min y después cada 15 min)
const _FICHAS_REINTENTOS=[30000,120000,300000,900000];
function _fichasConLimite(p,ms){ let t; return Promise.race([p,new Promise((_,rej)=>{ t=setTimeout(()=>rej(new Error("timeout")),ms); })]).finally(()=>clearTimeout(t)); }
function _fichasErrTipo(e){ return e&&(e.code==="permission-denied"||/permission/i.test(String(e.message)))?"permisos":"conexion"; }
function _fichasPintarIndicador(){ const dot=typeof document!=="undefined"&&document.querySelector(".sync-indicator"); if(dot&&typeof syncHTML==="function")dot.innerHTML=syncHTML(); }
function publicarFichasLuego(ms){ clearTimeout(_pubTimer); if(appAsociadosActiva()&&_fichasNubeOk()){ FICHAS_ESTADO.programada=true; /* sin nube (desarrollo, sin sesión) no hay nada que subir */ _fichasPintarIndicador(); }
  _pubTimer=setTimeout(()=>{ publicarFichas(false); cargarPeticiones(false); },ms==null?2500:ms); }
// v47.03: un fallo en una ficha ya no corta las demás. Se intentan todas; lo que falla se queda pendiente (sin huella nueva)
// y se reintenta solo. Un enlace retirado solo se da por retirado cuando la nube lo confirma.
async function publicarFichas(todas){
  FICHAS_ESTADO.programada=false;
  if(!DATA||!_fichasNubeOk()||!window._fbReady||!window._fbFichas){ _fichasPintarIndicador(); return null; }
  if(!todas&&!appAsociadosActiva()){ _fichasPintarIndicador(); return null; }
  if(FICHAS_ESTADO.enCurso){ FICHAS_ESTADO.otraVez=true; return null; }
  FICHAS_ESTADO.enCurso=true; FICHAS_ESTADO.otraVez=false; clearTimeout(_reintTimer);
  const hs=todas?{}:_huellasLeer(), nuevas=Object.assign({},_huellasLeer()); let n=0, err=null, permisos=false;
  const tareas=[], retiradas=[];
  for(const m of DATA.members){ const c=m.codigoApp; if(!c)continue;
    if(tieneFichaApp(m)){ const f=fichaPrivadaDe(m), upd=f.datos.updatedAt; delete f.datos.updatedAt; const h=_huella(JSON.stringify(f));
      if(hs[c]===h)continue; f.datos.updatedAt=upd; tareas.push({c,h,obj:{payload:JSON.stringify(f),v:FICHA_VERSION,t:Date.now()}}); }
    else { if(hs[c]==="cerrada")continue; tareas.push({c,h:"cerrada",obj:{cerrada:true,v:FICHA_VERSION,t:Date.now()}}); }
  }
  for(const c of (_appCfg().revocados||[])){ if(hs[c]==="borrada")continue; tareas.push({c,h:"borrada",borrar:true}); }
  for(const t of tareas){
    if(permisos)break; // sin permisos fallarían todas: no se insiste
    try{
      await _fichasConLimite(t.borrar?window._fbFichas.borrar(t.c):window._fbFichas.escribir(t.c,t.obj),15000);
      nuevas[t.c]=t.h; n++; _huellasGuardar(nuevas); if(t.borrar)retiradas.push(t.c);
    }catch(e){ if(!err)err=e; if(_fichasErrTipo(e)==="permisos")permisos=true; console.error("[NH] Ficha pendiente ("+(t.borrar?"retirar enlace":"subir")+"):",e); }
  }
  const pend=tareas.filter(t=>nuevas[t.c]!==t.h);
  FICHAS_ESTADO.enCurso=false; FICHAS_ESTADO.ultima=Date.now(); FICHAS_ESTADO.escritas=n;
  FICHAS_ESTADO.pendientes=pend.length; FICHAS_ESTADO.pendRetiradas=pend.filter(t=>t.borrar).length; FICHAS_ESTADO.pendFichas=pend.length-FICHAS_ESTADO.pendRetiradas;
  FICHAS_ESTADO.error=err?(permisos?"permisos":"conexion"):null;
  // Avisos de enlace retirado: solo cuando la nube lo ha confirmado
  const av=FICHAS_ESTADO.avisarRetirada;
  retiradas.forEach(c=>{ if(av[c]){ toast("✓ El enlace anterior de "+av[c]+" ya no funciona",4500); delete av[c]; } });
  // Reintento automático de lo pendiente (no si faltan permisos: eso no se arregla solo)
  if(pend.length&&!permisos){ const ms=_FICHAS_REINTENTOS[Math.min(FICHAS_ESTADO.intento,_FICHAS_REINTENTOS.length-1)]; FICHAS_ESTADO.intento++;
    FICHAS_ESTADO.proximo=Date.now()+ms; _reintTimer=setTimeout(()=>publicarFichas(false),ms); }
  else { FICHAS_ESTADO.intento=0; FICHAS_ESTADO.proximo=null; }
  _fichasPintarIndicador();
  if(TAB==="manage"&&MAS_SUB==="app"&&!MODAL)render(); // v47.13
  if(FICHAS_ESTADO.otraVez)publicarFichasLuego(500);
  return {n,error:FICHAS_ESTADO.error,pendientes:pend.length};
}
// v47.03: al volver la conexión, lo pendiente se intenta enseguida (lo llama arranque.js)
function fichasAlVolverConexion(){ if(FICHAS_ESTADO.pendientes&&FICHAS_ESTADO.error!=="permisos")publicarFichasLuego(1000); }
// ── Acciones del administrador (Más → App de asociados) ──
function crearCodigosApp(){
  let n=0; DATA.members.forEach(m=>{ if(tieneFichaApp(m)&&!m.codigoApp){ m.codigoApp=codigoAppNuevo(); n++; } });
  save(); render(); toast(n?("Códigos creados: "+n+" ✓"):"Ya tenían código todos");
}
async function subirFichasAhora(){
  if(!_fichasNubeOk()){ toast(window.NH_FIREBASE_MODE==="production"?"Inicia sesión para subir las fichas":"En modo desarrollo no se sube nada a la nube",4000); return; }
  if(!DATA.members.some(m=>m.codigoApp)){ toast("Primero crea los códigos"); return; }
  toast("Subiendo las fichas…",6000);
  const r=await publicarFichas(true);
  if(!r)return;
  if(r.error==="permisos"){ toast("⛔ Firebase no deja guardarlas: faltan las reglas nuevas (te las paso yo)",6000); return; }
  if(r.error){ toast("No se pudieron subir: revisa la conexión",5000); return; }
  if(!appAsociadosActiva()){ DATA.appAsociados=Object.assign({},_appCfg(),{publicar:true}); save(); }
  toast("✓ Fichas subidas: "+r.n,3500); render();
}
function pausarFichasApp(){ DATA.appAsociados=Object.assign({},_appCfg(),{publicar:false}); save(); render(); toast("Las fichas ya no se actualizan solas"); }
function cambiarCodigoApp(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m||!m.codigoApp)return;
  if(_codArmado!==mid){ _codArmado=mid; render(); setTimeout(()=>{ if(_codArmado===mid){ _codArmado=null; render(); } },4000); return; }
  _codArmado=null;
  const cfg=Object.assign({},_appCfg()); cfg.revocados=(cfg.revocados||[]).concat([m.codigoApp]); DATA.appAsociados=cfg;
  const viejo=m.codigoApp, nom=m.name.split(" ")[0];
  FICHAS_ESTADO.avisarRetirada[viejo]=nom; // v47.03: «ya no funciona» sale solo cuando la nube confirma que lo ha retirado (publicarFichas)
  m.codigoApp=codigoAppNuevo(); save(); render(); toast("Código nuevo para "+nom+". Retirando el enlace anterior…",4500);
}
function copiarEnlaceApp(mid){
  const m=DATA.members.find(x=>x.id===mid), url=enlaceAppDe(m); if(!url)return;
  try{ navigator.clipboard.writeText(url).then(()=>toast("Enlace copiado ✓"),()=>toast(url,6000)); }catch(e){ toast(url,6000); }
}
// v45.78: «Ver» abre la app de esa persona en modo vista del administrador (&adm=1): no cuenta como instalada, no se
// queda guardada en este móvil y arriba sale «← Volver a mi app» (en el iPhone se abría dentro de la app, sin salida)
function abrirAppDe(mid){ const url=enlaceAppDe(DATA.members.find(x=>x.id===mid)); if(url)window.open(url+"&adm=1","_blank"); }
// v47.03: el estado de las dos cosas por separado: tus datos (la nube del administrador) y las fichas de los asociados
function _fichasEstadoHTML(total){
  const E=FICHAS_ESTADO, fila=(et,val,col)=>`<div style="display:flex;flex-wrap:wrap;gap:2px 10px;padding:6px 0;border-bottom:1px solid #EFEAE0"><span style="flex:1 1 9rem;min-width:0">${et}</span><span style="margin-left:auto;font-weight:700;color:${col}">${val}</span></div>`;
  const datosOk=SYNC_STATUS==="ok"||SYNC_STATUS==="saving";
  let h=`<div style="font-size:0.85rem;color:var(--dark);margin:0 0 10px">`;
  h+=fila("Tus datos",datosOk?"🟢 Guardados en la nube":"🟠 Solo en este aparato","#1B4332");
  h+=fila("Fichas de asociados",E.pendFichas?`🟢 ${Math.max(0,total-E.pendFichas)} al día`:`🟢 ${total} al día`,"#1B4332");
  if(E.pendientes){
    h+=fila("Pendientes",`🟠 ${E.pendFichas?E.pendFichas+" ficha"+(E.pendFichas>1?"s":""):""}${E.pendFichas&&E.pendRetiradas?" · ":""}${E.pendRetiradas?E.pendRetiradas+" enlace"+(E.pendRetiradas>1?"s":"")+" por retirar":""}`,"#B45309");
    h+=fila("Próximo intento",E.error==="permisos"?"⛔ No se reintenta: faltan permisos":E.proximo?"Automático, a las "+new Date(E.proximo).toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"}):"Automático","#1B4332");
  }
  return h+`</div>`;
}
function appAsociadosGestionHTML(){
  const ab=MAS_SUB==="app", con=DATA.members.filter(m=>tieneFichaApp(m)&&m.codigoApp), sin=DATA.members.filter(m=>tieneFichaApp(m)&&!m.codigoApp);
  const est=appAsociadosActiva()?(FICHAS_ESTADO.error==="permisos"?`<span style="color:#A93C25">⛔ faltan reglas</span>`:`<span style="color:#1B7A3D">en marcha</span>`):`<span style="color:var(--muted)">en pruebas</span>`;
  let h=`<div class="mg-acc-head" onclick="nhMasIr('app')"><span>📱 App de asociados <span style="font-weight:600">· ${est}</span></span><span class="mg-acc-fl ir" aria-hidden="true"></span></div>`; // v47.13: pantalla propia
  if(!ab)return h;
  cargarInstalaciones();
  const ult=FICHAS_ESTADO.ultima?new Date(FICHAS_ESTADO.ultima).toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"}):null;
  h+=`<div style="background:#fff;border-radius:16px;padding:16px;margin:-4px 0 12px;border:1px solid var(--border)">
    <div style="font-size:13.5px;color:var(--dark);line-height:1.5;margin-bottom:10px">Cada persona tiene un <b>enlace con un código secreto</b>. Con él ve solo su ficha (y su grupo, si es responsable). Nadie más puede verla. <b>Nada se envía solo:</b> cada mensaje lo envías tú desde WhatsApp.</div>
    <div style="display:flex;gap:8px;margin-bottom:10px;font-size:13.5px"><div style="flex:1;background:#EEF7F1;border-radius:10px;padding:8px 10px"><b style="font-size:18px">${con.length}</b><br>con código</div><div style="flex:1;background:${sin.length?"#FFF4E5":"#F5F0EB"};border-radius:10px;padding:8px 10px"><b style="font-size:18px">${sin.length}</b><br>sin código</div><div style="flex:1;background:#D8F3DC;border-radius:10px;padding:8px 10px"><b style="font-size:18px">${APP_INST?con.filter(_instDe).length:"…"}</b><br>instalada${APP_INST?`<div style="font-size:12px;margin-top:2px">${con.filter(m=>_instDe(m)&&_instDe(m).so==="ios").length} iPhone · ${con.filter(m=>_instDe(m)&&_instDe(m).so==="android").length} Android</div>`:""}</div></div>
    ${APP_INST&&con.length?(()=>{ const n={}; con.forEach(m=>{ const k=_appEstado(m).k; n[k]=(n[k]||0)+1; });
      const f=(k,t)=>`<span style="flex:1 1 8rem;background:#F5F0EB;border-radius:10px;padding:6px 9px"><b style="font-size:16px">${n[k]||0}</b> ${t}</span>`;
      return `<div style="display:flex;flex-wrap:wrap;gap:6px;font-size:13px;margin:-2px 0 10px">${f("sin","sin enviar")}${f("preparado","mensaje preparado")}${f("persona","en persona")}${f("abrio","abrieron, sin icono")}${f("icono","con el icono")}</div>`; })():""}
    ${APP_INST?`<div style="font-size:13.5px;color:var(--dark);margin:-2px 0 10px">👀 <b>${con.filter(m=>{const u=_abrioDe(m);return u&&_abrioDias(u)<=30;}).length}</b> la abrieron en los últimos 30 días</div>`:""}
    ${sin.length?`<button class="backup-btn" style="background:#1B4332;color:#fff" onclick="crearCodigosApp()">🔑 Crear los códigos que faltan (${sin.length})</button>`:""}
    ${con.length?`<button class="backup-btn" style="background:#2D6A4F;color:#fff" onclick="subirFichasAhora()">☁️ Subir todas las fichas ahora</button>`:""}
    <div style="font-size:12.5px;color:var(--muted);line-height:1.45;margin:2px 0 8px">${appAsociadosActiva()?"Se actualizan solas cada vez que guardas algo.":"Cuando las subas la primera vez, se actualizarán solas cada vez que guardes algo."}${ult?` Última subida: ${ult}${FICHAS_ESTADO.escritas?` (${FICHAS_ESTADO.escritas} fichas)`:" (sin cambios)"}.`:""}${FICHAS_ESTADO.error==="permisos"?` <b style="color:#A93C25">Firebase no deja guardarlas: faltan las reglas nuevas.</b>`:""}</div>
    ${appAsociadosActiva()&&FICHAS_ESTADO.ultima?_fichasEstadoHTML(con.length):""}
    ${appAsociadosActiva()?`<button style="width:100%;padding:8px;border:none;background:transparent;color:var(--muted);font-size:13px;text-decoration:underline;cursor:pointer" onclick="pausarFichasApp()">Dejar de actualizarlas solas</button>`:""}
    ${con.length&&appAsociadosActiva()?`<div style="font-size:14px;font-weight:800;color:var(--dark);margin:12px 0 6px">Para que la tengan en su móvil</div>
    <button class="backup-btn" style="background:#15803D;color:#fff" onclick="abrirColaApp()">💬 Enviar la app por WhatsApp, uno a uno (${_appColaLista("sin").length} sin enviar)</button>
    ${APP_INST&&_appColaLista("noinst").length?`<button class="backup-btn" style="background:#fff;color:#1B4332;border:2px solid #1B4332" onclick="abrirColaApp('noinst')">📲 Reenviar a los que aún no la han instalado (${_appColaLista("noinst").length})</button>`:""}
    <button class="backup-btn" style="background:#fff;color:#1B4332;border:1.5px solid #1B4332" onclick="document.getElementById('tel-vcf').click()">📇 Cargar teléfonos desde mis contactos (${DATA.members.filter(m=>tieneFichaApp(m)&&!_telWA(m.phone)).length} sin teléfono)</button>
    <input id="tel-vcf" type="file" accept=".vcf,text/vcard,text/x-vcard" style="display:none" onchange="telCargarVcf(this)">
    <button class="backup-btn" style="background:#fff;color:#1B4332;border:1.5px solid #1B4332" onclick="imprimirTarjetasApp()">🖨️ Imprimir las tarjetas con QR (${con.length})</button>`:""}`;
  if(con.length){
    // v47.13: en su pantalla, «Enlaces por persona» va abierto y con buscador
    h+=`<div class="mas-sub-tit">👥 Enlaces por persona</div>
      <input id="app-search" type="search" placeholder="Buscar por nombre…" value="${escH(_BUSCA.app||"")}" oninput="_BUSCA.app=this.value;filtrarEnVivo(this.value,'#mg-app-lista')" class="mas-sub-busca"><div id="mg-app-lista">`;
    { // v47.33: «Necesitan ayuda» = abrieron el enlace sin poner el icono, o les preparaste el mensaje y aún no lo abrieron
      const ayuda=m=>{ const k=_appEstado(m).k; return k==="abrio"||k==="preparado"; }, nAy=APP_INST?con.filter(ayuda).length:0;
      if(APP_INST&&(nAy||_APP_AYUDA))h+=`<div style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px"><button class="app-filtro" aria-pressed="${!_APP_AYUDA}" onclick="_APP_AYUDA=false;render()" style="flex:1 1 7rem;min-height:40px;border-radius:10px;font-size:13.5px;font-weight:700;cursor:pointer;border:1.5px solid #2D6A4F;${_APP_AYUDA?"background:#fff;color:#1B4332":"background:#1B4332;color:#fff"}">Todos (${con.length})</button><button class="app-filtro" aria-pressed="${_APP_AYUDA}" onclick="_APP_AYUDA=true;render()" style="flex:1 1 7rem;min-height:40px;border-radius:10px;font-size:13.5px;font-weight:700;cursor:pointer;border:1.5px solid #8A4F12;${_APP_AYUDA?"background:#8A4F12;color:#fff":"background:#fff;color:#8A4F12"}">🆘 Necesitan ayuda (${nAy})</button></div>`;
      if(_APP_AYUDA&&APP_INST&&!nAy)h+=`<div style="font-size:13.5px;color:var(--muted);padding:8px 0">Ahora nadie necesita ayuda.</div>`;
    const env=_appEnviados(); con.slice().sort((a,b)=>a.name.localeCompare(b.name,"es")).filter(m=>!_APP_AYUDA||!APP_INST||ayuda(m)).forEach(m=>{
      const bt=(fn,txt,st)=>`<button onclick="${fn}" style="flex:1;padding:8px 4px;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;${st}">${txt}</button>`;
      h+=`<div data-nombre="${escH((m.name||"").toLowerCase())}" style="padding:10px 0;border-bottom:1px solid #EFEAE0"><div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;margin-bottom:6px"><span style="flex:1 1 10rem;min-width:0;font-size:15px;font-weight:700">${escH(m.name)}${_instDe(m)&&_abrioDe(m)?`<span style="display:block;font-size:12px;font-weight:600;color:var(--muted)">abrió el ${_abrioTxt(_abrioDe(m))}</span>`:""}</span>${(st=>`<span class="app-estado" data-estado="${st.k}" style="font-size:12px;font-weight:800;color:${st.c};background:${st.b};border-radius:8px;padding:1px 7px;margin-left:auto">${escH(st.t)}</span>`)(_appEstado(m))}</div>
        <div style="display:flex;gap:6px">${bt(`abrirAppDe('${esc(m.id)}')`,"👁️ Abrir","border:1.5px solid #2D6A4F;background:#fff;color:#1B4332")}${bt(`abrirTarjetaApp('${esc(m.id)}')`,"📸 Tarjeta QR","border:1.5px solid #2D6A4F;background:#fff;color:#1B4332")}${bt(`appEnviarA('${esc(m.id)}')`,"💬 Enviar","border:1.5px solid #15803D;background:#15803D;color:#fff")}</div>
        <div style="display:flex;gap:14px;margin-top:6px;font-size:12.5px"><button onclick="copiarEnlaceApp('${esc(m.id)}')" style="border:none;background:none;padding:2px 0;color:var(--muted);text-decoration:underline;cursor:pointer">Copiar enlace</button>
        <button onclick="cambiarCodigoApp('${esc(m.id)}')" style="border:none;background:none;padding:2px 0;color:${_codArmado===m.id?"#fff":"#A63A20"};${_codArmado===m.id?"background:#C0492C;border-radius:6px;padding:2px 8px;":"text-decoration:underline;"}cursor:pointer">${_codArmado===m.id?"¿Seguro? El enlace anterior dejará de funcionar":"Código nuevo"}</button></div></div>`;
    }); h+=`</div>`; }
  }
  h+=`</div>`;
  return h;
}
// ══ v45.52 · PETICIONES DESDE LA APP (llegan a Ayudas → Solicitudes) ═══════════════════════════
async function cargarPeticiones(forzar){
  if(!_fichasNubeOk()||!window._fbReady||!window._fbFichas)return;
  if(!forzar&&Date.now()-PETICIONES_TS<60000)return;
  PETICIONES_TS=Date.now();
  try{ const l=await window._fbFichas.peticiones(); if(Array.isArray(l)){ const antes=JSON.stringify(PETICIONES); PETICIONES=l.sort((a,b)=>(a.creada||0)-(b.creada||0)); if(antes!==JSON.stringify(PETICIONES)&&(TAB==="ayudas"||TAB==="inicio"||TAB==="manage")&&!MODAL)render(); } }
  catch(e){ console.warn("[NH] No se pudieron leer las peticiones:",e); }
}
function _petPersona(p){ return p&&p.c?DATA.members.find(m=>m.codigoApp===p.c)||null:null; }
function peticionesAppHTML(){
  const l=(PETICIONES||[]).filter(p=>!["autorizado","aporte","perm","solicitud"].includes(p.tipo)); if(!l.length)return ""; // v46.45: las de persona de confianza van en Inicio · v46.52: y las de las dos llaves
  let h=`<div class="mes-card" style="border:2px solid #2D6A4F"><div class="mes-title" style="margin-bottom:6px">📱 Pedidas desde la app <span style="font-size:12px;font-weight:800;padding:3px 9px;border-radius:20px;background:#E3F1E7;color:#1B7A3D;vertical-align:middle">${l.length}</span></div>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px;line-height:1.4">Al apuntarla pasa a Solicitudes, como si la hubieras escrito tú.</div>`;
  l.forEach(p=>{ const m=_petPersona(p), ok=!!m;
    const f=p.creada?new Date(p.creada).toLocaleDateString("es-ES",{day:"2-digit",month:"2-digit"}):"";
    const mesP=p.mes&&/^\d{4}-\d{2}$/.test(p.mes)?MONTHS_FULL[parseInt(p.mes.slice(5))-1].toLowerCase():"";
    h+=`<div style="padding:10px 0;border-top:1px solid #EFEAE0">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="font-size:15px">${ok?escH(m.name):"Enlace sin persona"}</b><b style="font-size:16px;white-space:nowrap">${fmtEur(+p.capital||0)} €</b></div>
      <div style="font-size:13px;color:var(--muted);margin-top:2px">${+p.cuotas||"?"} ${+p.cuotas===1?"cuota":"cuotas"}${mesP?` · para ${mesP}`:""}${f?` · pedida el ${f}`:""}${p.perm?` · <span style="color:#8A4F12">necesita permanencia de ${p.perm==="0"?"indefinida":escH(p.perm)+" meses"}</span>`:""}</div>
      ${p.nota?`<div style="font-size:13.5px;margin-top:4px;background:#F5F0EB;border-radius:8px;padding:6px 9px">«${escH(String(p.nota).slice(0,300))}»</div>`:""}
      <div style="display:flex;gap:8px;margin-top:8px">${ok?`<button onclick="peticionApuntar('${esc(p.id)}')" style="flex:1;padding:9px;border-radius:10px;border:none;background:#1B4332;color:#fff;font-size:13.5px;font-weight:800;cursor:pointer">📝 Apuntar en Solicitudes</button>`:""}
        <button onclick="peticionDescartar('${esc(p.id)}')" style="flex:${ok?"0 0 auto":"1"};padding:9px 12px;border-radius:10px;border:1.5px solid #C0492C;background:${_petArmada===p.id?"#C0492C":"#fff"};color:${_petArmada===p.id?"#fff":"#A63A20"};font-size:13.5px;font-weight:700;cursor:pointer">${_petArmada===p.id?"¿Descartar?":"Descartar"}</button></div>
    </div>`; });
  return h+`</div>`;
}
async function peticionApuntar(pid){
  const p=(PETICIONES||[]).find(x=>x.id===pid), m=_petPersona(p); if(!p||!m)return;
  const av=m.type==="tercero"?m.ref:m.referidoPor, gid=_grupoDe(m.id)||(av?_grupoDe(av):"")||null;
  const mes=p.mes&&/^\d{4}-\d{2}$/.test(p.mes)?p.mes:getMesKey(DATA.reportMonth,DATA.reportYear);
  _sols().push({id:"S"+Date.now()+Math.random().toString(36).slice(2,6),mid:m.id,nombre:m.name,capital:_r2(+p.capital),cuotas:parseInt(p.cuotas)||1,fecha:_hoyDMA(),...(p.creada?{pedida:new Date(p.creada).toLocaleDateString("es-ES",{day:"2-digit",month:"2-digit",year:"numeric"})}:{}),estado:"pendiente",avalId:av||null,grupoGid:gid,mes,origen:"app",...(p.nota?{nota:String(p.nota).slice(0,300)}:{})});
  PETICIONES=(PETICIONES||[]).filter(x=>x.id!==pid); save(); render(); toast("Apuntada en Solicitudes ✓");
  try{ await window._fbFichas.borrarPeticion(pid); }catch(e){ console.warn("[NH] La petición se apuntó pero no se pudo quitar de la nube:",e); }
}
async function peticionDescartar(pid){
  if(_petArmada!==pid){ _petArmada=pid; render(); setTimeout(()=>{ if(_petArmada===pid){ _petArmada=null; render(); } },4000); return; }
  _petArmada=null;
  try{ await window._fbFichas.borrarPeticion(pid); PETICIONES=(PETICIONES||[]).filter(x=>x.id!==pid); toast("Descartada"); }catch(e){ toast("No se pudo descartar: revisa la conexión"); }
  render();
}

// ══ v46.45 · PERSONA DE CONFIANZA (Maestro v18.69 · SA-11) ════════════════════════════════════
// m.autorizado = {nombre, desde:"AAAA-MM-DD"}: la persona que el asociado eligió para cobrar su salida si él no puede venir.
// Puede no ser asociado, por eso se guarda el NOMBRE (no un id). Sin número de documento: el DNI se comprueba en persona
// al pagar y el recibo es en papel. m.autorizadoUlt = {nombre, estado:"aprobada"|"rechazada", ts}: la última decisión,
// para que la app del asociado sepa que su petición ya se resolvió. Lo pide el asociado desde su app
// (peticiones/{código_ms} con tipo "autorizado") o se lo dice al coordinador, que lo anota en la ficha.
// Mientras no se aprueba, sigue valiendo la persona anterior.
let _autArmada=null;
function _hoyISO(){ const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function _fechaISOaDMA(s){ return /^\d{4}-\d{2}-\d{2}$/.test(s||"")?s.slice(8,10)+"/"+s.slice(5,7)+"/"+s.slice(0,4):""; }
function autorizadoPeticiones(){ return (PETICIONES||[]).filter(p=>p.tipo==="autorizado"); }
function autorizadoPendienteDe(m){ return m&&m.codigoApp?autorizadoPeticiones().filter(p=>p.c===m.codigoApp).pop()||null:null; }
function autorizadoPeticionesHTML(){
  const l=autorizadoPeticiones(); if(!l.length)return "";
  let h=`<div class="mes-card" style="border:2px solid #2D6A4F"><div class="mes-title" style="margin-bottom:6px">🤝 Persona autorizada <span style="font-size:12px;font-weight:800;padding:3px 9px;border-radius:20px;background:#E3F1E7;color:#1B7A3D;vertical-align:middle">${l.length} por aprobar</span></div>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px;line-height:1.4">Pedidas desde la app. Hasta que apruebes el cambio sigue valiendo la persona anterior (SA-11).</div>`;
  l.forEach(p=>{ const m=_petPersona(p), ok=!!m, ant=ok&&m.autorizado?m.autorizado.nombre:"";
    const f=p.creada?new Date(p.creada).toLocaleDateString("es-ES",{day:"2-digit",month:"2-digit"}):"";
    const armA=_autArmada===p.id+"|a", armR=_autArmada===p.id+"|r";
    h+=`<div style="padding:10px 0;border-top:1px solid #EFEAE0">
      <div style="font-size:15px"><b>${ok?escH(m.name):"Enlace sin persona"}</b> ${ant?"quiere cambiarla por":"quiere elegir a"}</div>
      <div style="font-size:16px;font-weight:800;margin-top:3px">${escH(String(p.nombre||"").slice(0,80))}</div>
      <div style="font-size:13px;color:var(--muted);margin-top:2px">${ant?`Ahora: ${escH(ant)}`:"Aún no tenía ninguna"}${f?` · pedida el ${f}`:""}</div>
      <div style="display:flex;gap:8px;margin-top:8px">${ok?`<button onclick="autorizadoAprobar('${esc(p.id)}')" style="flex:1;padding:9px;border-radius:10px;border:none;background:${armA?"#A64B19":"#1B4332"};color:#fff;font-size:13.5px;font-weight:800;cursor:pointer">${armA?"¿Aprobar? Toca otra vez":"✓ Aprobar"}</button>`:""}
        <button onclick="autorizadoRechazar('${esc(p.id)}')" style="flex:${ok?"0 0 auto":"1"};padding:9px 12px;border-radius:10px;border:1.5px solid #C0492C;background:${armR?"#C0492C":"#fff"};color:${armR?"#fff":"#A63A20"};font-size:13.5px;font-weight:700;cursor:pointer">${armR?"¿Seguro?":"Rechazar"}</button></div>
    </div>`; });
  return h+`</div>`;
}
function _autArmar(k){ if(_autArmada===k)return false; _autArmada=k; render(); setTimeout(()=>{ if(_autArmada===k){ _autArmada=null; render(); } },4000); return true; }
async function autorizadoAprobar(pid){
  const p=autorizadoPeticiones().find(x=>x.id===pid), m=_petPersona(p); if(!p||!m)return;
  if(_autArmar(pid+"|a"))return; _autArmada=null;
  const nombre=nombreBonito(String(p.nombre||"").slice(0,80)); if(!nombre)return;
  m.autorizado={nombre,desde:_hoyISO()}; m.autorizadoUlt={nombre,estado:"aprobada",ts:Date.now()};
  PETICIONES=(PETICIONES||[]).filter(x=>x.id!==pid); save(); render(); toast("Persona autorizada de "+m.name.split(" ")[0]+": "+nombre+" ✓",4000);
  try{ await window._fbFichas.borrarPeticion(pid); }catch(e){ console.warn("[NH] Aprobada, pero la petición no se pudo quitar de la nube:",e); }
}
async function autorizadoRechazar(pid){
  const p=autorizadoPeticiones().find(x=>x.id===pid), m=_petPersona(p); if(!p)return;
  if(_autArmar(pid+"|r"))return; _autArmada=null;
  try{ await window._fbFichas.borrarPeticion(pid); }catch(e){ toast("No se pudo rechazar: revisa la conexión"); render(); return; }
  PETICIONES=(PETICIONES||[]).filter(x=>x.id!==pid);
  if(m){ m.autorizadoUlt={nombre:nombreBonito(String(p.nombre||"").slice(0,80)),estado:"rechazada",ts:Date.now()}; save(); }
  render(); toast("Rechazada. Sigue valiendo la persona anterior");
}
// ══ v46.55 · CAMBIAR O ANULAR UNA SOLICITUD DESDE LA APP (Maestro v18.80 · AY-9) ══════════════════════════════════
// El asociado lo pide desde la tarjeta «Tu solicitud de ayuda» (peticiones/{código_ms}, tipo "solicitud": sid, accion
// "cambiar" con capital y cuotas, o "anular"). Llega a Ayudas; nada cambia hasta que el coordinador aplica.
// so.camUlt = {accion, estado:"aprobada"|"rechazada", ts}: la última decisión, para la tarjeta del asociado.
let _solCamArmada=null;
function solCambiosPeticiones(){ return (PETICIONES||[]).filter(p=>p.tipo==="solicitud"); }
function _solDePeticion(p){ const m=_petPersona(p); const so=m&&(DATA.solicitudes||[]).find(x=>x.id===p.sid&&x.mid===m.id); return {m,so}; } // solo si la solicitud es de quien lo pide
// El cambio pedido tiene que cumplir las reglas de siempre (AY-1, AY-5, AY-10…): validarApoyo, como al apuntarla u otorgarla
function _solCambioBloqueo(p,m){ if(p.accion!=="cambiar"||!m)return "";
  const cap=Math.round(+p.capital||0), n=parseInt(p.cuotas)||0;
  if(cap<REGLAS.AYUDA_MIN||cap>REGLAS.AYUDA_MAX||n<1||n>REGLAS.CUOTAS_MAX)return "Importe o cuotas no válidos";
  const cur=_idxMes(DATA.reportMonth,DATA.reportYear), ini={m:MONTHS[(cur+1)%12],y:Math.floor((cur+1)/12)}, c=_condicionActual(m);
  const {so}=_solDePeticion(p);
  const v=validarApoyo(m,cap,n,c.tipo,c.ciclo,ini,undefined,so&&so.fecha,so?{sid:so.id}:undefined); /* v46.65: la solicitud que cambia no cuenta */ return v.bloqueo?String(v.bloqueo).replace(/<[^>]+>/g,""):""; }
function solCambiosHTML(){
  const l=solCambiosPeticiones(); if(!l.length)return "";
  let h=`<div class="mes-card" style="border:2px solid #2D6A4F"><div class="mes-title" style="margin-bottom:6px">📝 Cambios pedidos en solicitudes <span style="font-size:12px;font-weight:800;padding:3px 9px;border-radius:20px;background:#E3F1E7;color:#1B7A3D;vertical-align:middle">${l.length}</span></div>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px;line-height:1.4">Pedidos desde la app. Hasta que lo apliques, la solicitud sigue igual.</div>`;
  l.forEach(p=>{ const {m,so}=_solDePeticion(p), bloq=so&&so.estado==="pendiente"?_solCambioBloqueo(p,m):"", vale=!!(so&&so.estado==="pendiente"&&!bloq);
    const f=p.creada?new Date(p.creada).toLocaleDateString("es-ES",{day:"2-digit",month:"2-digit"}):"";
    const armA=_solCamArmada===p.id+"|a", armR=_solCamArmada===p.id+"|r";
    const que=p.accion==="anular"?"quiere <b>anular</b> su solicitud":`quiere cambiarla a <b>${fmtEur(+p.capital||0)} € en ${+p.cuotas||"?"} ${+p.cuotas===1?"cuota":"cuotas"}</b>`;
    h+=`<div style="padding:10px 0;border-top:1px solid #EFEAE0">
      <div style="font-size:15px"><b>${m?escH(m.name):"Enlace sin persona"}</b> ${que}</div>
      <div style="font-size:13px;color:var(--muted);margin-top:2px">${so?`Ahora: ${fmtEur(so.capital)} € en ${so.cuotas} ${so.cuotas===1?"cuota":"cuotas"}`:"La solicitud ya no está"}${so&&so.estado!=="pendiente"?` · ya está ${so.estado==="otorgada"?"otorgada":"no otorgada"}`:""}${f?` · pedido el ${f}`:""}</div>
      ${bloq?`<div style="font-size:13px;color:#8A4F12;margin-top:4px">⚠️ No se puede aplicar: ${escH(bloq)}</div>`:""}
      <div style="display:flex;gap:8px;margin-top:8px">${vale?`<button onclick="solCambioAplicar('${esc(p.id)}')" style="flex:1;padding:9px;border-radius:10px;border:none;background:${armA?"#A64B19":"#1B4332"};color:#fff;font-size:13.5px;font-weight:800;cursor:pointer">${armA?"¿Seguro? Toca otra vez":(p.accion==="anular"?"✓ Anularla":"✓ Aplicar el cambio")}</button>`:""}
        <button onclick="solCambioRechazar('${esc(p.id)}')" style="flex:${vale?"0 0 auto":"1"};padding:9px 12px;border-radius:10px;border:1.5px solid #C0492C;background:${armR?"#C0492C":"#fff"};color:${armR?"#fff":"#A63A20"};font-size:13.5px;font-weight:700;cursor:pointer">${armR?"¿Seguro?":(vale?"✕ No":"✕ Quitar")}</button></div>
    </div>`; });
  return h+`</div>`;
}
function _solCamArmar(k){ if(_solCamArmada===k)return false; _solCamArmada=k; render(); setTimeout(()=>{ if(_solCamArmada===k){ _solCamArmada=null; render(); } },4000); return true; }
async function solCambioAplicar(pid){
  const p=solCambiosPeticiones().find(x=>x.id===pid); if(!p)return; const {m,so}=_solDePeticion(p);
  if(!so||so.estado!=="pendiente"){ toast("Esa solicitud ya no está pendiente",4000); return; }
  { const b=_solCambioBloqueo(p,m); if(b){ toast("⛔ "+b,6000); return; } }
  if(_solCamArmar(pid+"|a"))return; _solCamArmada=null;
  UNDO_SNAPSHOT=JSON.stringify(DATA);
  if(p.accion==="anular"){ so.estado="no"; so.anulada=true; }
  else { so.capital=Math.round(+p.capital); so.cuotas=parseInt(p.cuotas); }
  so.camUlt={accion:p.accion,estado:"aprobada",ts:Date.now()};
  PETICIONES=(PETICIONES||[]).filter(x=>x.id!==pid); save(); render();
  _avisoDeshacer(`${m.name.split(" ")[0]}: ${p.accion==="anular"?"solicitud anulada":`solicitud cambiada a ${fmtEur(so.capital)} € en ${so.cuotas} cuotas`}`);
  try{ await window._fbFichas.borrarPeticion(pid); }catch(e){ console.warn("[NH] Hecho, pero la petición no se pudo quitar de la nube:",e); }
}
async function solCambioRechazar(pid){
  const p=solCambiosPeticiones().find(x=>x.id===pid); if(!p)return; const {so}=_solDePeticion(p);
  if(_solCamArmar(pid+"|r"))return; _solCamArmada=null;
  try{ await window._fbFichas.borrarPeticion(pid); }catch(e){ toast("No se pudo: revisa la conexión"); render(); return; }
  PETICIONES=(PETICIONES||[]).filter(x=>x.id!==pid);
  if(so&&so.estado==="pendiente"){ so.camUlt={accion:p.accion,estado:"rechazada",ts:Date.now()}; save(); }
  render(); toast("Hecho. La solicitud sigue igual");
}
// ══ v46.52 · LAS DOS LLAVES (Maestro v18.75 · AY-10, AP-4, PE-3) ═══════════════════════════════════
// Desde su app, el asociado pide subir o bajar su aporte habitual (peticiones/{código_ms} con tipo "aporte" y aporte 50–200)
// o pasar a 24 o 36 meses (tipo "perm", perm "24"/"36"). Llegan aquí, a Inicio; nada cambia hasta que el coordinador
// aprueba. m.cambioUlt = {tipo, valor, estado:"aprobada"|"rechazada", ts}: la última decisión, para la app del asociado.
let _camArmada=null;
function cambiosPeticiones(){ return (PETICIONES||[]).filter(p=>p.tipo==="aporte"||p.tipo==="perm"); }
function _camBloqueo(p,m){ // por qué no se puede aprobar (o "" si se puede)
  if(!m)return "Enlace sin persona";
  if(p.tipo==="aporte"){ const v=parseInt(p.aporte);
    if(!REGLAS.APORTE_OPCIONES.includes(v))return "Importe no válido";
    if(v<REGLAS.APORTE_ALTO&&v<aporteHabitualDe(m)&&ayudasConCompromiso(m).length)return `Devuelve una ayuda recibida gracias a su aporte de ${REGLAS.APORTE_ALTO} €: no puede bajarlo hasta la última cuota (AY-10)`;
    return ""; }
  const c=parseInt(p.perm);
  if(m.ciclo===0)return "Ya tiene la permanencia indefinida";
  if(!(c===24||c===36))return "Permanencia no válida";
  if(m.ciclo!=null&&c<=m.ciclo)return `Ya tiene ${m.ciclo} meses (la permanencia no baja, PE-3)`;
  return "";
}
function _camTxt(p,m){ if(p.tipo==="aporte"){ const v=parseInt(p.aporte), h=m?aporteHabitualDe(m):null;
    return {t:(h!=null&&v<h?"quiere bajar su aporte a ":"quiere subir su aporte a ")+v+" € al mes",ahora:h!=null?`Ahora: ${h} €${m&&!m.aporte?" (sin anotar)":""}`:""}; }
  return {t:"quiere pasar a "+parseInt(p.perm)+" meses de permanencia",ahora:m?`Ahora: ${m.ciclo===0?"indefinida":(m.ciclo!=null?m.ciclo+" meses":"sin permanencia")}`:""}; }
function cambiosPeticionesHTML(){
  const l=cambiosPeticiones(); if(!l.length)return "";
  let h=`<div class="mes-card" style="border:2px solid #2D6A4F"><div class="mes-title" style="margin-bottom:6px">Permanencia y aporte · cambios pedidos <span style="font-size:12px;font-weight:800;padding:3px 9px;border-radius:20px;background:#E3F1E7;color:#1B7A3D;vertical-align:middle">${l.length}</span></div>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px;line-height:1.4">Pedidos desde la app. Hasta que lo apruebes sigue valiendo lo anterior (AP-4, PE-3).</div>`;
  l.forEach(p=>{ const m=_petPersona(p), b=_camBloqueo(p,m), x=_camTxt(p,m);
    const f=p.creada?new Date(p.creada).toLocaleDateString("es-ES",{day:"2-digit",month:"2-digit"}):"";
    const armA=_camArmada===p.id+"|a", armR=_camArmada===p.id+"|r";
    h+=`<div style="padding:10px 0;border-top:1px solid #EFEAE0">
      <div style="font-size:15px"><b>${m?escH(m.name):"Enlace sin persona"}</b> ${escH(x.t)}</div>
      <div style="font-size:13px;color:var(--muted);margin-top:2px">${escH(x.ahora)}${f?` · pedido el ${f}`:""}</div>
      ${b&&m?`<div style="font-size:13px;color:#8A4F12;margin-top:4px">⚠️ ${escH(b)}</div>`:""}
      <div style="display:flex;gap:8px;margin-top:8px">${!b?`<button onclick="cambioAprobar('${esc(p.id)}')" style="flex:1;padding:9px;border-radius:10px;border:none;background:${armA?"#A64B19":"#1B4332"};color:#fff;font-size:13.5px;font-weight:800;cursor:pointer">${armA?"¿Seguro? Toca otra vez":"✓ Aprobar"}</button>`:""}
        <button onclick="cambioRechazar('${esc(p.id)}')" style="flex:${!b?"0 0 auto":"1"};padding:9px 12px;border-radius:10px;border:1.5px solid #C0492C;background:${armR?"#C0492C":"#fff"};color:${armR?"#fff":"#A63A20"};font-size:13.5px;font-weight:700;cursor:pointer">${armR?"¿Seguro?":"✕ No aprobar"}</button></div>
    </div>`; });
  return h+`</div>`;
}
function _camArmar(k){ if(_camArmada===k)return false; _camArmada=k; render(); setTimeout(()=>{ if(_camArmada===k){ _camArmada=null; render(); } },4000); return true; }
async function cambioAprobar(pid){
  const p=cambiosPeticiones().find(x=>x.id===pid), m=_petPersona(p); if(!p||!m)return;
  const b=_camBloqueo(p,m); if(b){ toast("⛔ "+b,5000); return; }
  if(_camArmar(pid+"|a"))return; _camArmada=null;
  UNDO_SNAPSHOT=JSON.stringify(DATA);
  let msg;
  if(p.tipo==="aporte"){ const v=parseInt(p.aporte); fijarAportesPagados(m,v); m.aporte=v; m.cambioUlt={tipo:"aporte",valor:v,estado:"aprobada",ts:Date.now()}; msg=`Aporte habitual de ${m.name.split(" ")[0]}: ${v} € ✓`; }
  else { const c=parseInt(p.perm); m.ciclo=c; m.cambioUlt={tipo:"perm",valor:c,estado:"aprobada",ts:Date.now()}; msg=`Permanencia de ${m.name.split(" ")[0]}: ${c} meses ✓`; }
  PETICIONES=(PETICIONES||[]).filter(x=>x.id!==pid); save(); render(); _avisoDeshacer(msg);
  try{ await window._fbFichas.borrarPeticion(pid); }catch(e){ console.warn("[NH] Aprobado, pero la petición no se pudo quitar de la nube:",e); }
}
async function cambioRechazar(pid){
  const p=cambiosPeticiones().find(x=>x.id===pid), m=_petPersona(p); if(!p)return;
  if(_camArmar(pid+"|r"))return; _camArmada=null;
  try{ await window._fbFichas.borrarPeticion(pid); }catch(e){ toast("No se pudo: revisa la conexión"); render(); return; }
  PETICIONES=(PETICIONES||[]).filter(x=>x.id!==pid);
  if(m){ m.cambioUlt={tipo:p.tipo,valor:p.tipo==="aporte"?parseInt(p.aporte):parseInt(p.perm),estado:"rechazada",ts:Date.now()}; save(); }
  render(); toast("No aprobado. Sigue valiendo lo anterior");
}
// ══ v46.83 · MI PERMANENCIA · PETICIONES (Maestro v19.09 · GE-9, PE-3, PE-8, SA-1, SA-6, SA-10) ══════════════════════════════
// Desde «Mi permanencia», el asociado pide ampliar (perm2), pausar (pausa) o terminar (salida). Cada una es un documento con
// nombre fijo peticiones/<código>_<tipo> (una pendiente de cada tipo). Llegan aquí, a Inicio, con su fecha de envío. Nada
// cambia hasta que el coordinador confirma; «Terminar» nunca se aplica sola: «Confirmar» abre la ventana de salida de siempre
// (con el aviso de la fecha de envío, SA-6 y SA-10) y la petición se cierra al anotarla. Al rechazar, motivo corto opcional.
// m.petUlt[tipo] = {estado:"confirmada"|"rechazada", ts, enviada, detalle, motivo?}: la respuesta, para su app.
let _permArmada=null, PERM_MOTIVO={};
const PERM_TIPOS=["perm2","pausa","salida"];
function permPeticiones(){ return (PETICIONES||[]).filter(p=>PERM_TIPOS.includes(p.tipo)); }
function _permFecha(ts){ return ts?new Date(ts).toLocaleDateString("es-ES",{day:"2-digit",month:"2-digit",year:"numeric"}):""; }
function _permDetalle(p){
  if(p.tipo==="perm2")return "Ampliar a "+parseInt(p.perm)+" meses";
  if(p.tipo==="pausa"){ const d=_pausaDesdeIdx(p), n=parseInt(p.meses); return `Pausa de ${n} ${n===1?"mes":"meses"} (${n===1?_txtIdx(d):_mesSolo(d)+" – "+_txtIdx(d+n-1)})`; }
  return "Terminar mi permanencia";
}
function _pausaDesdeIdx(p){ const [y,mm]=String(p.desde||"").split("-").map(Number); return y*12+mm-1; }
function _permBloqueo(p,m){ // por qué no se puede confirmar ahora (o "")
  if(!m)return "Enlace sin persona";
  if(m.baja)return "Ya tiene una salida anotada";
  if(p.tipo==="perm2")return _camBloqueo({tipo:"perm",perm:p.perm},m);
  if(p.tipo==="pausa"){ const r=pausaPosible(m,_pausaDesdeIdx(p)); return r.ok?"":r.motivo; }
  return motivoBloqueoBaja(m)||"";
}
function permPeticionesHTML(){
  const l=permPeticiones(); if(!l.length)return "";
  const tag=t=>`<span style="font-size:11px;font-weight:800;padding:2px 7px;border-radius:8px;background:#EEE;color:#444;margin-right:4px">${t}</span>`;
  let h=`<div class="mes-card" style="border:2px solid #2D6A4F"><div class="mes-title" style="margin-bottom:6px">Mi permanencia · peticiones <span style="font-size:12px;font-weight:800;padding:3px 9px;border-radius:20px;background:#E3F1E7;color:#1B7A3D;vertical-align:middle">${l.length}</span></div>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px;line-height:1.4">Pedidas desde la app de asociados. Hasta que confirmes, sigue valiendo lo anterior (GE-9).</div>`;
  l.forEach(p=>{ const m=_petPersona(p), b=_permBloqueo(p,m), f=_permFecha(p.creada), nom=m?escH(m.name):"Enlace sin persona";
    const armA=_permArmada===p.id+"|a", armR=_permArmada===p.id+"|r";
    let tit="", sub=[], avisos=[];
    if(p.tipo==="perm2"){ const d=m?ampliarDatos(m):null;
      tit=`${tag("AMPLIAR")}<b>${nom}</b> pide pasar de ${m&&m.ciclo!=null?m.ciclo:"?"} a ${parseInt(p.perm)} meses`;
      if(d)sub.push(`último aporte ${_txtIdx(d.finAntes)} → ${_txtIdx(d.finNuevo)}`,`máximo de ayuda ${fmtEur(d.maxAntes)} → ${fmtEur(d.maxNuevo)} €`); }
    else if(p.tipo==="pausa"){ const d=_pausaDesdeIdx(p), n=parseInt(p.meses), fin=m?finPermanenciaIdx(m):null;
      tit=`${tag("PAUSA")}<b>${nom}</b> pide pausar ${n} ${n===1?"mes":"meses"} (${n===1?_txtIdx(d):_mesSolo(d)+" – "+_txtIdx(d+n-1)})`;
      sub.push(`vuelve en ${_txtIdx(d+n)}`); if(fin!=null)sub.push(`su permanencia termina ${_txtIdx(fin)} → ${_txtIdx(fin+n)}`); }
    else { const t=m?terminarDatos(m,p.creada):null, dia=p.creada?new Date(p.creada).getDate():null;
      tit=`${tag("TERMINAR")}<b>${nom}</b> pide terminar su permanencia`;
      avisos.push(`<div style="font-size:13.5px;font-weight:800;color:#1B4332;background:#EAF2EE;border-radius:9px;padding:7px 9px;margin-top:6px">🗣️ Habla con ${m?escH(String(m.name).trim().split(" ")[0]):"el asociado"} antes de confirmar: ¿ampliar o pausar?</div>`);
      if(t){ sub.push(dia!=null?(dia<=REGLAS.AVISO_DIA_CORTE?`antes del día ${REGLAS.AVISO_DIA_CORTE+1}: aviso de ${_txtIdx(t.avisoIdx)}`:`desde el día ${REGLAS.AVISO_DIA_CORTE+1}: cuenta como aviso de ${_txtIdx(t.avisoIdx)}`):"",
          t.tipo==="fin"?`🏁 último mes de su permanencia (PE-5): cobra todo su beneficio`:t.tipo==="indefinida"?"sale de la indefinida (SA-2)":"salida anticipada (SA-2 a SA-4)",
          `último aporte ${_txtIdx(t.ultimoIdx)} · cobra del 5 al 10 de ${_txtIdx(t.pagoIdx)} · ≈ ${fmtEur(Math.max(0,t.cobra))} €`);
        if(t.ayuda.n>0)avisos.push(`<div style="font-size:13px;color:#8A4F12;margin-top:4px">⚠️ Tiene ayuda propia pendiente: ${fmtEur(t.ayuda.importe)} € (SA-10). Le corresponden ${fmtEur(t.corresponde)} €, se descuentan ${fmtEur(t.ayuda.importe)} € y cobra ${fmtEur(Math.max(0,t.cobra))} €.</div>`); } }
    h+=`<div style="padding:10px 0;border-top:1px solid #EFEAE0">
      <div style="font-size:15px;line-height:1.35">${tit}</div>
      <div style="font-size:13px;color:var(--muted);margin-top:2px;line-height:1.4">${["Pedido el "+f].concat(sub.filter(Boolean)).map(escH).join(" · ").replace(/🏁/g,"🏁")}</div>
      ${avisos.join("")}
      ${b&&m?`<div style="font-size:13px;color:${p.tipo==="salida"?"#A63A20":"#8A4F12"};margin-top:4px">${p.tipo==="salida"?"⛔":"⚠️"} ${escH(b)}</div>`:""}
      <input type="text" maxlength="120" placeholder="Motivo si no la apruebas (opcional, lo verá)" value="${escH(PERM_MOTIVO[p.id]||"")}" oninput="PERM_MOTIVO['${esc(p.id)}']=this.value" style="width:100%;box-sizing:border-box;margin-top:8px;padding:8px 10px;border-radius:9px;border:1.5px solid #E3DDD2;font-size:13.5px">
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${!b?`<button onclick="permConfirmar('${esc(p.id)}')" style="flex:1 1 140px;padding:9px;border-radius:10px;border:none;background:${armA?"#A64B19":"#1B4332"};color:#fff;font-size:13.5px;font-weight:800;cursor:pointer">${armA?"¿Seguro? Toca otra vez":p.tipo==="salida"?"✓ Confirmar… (ver la salida)":"✓ Confirmar"}</button>`:""}
        <button onclick="permRechazar('${esc(p.id)}')" style="flex:1 1 120px;padding:9px 12px;border-radius:10px;border:1.5px solid #C0492C;background:${armR?"#C0492C":"#fff"};color:${armR?"#fff":"#A63A20"};font-size:13.5px;font-weight:700;cursor:pointer">${armR?"¿Seguro? Toca otra vez":"✕ Rechazar"}</button></div>
    </div>`; });
  return h+`</div>`;
}
function _permArmar(k){ if(_permArmada===k)return false; _permArmada=k; render(); setTimeout(()=>{ if(_permArmada===k){ _permArmada=null; render(); } },4000); return true; }
function _permResp(m,p,estado,motivo){ if(!m)return; if(!m.petUlt||typeof m.petUlt!=="object")m.petUlt={};
  const r={estado,ts:Date.now(),enviada:p.creada||null,detalle:_permDetalle(p)}; if(motivo)r.motivo=String(motivo).trim().slice(0,120); m.petUlt[p.tipo]=r; }
async function _permQuitar(pid){ PETICIONES=(PETICIONES||[]).filter(x=>x.id!==pid); delete PERM_MOTIVO[pid];
  try{ await window._fbFichas.borrarPeticion(pid); }catch(e){ console.warn("[NH] Hecho, pero la petición no se pudo quitar de la nube:",e); } }
async function permConfirmar(pid){
  const p=permPeticiones().find(x=>x.id===pid), m=_petPersona(p); if(!p||!m)return;
  const b=_permBloqueo(p,m); if(b){ toast("⛔ "+b,5000); return; }
  if(p.tipo==="salida"){ // nunca sola: la ventana de salida de siempre, con el aviso de la fecha de envío; se cierra al anotarla
    const t=terminarDatos(m,p.creada); openModal('baja',{mid:m.id,bajaUltimoIdx:t.ultimoIdx,bajaAvisoIdx:t.avisoIdx,bajaStep:2,petSalida:pid,...(t.enPausa?{desdePausa:t.pausaId}:{})}); return; } // v47.24: en pausa, cobra al terminarla (PE-8)
  if(_permArmar(pid+"|a"))return; _permArmada=null;
  UNDO_SNAPSHOT=JSON.stringify(DATA); let msg;
  if(p.tipo==="perm2"){ const c=parseInt(p.perm); m.ciclo=c; msg=`Permanencia de ${m.name.split(" ")[0]}: ${c} meses ✓`; }
  else { const desde=_pausaDesdeIdx(p), meses=parseInt(p.meses), ay=ayudaPendienteDe(m);
    if(!Array.isArray(m.pausas))m.pausas=[];
    m.pausas.push({id:"p"+Date.now(),desde,meses,creada:_hoyDMA(),ayudaN:ay.n,ayudaImp:ay.cuotas,pedida:p.creada||null});
    msg=`⏸ Pausa de ${m.name.split(" ")[0]} anotada ✓`; }
  _permResp(m,p,"confirmada"); save(); render(); _avisoDeshacer(msg);
  await _permQuitar(pid); render();
}
// La salida se anotó desde la ventana de siempre (confirmarBaja): cerrar la petición
async function permSalidaAnotada(pid,m){ const p=permPeticiones().find(x=>x.id===pid); if(!p||!m)return;
  _permResp(m,p,"confirmada"); save(); await _permQuitar(pid); }
async function permRechazar(pid){
  const p=permPeticiones().find(x=>x.id===pid), m=_petPersona(p); if(!p)return;
  if(_permArmar(pid+"|r"))return; _permArmada=null;
  const motivo=PERM_MOTIVO[pid]||"";
  try{ await window._fbFichas.borrarPeticion(pid); }catch(e){ toast("No se pudo: revisa la conexión"); render(); return; }
  PETICIONES=(PETICIONES||[]).filter(x=>x.id!==pid); delete PERM_MOTIVO[pid];
  if(m){ _permResp(m,p,"rechazada",motivo); save(); }
  render(); toast("No aprobada. Sigue valiendo lo anterior");
}
// Ventana de la ficha: anotarla a mano (cuando el asociado se lo dice al coordinador) o quitarla
function autorizadoModalHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid); if(!m)return "";
  const a=m.autorizado, pend=autorizadoPendienteDe(m), arm=_autArmada===m.id+"|q";
  return `<div class="modal-title">🤝 Persona autorizada de ${escH(m.name.split(" ")[0])}</div>
<div style="font-size:13px;color:var(--muted);margin:-4px 0 12px;line-height:1.45">Quien puede recoger su dinero si sale y no puede venir (SA-11). Solo nombre y apellidos: el día del pago enseña su DNI, permiso de residencia o pasaporte y firma el recibo.</div>
${a?`<div style="background:#F4F9F6;border:1.5px solid #B7D9C3;border-radius:12px;padding:10px 12px;margin-bottom:12px"><div style="font-size:12.5px;color:var(--muted)">Ahora</div><div style="font-size:17px;font-weight:800">${escH(a.nombre)}</div>${a.desde?`<div style="font-size:12.5px;color:var(--muted)">desde el ${_fechaISOaDMA(a.desde)}</div>`:""}</div>`:`<div style="font-size:14px;margin-bottom:12px">Aún no tiene ninguna.</div>`}
${pend?`<div style="background:#FFF4E5;border:1px solid #E0A040;color:#8A4F12;border-radius:10px;padding:8px 10px;font-size:13.5px;margin-bottom:12px">Ha pedido desde la app: <b>${escH(String(pend.nombre||"").slice(0,80))}</b>. Apruébalo en Inicio.</div>`:""}
<input id="aut-in" class="m-input" type="text" maxlength="80" autocomplete="off" placeholder="Nombre y apellidos" style="font-size:17px" oninput="tildeSugerir('aut-in','aut-tilde')">
<div id="aut-tilde"></div>
<div style="font-size:13px;color:var(--muted);margin:6px 0 10px;line-height:1.45">Recuerda: hay que avisar a esa persona de que su nombre queda guardado y para qué. El asociado puede avisarla desde su app, con «Avisarle por WhatsApp» (GE-11).</div>
<button class="m-primary" onclick="autorizadoGuardar('${esc(m.id)}')">${a?"Cambiar":"Guardar"}</button>
${a?`<button onclick="autorizadoQuitar('${esc(m.id)}')" style="width:100%;margin-top:8px;padding:11px;border-radius:12px;border:1.5px solid #C0492C;background:${arm?"#C0492C":"#fff"};color:${arm?"#fff":"#A63A20"};font-size:14px;font-weight:700;cursor:pointer">${arm?"¿Seguro? Toca otra vez":"Quitar persona autorizada"}</button>`:""}`;
}
function autorizadoGuardar(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m)return;
  const n=nombreBonito((document.getElementById("aut-in")||{}).value||"").slice(0,80);
  if(!n||n.split(/\s+/).length<2){ toast("Escribe el nombre y al menos un apellido",3500); return; }
  if(_normNombre(n)===_normNombre(m.name)){ toast("⚠️ No puede ser la misma persona",3500); return; }
  UNDO_SNAPSHOT=JSON.stringify(DATA);
  m.autorizado={nombre:n,desde:_hoyISO()}; m.autorizadoUlt={nombre:n,estado:"aprobada",ts:Date.now()};
  MODAL=null; save(); render(); _avisoDeshacer("Persona autorizada: "+n);
}
function autorizadoQuitar(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m||!m.autorizado)return;
  if(_autArmar(mid+"|q"))return; _autArmada=null;
  UNDO_SNAPSHOT=JSON.stringify(DATA); delete m.autorizado; delete m.autorizadoUlt;
  MODAL=null; save(); render(); _avisoDeshacer("Persona autorizada quitada");
}

// ══ v45.52 · ENVIAR LA APP A CADA ASOCIADO: mensaje de WhatsApp y tarjeta con su QR ═══════════
// Nada se envía solo: cada mensaje lo abre el administrador y lo envía él desde WhatsApp.
// DATA.appAsociados.enviados = {mid: "dd/mm/aaaa"} (cuándo se le abrió el mensaje por última vez)
// v45.62: página pública con los pasos dibujados para poner la app en el móvil (sin datos de nadie)
function _appUrlInstalar(){ return location.origin+location.pathname.replace(/[^/]*$/,"")+"app/instalar/"; }
function _appMensajeWA(m){
  const nom=String(m.name||"").trim().split(/\s+/)[0]||"";
  // v46.34: mensaje corto. Los pasos para instalarla ya no van aquí (eran 24 líneas y prometían un botón que en Android
  // no siempre sale): se leen en la pantalla que se abre con el enlace, que enseña solo los del móvil de cada persona.
  // v46.79 (Ángel 30/11/2026): texto nuevo, de acuerdo con la guía de instalación de la v46.78 («Sí, enséñame»)
  // v47.29 (instalación guiada, bloque 1; propuesta de Codex del 16/12/2026): más corto, sin «Sí, enséñame» (la pantalla tiene
  // un solo botón) y con la prueba final. Igual para asociados y terceros: no dice nada de cifras ni de otras personas.
  return `Hola, ${nom}. Vamos a dejar el icono NH (Nuevos Horizontes) en tu móvil, para que no tengas que buscar este mensaje cada mes.\n\nToca aquí y sigue los pasos que salen en tu pantalla:\n${enlaceAppDe(m)}\n\nCuando termines, ve a la pantalla de inicio del móvil y toca NH. Comprueba que sale tu nombre.\n\n🔒 Este enlace es solo tuyo. No lo compartas.`;
}
var _APP_AYUDA=false; // v47.33: filtro «Necesitan ayuda» de la lista (solo pantalla, no se guarda)
function _appEnviados(){ return (_appCfg().enviados)||{}; }
// v47.30 (instalación guiada, parte 2): «se lo di en persona» con el QR. Va aparte de enviados (mensaje preparado) y cuenta
// como hecho en la cola. Solo lo apunta el coordinador con su botón (el render nunca escribe, regla crítica 7).
function _appEnPersona(){ return (_appCfg().enPersona)||{}; }
function _appHecho(mid){ return !!(_appEnviados()[mid]||_appEnPersona()[mid]); }
function appMarcarEnPersona(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m)return;
  const cfg=Object.assign({},_appCfg()); cfg.enPersona=Object.assign({},cfg.enPersona||{},{[mid]:_hoyDMA()}); DATA.appAsociados=cfg;
  save(); closeModal(); toast("✓ Apuntado: se lo diste en persona a "+nombreCorto(m),3500); render();
}
// Estado de cada persona, de más a menos avanzado: con el icono › abrió el enlace › en persona › mensaje preparado › sin enviar
function _appEstado(m){
  const i=_instDe(m), u=_abrioDe(m), p=_appEnPersona()[m.id], e=_appEnviados()[m.id];
  // v47.33: en Android la app no puede comprobar el icono (lo dice la persona al entrar), así que se dice «Dice que tiene el icono»
  if(i)return {k:"icono",t:"📲 "+(i.so==="android"?"Dice que tiene el icono ":"Con el icono ")+new Date(i.t).toLocaleDateString("es-ES",{day:"2-digit",month:"2-digit"})+(i.so==="ios"?" · iPhone":i.so==="android"?" · Android":""),c:"#1B4332",b:"#D8F3DC"};
  if(u)return {k:"abrio",t:"👀 Abrió el enlace "+_abrioTxt(u)+" · sin icono",c:"#8A4F12",b:"#FFF4E5"};
  if(p)return {k:"persona",t:"🤝 En persona "+p.slice(0,5),c:"#1B7A3D",b:"#EEF7F1"};
  if(e)return {k:"preparado",t:"✓ Mensaje preparado "+e.slice(0,5),c:"#1B7A3D",b:"#EEF7F1"};
  return {k:"sin",t:"○ Sin enviar",c:"#6B655C",b:"#F5F0EB"};
}
// ══ v45.73 · TELÉFONOS DESDE LOS CONTACTOS DEL MÓVIL ═══════════════════════════════════════════
// El iPhone no deja a una web leer la agenda: se exporta una vez a un archivo .vcf (Contactos › Listas ›
// mantener «Todos los contactos» › Exportar) y aquí se buscan los asociados por su nombre. El archivo solo se
// lee en este móvil: no se guarda. Los teléfonos se guardan aparte (privado/telefonos, solo el administrador).
function _vcfLeer(txt){
  const L=String(txt).replace(/\r\n[ \t]/g,"").replace(/\n[ \t]/g,"").split(/\r?\n/), out=[]; let c=null;
  const val=l=>l.slice(l.indexOf(":")+1).replace(/\\,/g,",").replace(/\\;/g,";").trim();
  L.forEach(l=>{ const u=l.toUpperCase();
    if(u.startsWith("BEGIN:VCARD"))c={fn:"",n:"",tels:[]};
    else if(u.startsWith("END:VCARD")){ if(c&&(c.fn||c.n)&&c.tels.length)out.push(c); c=null; }
    else if(c){ const k=u.split(":")[0].split(";")[0].replace(/^ITEM\d+\./,"");
      if(k==="FN")c.fn=val(l); else if(k==="N"){ const p=val(l).split(";"); c.n=[p[1]||"",p[2]||"",p[0]||""].join(" ").replace(/\s+/g," ").trim(); }
      else if(k==="TEL"){ const t=val(l).replace(/^tel:/i,""); if(_telWA(t)&&!c.tels.includes(t))c.tels.push(t); } } });
  return out;
}
// v45.84: al comparar se ignoran signos y emojis («Karla España 🌸», «Karla (NH)» = «Karla España»)
const _telNorm=t=>_normNom(t).replace(/[^a-z0-9ñ ]+/g," ").replace(/\s+/g," ").trim();
function _telCoinciden(m,cs){
  const nm=_telNorm(m.name), tm=nm.split(" ").filter(Boolean), ex=[], pa=[];
  cs.forEach(c=>{ [c.fn,c.n].filter(Boolean).forEach(nom=>{ const nc=_telNorm(nom), tc=nc.split(" ").filter(Boolean);
    if(nc===nm){ if(!ex.includes(c))ex.push(c); }
    else if(tm.length>=2&&tc.length>=2&&(tm.every(x=>tc.includes(x))||(tc.every(x=>tm.includes(x))&&tc.includes(tm[0])))){ if(!pa.includes(c)&&!ex.includes(c))pa.push(c); } }); });
  return {ex,pa:pa.filter(c=>!ex.includes(c))}; // v45.84: el mismo contacto no sale dos veces
}
function telCargarVcf(inp){
  const f=inp.files&&inp.files[0]; if(!f)return;
  const r=new FileReader(); r.onload=()=>{ const cs=_vcfLeer(r.result); inp.value="";
    if(!cs.length){ toast("No he encontrado contactos con teléfono en ese archivo",4500); return; }
    openModal("tel_import",{cs,hechos:{},todos:false}); };
  r.readAsText(f);
}
function _telLista(){ const cs=MODAL.cs||[]; return DATA.members.filter(m=>tieneFichaApp(m)&&(MODAL.todos||!_telWA(m.phone)||MODAL.hechos[m.id])).sort((a,b)=>a.name.localeCompare(b.name,"es")).map(m=>Object.assign({m},_telCoinciden(m,cs))); }
function telUsar(mid,tel){ const m=DATA.members.find(x=>x.id===mid); if(!m)return; m.phone=tel; MODAL.hechos[mid]=tel; save(); render(); }
function telUsarSeguros(){ let n=0; _telLista().forEach(x=>{ if(!MODAL.hechos[x.m.id]&&!_telWA(x.m.phone)&&x.ex.length===1&&x.ex[0].tels.length===1){ x.m.phone=x.ex[0].tels[0]; MODAL.hechos[x.m.id]=x.m.phone; n++; } });
  if(n){ save(); toast("✓ "+n+" teléfonos guardados"); } render(); }
function telImportModalHTML(){
  const L=_telLista(), seguros=L.filter(x=>!MODAL.hechos[x.m.id]&&!_telWA(x.m.phone)&&x.ex.length===1&&x.ex[0].tels.length===1).length;
  const b=(t,on,pri)=>`<button onclick="${on}" class="cgt-b ${pri?"pri":"sec"}" style="flex:0 0 auto;min-height:38px;padding:6px 10px;font-size:13.5px">${t}</button>`;
  let h=`<div class="modal-title">📇 Teléfonos desde tus contactos</div>
    <div style="font-size:13.5px;color:var(--muted);margin-bottom:10px;line-height:1.4">He leído <b>${MODAL.cs.length}</b> contactos con teléfono. Confirma el de cada asociado. El archivo no se guarda.</div>
    ${seguros?`<button class="cgt-b pri" style="width:100%;min-height:48px;margin-bottom:10px;font-size:15px" onclick="telUsarSeguros()">✓ Usar los ${seguros} que coinciden exactamente</button>`:""}
    <label style="display:flex;gap:8px;align-items:center;font-size:13.5px;margin-bottom:6px"><input type="checkbox" ${MODAL.todos?"checked":""} onchange="MODAL.todos=this.checked;render()" style="-webkit-appearance:checkbox;appearance:auto;width:20px;height:20px"> Ver también los que ya tienen teléfono</label>`;
  // Primero los que hay que decidir (dos teléfonos o nombre parecido), luego los ya guardados; los que no están en
  // los contactos, al final en una sola línea (con muchos contactos la lista sería eterna).
  const nada=L.filter(x=>!x.ex.length&&!x.pa.length&&!MODAL.hechos[x.m.id]), conC=L.filter(x=>!nada.includes(x));
  const peso=x=>MODAL.hechos[x.m.id]?2:(x.ex.length===1&&x.ex[0].tels.length===1?1:0);
  conC.sort((a,b)=>peso(a)-peso(b));
  if(conC.some(x=>!peso(x)))h+=`<div style="font-size:13.5px;font-weight:800;color:#8A4F12;margin-top:6px">Elige tú (${conC.filter(x=>!peso(x)).length})</div>`;
  conC.forEach(x=>{ const m=x.m, hecho=MODAL.hechos[m.id], act=_telWA(m.phone)?m.phone:"";
    const cands=[...x.ex.map(c=>({c,ex:true})),...x.pa.map(c=>({c,ex:false}))];
    h+=`<div style="padding:10px 0;border-bottom:1px solid var(--border)"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><span style="font-size:15.5px;font-weight:800;color:var(--dark)">${escH(m.name)}</span>${hecho?`<span style="font-size:13px;font-weight:800;color:#1B7A3D">✓ ${escH(hecho)}</span>`:act?`<span style="font-size:12.5px;color:var(--muted)">ahora: ${escH(act)}</span>`:""}</div>`;
    cands.forEach(({c,ex})=>{ h+=`<div style="margin-top:6px;font-size:13px;color:${ex?"var(--dark)":"#8A4F12"}">${ex?"":"¿Es «"+escH(c.fn||c.n)+"»? "}</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">${c.tels.map(t=>b((hecho===t?"✓ ":"Usar ")+escH(t),`telUsar('${esc(m.id)}','${esc(t)}')`,hecho!==t&&ex&&c.tels.length===1)).join("")}</div>`; });
    h+=`</div>`; });
  // v45.84: los que no coinciden por nombre: sugerencias (contactos con su mismo nombre o apellido) y un buscador.
  // Nunca se pone solo: se elige con «Usar».
  if(nada.length){
    h+=`<div style="font-size:13.5px;font-weight:800;color:var(--dark);margin-top:14px">Sin coincidencia exacta (${nada.length})</div><div style="font-size:12.5px;color:var(--muted);line-height:1.4;margin-bottom:2px">Puede que los tengas guardados de otra forma («Karla», «Karla Trabajo»…). Mira las sugerencias o búscalos. Si no están en tus contactos, ponles el teléfono desde su ficha.</div>`;
    nada.forEach(x=>{ const m=x.m, sug=_telSugerencias(m,MODAL.cs,3);
      h+=`<div style="padding:10px 0;border-bottom:1px solid var(--border)"><div style="font-size:15.5px;font-weight:800;color:var(--dark)">${escH(m.name)}</div>
        ${sug.length?`<div style="font-size:13px;color:#8A4F12;margin-top:4px">¿Es alguno de estos?</div>${_telCandHTML(m.id,sug)}`:""}
        <input type="search" placeholder="🔎 Buscar en mis contactos" oninput="telBuscar('${esc(m.id)}',this.value)" style="width:100%;box-sizing:border-box;margin-top:6px;padding:8px 10px;border:1.5px solid var(--border);border-radius:10px;font-size:14.5px">
        <div id="tel-res-${esc(m.id)}"></div></div>`; });
  }
  return h+`<button class="m-sec" style="margin-top:10px" onclick="closeModal()">Cerrar</button>`;
}
// v45.84: contactos que comparten nombre o apellido (palabras de 3 letras o más), los que más comparten primero
function _telSugerencias(m,cs,max){
  const tm=_telNorm(m.name).split(" ").filter(w=>w.length>=3);
  return cs.map(c=>{ const tc=new Set(_telNorm((c.fn||"")+" "+(c.n||"")).split(" ").filter(Boolean)); return {c,p:tm.filter(w=>tc.has(w)).length+(tc.has(tm[0])?0.5:0)}; })
    .filter(x=>x.p>=1).sort((a,b)=>b.p-a.p).slice(0,max).map(x=>x.c);
}
function _telCandHTML(mid,cs){
  return cs.map(c=>`<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:5px"><span style="font-size:13.5px;color:var(--dark);flex:1 1 100%">${escH(c.fn||c.n)}</span>${c.tels.map(t=>`<button onclick="telUsar('${esc(mid)}','${esc(t)}')" class="cgt-b sec" style="flex:0 0 auto;min-height:38px;padding:6px 10px;font-size:13.5px">Usar ${escH(t)}</button>`).join("")}</div>`).join("");
}
function telBuscar(mid,q){
  const el=document.getElementById("tel-res-"+mid); if(!el||!MODAL||!MODAL.cs)return;
  const n=_telNorm(q); if(n.length<2){ el.innerHTML=""; return; }
  const r=MODAL.cs.filter(c=>_telNorm((c.fn||"")+" "+(c.n||"")).includes(n)).slice(0,6);
  el.innerHTML=r.length?_telCandHTML(mid,r):`<div style="font-size:13px;color:var(--muted);margin-top:5px">Ningún contacto con «${escH(q)}».</div>`;
}
// v47.29 (bloque 1): el código NUNCA cambia al reenviar (solo «Código nuevo», con dos toques, lo cambia). Si se cancela el
// menú de compartir, no se apunta nada y la cola no salta a la siguiente persona. Al abrir WhatsApp la app no sabe si el
// mensaje llegó: se apunta como «mensaje preparado» (el mismo dato enviados[mid] de siempre), nunca como entregado.
function _appMarcarPreparado(mid){
  const cfg=Object.assign({},_appCfg()); cfg.enviados=Object.assign({},cfg.enviados||{},{[mid]:_hoyDMA()}); DATA.appAsociados=cfg;
  if(MODAL&&MODAL.type==="app_cola"&&!MODAL.hechos.includes(mid))MODAL.hechos.push(mid);
  save(); render();
}
function appEnviarA(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m||!m.codigoApp)return;
  const t=_appMensajeWA(m), tel=_telWA(m.phone), wa=n=>window.open("https://wa.me/"+(n||"")+"?text="+encodeURIComponent(t),"_blank");
  if(tel){ wa(tel); _appMarcarPreparado(mid); return; }
  if(navigator.share){ navigator.share({text:t}).then(()=>_appMarcarPreparado(mid)).catch(x=>{
      if(x&&x.name==="AbortError"){ toast("No se ha enviado nada. Puedes intentarlo otra vez.",4000); return; }
      wa(""); _appMarcarPreparado(mid); }); return; }
  wa(""); _appMarcarPreparado(mid);
}
// v45.72: modo "sin" (aún no enviada), "noinst" (enviada pero sin «📲 instalada») o "todos"
function _appColaLista(modo){ if(modo===true)modo="todos"; if(!modo)modo="sin"; const env=_appEnviados();
  return DATA.members.filter(m=>tieneFichaApp(m)&&m.codigoApp&&(modo==="todos"||(modo==="sin"&&_appEstado(m).k==="sin")||(modo==="noinst"&&_appEstado(m).k!=="sin"&&!_instDe(m)))).sort((a,b)=>a.name.localeCompare(b.name,"es")); }
function abrirColaApp(modo){ openModal("app_cola",{modo:modo||"sin",hechos:[]}); if(!APP_INST)cargarInstalaciones(true); }
function appColaModalHTML(){
  const modo=MODAL.modo||(MODAL.todos?"todos":"sin"), lista=_appColaLista(modo), env=_appEnviados(), sig=lista.find(m=>!MODAL.hechos.includes(m.id));
  const chip=(v,t)=>`<button onclick="MODAL.modo='${v}';MODAL.hechos=[];render()" class="cgt-b ${modo===v?"pri":""}" style="min-height:48px">${t}</button>`;
  let h=`<div class="modal-title">💬 Enviar la app, uno a uno</div>
    <div class="cgt-btns" style="margin:0 0 10px;flex-wrap:wrap">${chip("sin",`Sin enviar (${_appColaLista("sin").length})`)}${chip("noinst",`Sin instalar (${APP_INST?_appColaLista("noinst").length:"…"})`)}${chip("todos",`Todos (${_appColaLista("todos").length})`)}</div>`;
  if(modo==="noinst"&&!APP_INST)return h+`<div class="ini-sin" style="margin:6px 0 14px">Comprobando quién la tiene instalada…</div><button class="m-sec" onclick="closeModal()">Cerrar</button>`;
  if(!lista.length)return h+`<div class="ini-sin" style="margin:6px 0 14px">${modo==="noinst"?"Todos a los que se la enviaste ya la tienen instalada. 🎉":"Ya se la has enviado a todos. Si quieres reenviarla, elige «Todos»."}</div><button class="m-sec" onclick="closeModal()">Cerrar</button>`;
  if(modo==="noinst")h+=`<div style="font-size:13.5px;color:#1B4332;background:#EEF7F1;border-radius:10px;padding:8px 10px;margin-bottom:10px;line-height:1.4">Se la enviaste pero aún no la han abierto desde el icono NH. Se les manda el mensaje nuevo (un solo enlace, el suyo).</div>`;
  h+=`<div style="font-size:13.5px;color:var(--muted);margin-bottom:10px;line-height:1.4">Se abre WhatsApp con su mensaje y su enlace ya escritos. Envíalo y vuelve aquí: te saldrá el siguiente.</div>`;
  lista.forEach(m=>{ const ok=MODAL.hechos.includes(m.id);
    h+=`<div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--border)">
      <div style="flex:1;min-width:0"><div style="font-size:16px;font-weight:800;color:var(--dark)">${escH(m.name)}</div>
      <div style="font-size:13px;color:var(--muted)">${_telWA(m.phone)?"📞 con teléfono":"sin teléfono: eliges el chat"}${env[m.id]?` · mensaje preparado el ${escH(env[m.id])}`:""}${_appEnPersona()[m.id]?` · en persona el ${escH(_appEnPersona()[m.id])}`:""}</div></div>
      ${ok?`<span style="font-size:13.5px;font-weight:800;color:#1B7A3D;white-space:nowrap">✓ Abierto</span>`:""}
      <button class="cgt-b ${ok?"":"sec"}" style="flex:0 0 auto;min-width:84px" onclick="appEnviarA('${esc(m.id)}')">${ok?"Otra vez":"Enviar"}</button></div>`; });
  h+=sig?`<button class="cgt-b pri" style="width:100%;min-height:52px;margin-top:14px;font-size:16px;background:#15803D;border-color:#15803D" onclick="appEnviarA('${esc(sig.id)}')">💬 ${MODAL.hechos.length?"Siguiente: ":"Enviar a "}${escH(sig.name)}</button>`
    :`<div style="margin-top:14px;padding:11px;border-radius:12px;background:#E3F1E7;color:#1B7A3D;font-weight:800;text-align:center">✅ Abiertos todos</div>`;
  return h+`<button class="m-sec" style="margin-top:8px" onclick="closeModal()">Cerrar</button>`;
}
// ── Tarjeta con el QR (imagen para WhatsApp o para imprimir) ──
let _qrPromesa=null;
function _cargarQR(){
  if(typeof qrcode==="function")return Promise.resolve();
  if(!_qrPromesa)_qrPromesa=new Promise((ok,ko)=>{ const s=document.createElement("script"); s.src="js/qr.js?v="+APP_VERSION.slice(1); s.onload=()=>ok(); s.onerror=()=>{ _qrPromesa=null; ko(new Error("qr")); }; document.head.appendChild(s); });
  return _qrPromesa;
}
function _txtLineas(ctx,t,ancho){ const ps=String(t).split(" "), out=[]; let l=""; ps.forEach(p=>{ const n=l?l+" "+p:p; if(ctx.measureText(n).width>ancho&&l){ out.push(l); l=p; } else l=n; }); if(l)out.push(l); return out; }
function _rRect(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function tarjetaAppCanvas(m){ // 1080 px de ancho; el alto se ajusta al texto
  const W=1080,H=1900, cv=document.createElement("canvas"); cv.width=W; cv.height=H; const c=cv.getContext("2d");
  const SERIF='Georgia,"Times New Roman",serif', SANS='system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  c.fillStyle="#F5F0EB"; c.fillRect(0,0,W,H);
  c.fillStyle="#1B4332"; _rRect(c,0,-60,W,400,60); c.fill();
  c.fillStyle="#F5F0EB"; _rRect(c,W/2-70,60,140,140,36); c.fill();
  c.fillStyle="#1B4332"; c.font=`bold 60px ${SERIF}`; c.textAlign="center"; c.textBaseline="middle"; c.fillText("NH",W/2,132);
  c.fillStyle="#fff"; c.font=`bold 58px ${SERIF}`; c.fillText("Nuevos Horizontes",W/2,258);
  c.fillStyle="rgba(255,255,255,.8)"; c.font=`500 34px ${SANS}`; c.fillText("Tu app de asociado",W/2,312);
  { const nc=nombreCorto(m); let t=64; c.font=`bold ${t}px ${SERIF}`; while(t>24&&c.measureText(nc).width>W-120){ t-=2; c.font=`bold ${t}px ${SERIF}`; } // v46.85: nombre corto; la letra baja si no cabe
    c.fillStyle="#1B4332"; c.fillText(nc,W/2,430); }
  // QR
  const q=qrcode(0,"M"); q.addData(enlaceAppDe(m)); q.make(); const n=q.getModuleCount(), lado=560, mod=Math.floor(lado/(n+8)), tam=mod*(n+8), x0=(W-tam)/2, y0=490;
  c.fillStyle="#fff"; _rRect(c,x0-20,y0-20,tam+40,tam+40,36); c.fill(); c.strokeStyle="#D9E2DB"; c.lineWidth=3; c.stroke();
  c.fillStyle="#1B4332"; for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))c.fillRect(x0+(k+4)*mod,y0+(r+4)*mod,mod,mod);
  let y=y0+tam+80;
  c.fillStyle="#1B4332"; c.font=`bold 40px ${SANS}`; c.fillText("Escanéalo con la cámara del móvil",W/2,y); y+=70;
  const pasos=["Se abre tu app de Nuevos Horizontes.","Toca «Poner el icono NH en mi móvil» y sigue los pasos.","Al terminar, toca el icono NH: tiene que salir tu nombre."]; // v47.29: como la bienvenida nueva
  c.textAlign="left"; c.textBaseline="alphabetic";
  pasos.forEach((t,i)=>{ c.fillStyle="#1B4332"; c.beginPath(); c.arc(130,y-12,28,0,Math.PI*2); c.fill(); c.fillStyle="#fff"; c.font=`bold 32px ${SANS}`; c.textAlign="center"; c.fillText(String(i+1),130,y);
    c.textAlign="left"; c.fillStyle="#2C2C2C"; c.font=`32px ${SANS}`; _txtLineas(c,t,W-300).forEach((l,j)=>{ c.fillText(l,185,y+j*44); }); y+=Math.max(1,_txtLineas(c,t,W-300).length)*44+30; });
  y+=20; c.fillStyle="#8A4F12"; c.font=`bold 30px ${SANS}`; c.textAlign="center"; c.fillText("Este código es solo tuyo: no lo compartas.",W/2,y);
  y+=50; c.fillStyle="#8A847C"; c.font=`28px ${SANS}`; c.fillText("Nuevos Horizontes · Construyendo un nuevo sistema",W/2,y);
  const fin=document.createElement("canvas"); fin.width=W; fin.height=y+50; fin.getContext("2d").drawImage(cv,0,0); // se recorta lo que sobra abajo
  return fin;
}
async function abrirTarjetaApp(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m||!m.codigoApp)return;
  openModal("app_tarjeta",{mid,img:null});
  try{ await _cargarQR(); }catch(e){ toast("No se pudo preparar el QR: revisa la conexión",4000); closeModal(); return; }
  if(!MODAL||MODAL.type!=="app_tarjeta"||MODAL.mid!==mid)return;
  MODAL.img=tarjetaAppCanvas(m).toDataURL("image/png"); render();
}
function appTarjetaModalHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid); if(!m)return "";
  return `<div class="modal-title">📸 Tarjeta de ${escH(m.name.split(" ")[0])}</div>
    ${MODAL.img?`<img src="${MODAL.img}" alt="Tarjeta con el QR de ${escH(m.name)}" style="width:100%;border-radius:14px;border:1px solid var(--border);display:block">`:`<div class="ini-sin" style="padding:30px 0;text-align:center">Preparando la tarjeta…</div>`}
    <div style="font-size:13px;color:var(--muted);margin:8px 0 10px;line-height:1.4">Con el QR se abre su app. Es como su enlace: solo para ${escH(m.name.split(" ")[0])}.</div>
    ${MODAL.img?`<button class="cgt-b pri" style="width:100%;min-height:52px;font-size:16px" onclick="appQrPantalla('${esc(m.id)}')">📱 Enseñarle el QR en mi pantalla</button>
    <button class="cgt-b pri" style="width:100%;min-height:50px;font-size:16px;margin-top:8px;background:#15803D;border-color:#15803D" onclick="appCompartirTarjeta()">💬 Compartir la imagen</button>
    <button class="m-sec" style="margin-top:8px" onclick="appDescargarTarjeta()">💾 Guardar la imagen</button>`:""}
    <button class="m-sec" style="margin-top:8px" onclick="closeModal()">Cerrar</button>`;
}
// v47.30 (parte 2, bloque 5): el QR grande en la pantalla del coordinador, para que la persona lo escanee delante de él. No se
// guarda en ningún sitio; se cierra solo si la app pasa a segundo plano (arranque.js). «Ya lo ha escaneado» lo apunta en persona.
function appQrPantalla(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m||!m.codigoApp||typeof qrcode!=="function")return;
  const q=qrcode(0,"M"); q.addData(enlaceAppDe(m)); q.make(); const n=q.getModuleCount(), mod=12, cv=document.createElement("canvas"); cv.width=cv.height=(n+8)*mod;
  const c=cv.getContext("2d"); c.fillStyle="#fff"; c.fillRect(0,0,cv.width,cv.height); c.fillStyle="#000";
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))c.fillRect((k+4)*mod,(r+4)*mod,mod,mod);
  openModal("app_qr",{mid,img:cv.toDataURL("image/png")});
}
function appQrModalHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid); if(!m)return "";
  const ya=_appEnPersona()[m.id];
  return `<div class="modal-title">QR de ${escH(nombreCorto(m))}</div>
    <div style="font-size:15px;color:var(--dark);line-height:1.45;margin-bottom:10px">Que abra la <b>cámara</b> de su móvil y apunte aquí. Tocará el aviso que sale y se abrirá su app.</div>
    <img src="${MODAL.img}" alt="QR personal de ${escH(m.name)}" style="width:100%;max-width:420px;display:block;margin:0 auto;border-radius:14px;border:1px solid var(--border);image-rendering:pixelated">
    <div style="font-size:13px;color:#8A4F12;margin:10px 0;line-height:1.4">🔒 Con este QR se entra en su cuenta. Enséñaselo solo a ${escH(nombreCorto(m))}.</div>
    <button class="cgt-b pri" style="width:100%;min-height:52px;font-size:16px;background:#15803D;border-color:#15803D" onclick="appMarcarEnPersona('${esc(m.id)}')">${ya?"✓ Ya lo ha escaneado (otra vez)":"✓ Ya lo ha escaneado"}</button>
    ${ya?`<div style="font-size:12.5px;color:var(--muted);margin-top:6px;text-align:center">Apuntado en persona el ${escH(ya)}</div>`:""}
    <button class="m-sec" style="margin-top:8px" onclick="closeModal()">Cerrar</button>`;
}
function _appTarjetaNombre(m){ return "NH_app_"+String(m.name||"").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^A-Za-z0-9]+/g,"_")+".png"; }
async function appCompartirTarjeta(){
  const m=DATA.members.find(x=>x.id===MODAL.mid); if(!m||!MODAL.img)return;
  try{ const blob=await (await fetch(MODAL.img)).blob(), f=new File([blob],_appTarjetaNombre(m),{type:"image/png"});
    if(navigator.canShare&&navigator.canShare({files:[f]})){ await navigator.share({files:[f],text:_appMensajeWA(m)}); return; } }
  catch(e){ if(e&&e.name==="AbortError")return; }
  appDescargarTarjeta(); toast("Tu móvil no deja compartirla desde aquí: se ha guardado la imagen",4500);
}
function appDescargarTarjeta(){ const m=DATA.members.find(x=>x.id===MODAL.mid); if(!m||!MODAL.img)return; const a=document.createElement("a"); a.href=MODAL.img; a.download=_appTarjetaNombre(m); document.body.appendChild(a); a.click(); a.remove(); }
// Todas las tarjetas, para imprimir (4 por hoja). Se abre encima de la app; «Cerrar» la quita.
async function imprimirTarjetasApp(){
  const ms=DATA.members.filter(m=>tieneFichaApp(m)&&m.codigoApp).sort((a,b)=>a.name.localeCompare(b.name,"es")); if(!ms.length){ toast("Primero crea los códigos"); return; }
  toast("Preparando "+ms.length+" tarjetas…",3000);
  try{ await _cargarQR(); }catch(e){ toast("No se pudo preparar el QR: revisa la conexión",4000); return; }
  const imgs=ms.map(m=>`<img src="${tarjetaAppCanvas(m).toDataURL("image/png")}" alt="${escH(m.name)}">`).join("");
  const d=document.createElement("div"); d.id="nh-tarjetas";
  d.innerHTML=`<style>#nh-tarjetas{position:fixed;inset:0;z-index:300;background:#fff;overflow:auto;padding:calc(12px + env(safe-area-inset-top)) 12px 30px}
    #nh-tarjetas .nt-bar{position:sticky;top:0;display:flex;gap:8px;background:#fff;padding-bottom:10px}#nh-tarjetas .nt-bar button{flex:1;min-height:48px;border-radius:12px;font-size:16px;font-weight:800;border:1.5px solid #1B4332}
    #nh-tarjetas .nt-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}#nh-tarjetas img{width:100%;border:1px dashed #bbb;break-inside:avoid;page-break-inside:avoid}
    @media print{body>*:not(#nh-tarjetas){display:none!important}#nh-tarjetas{position:static;padding:0;overflow:visible}#nh-tarjetas .nt-bar{display:none}#nh-tarjetas .nt-g{gap:6mm}#nh-tarjetas img{width:88mm;border:1px dashed #999}}</style>
    <div class="nt-bar"><button style="background:#1B4332;color:#fff" onclick="window.print()">🖨️ Imprimir</button><button style="background:#fff;color:#1B4332" onclick="document.getElementById('nh-tarjetas').remove()">Cerrar</button></div>
    <div class="nt-g">${imgs}</div>`;
  document.body.appendChild(d);
}
// ══ v45.80 · CUADRE 5: LO QUE VE CADA ASOCIADO EN SU APP = LO QUE VE EL ADMINISTRADOR ═══════════════
// Se pinta la ficha personal de cada persona dos veces (con todos los datos y solo con los datos de su ficha
// privada, como la ve en su móvil) y se comparan las filas «etiqueta → cifra» de cada pestaña.
// Es una revisión larga: la lanzan el verificador antes de publicar, el revisor y el botón de Más › Revisión.
function cuadreFichas(){
  const errores=[], D=DATA, tab0=FICHA_TAB, tabs=["resumen","aportes","beneficios","ayudas","aval"];
  // todo el texto de la pestaña (cifras, estados «PAGADO», fechas…), sin espacios de más
  const texto=html=>{ const t=document.createElement("template"); t.innerHTML=html; return t.content.textContent.replace(/\s+/g," ").trim(); };
  try{
    D.members.filter(m=>tieneFichaApp(m)&&m.codigoApp).forEach(m=>{
      let priv=null; try{ priv=JSON.parse(JSON.stringify(datosPrivadosDe(m))); }catch(e){ errores.push(`Cuadre 5 · ficha de ${m.name}: no se ha podido preparar (${e.message})`); return; }
      const m2=(priv.members||[]).find(x=>x.id===m.id); if(!m2){ errores.push(`Cuadre 5 · ficha de ${m.name}: falta la persona en su ficha`); return; }
      for(const tab of tabs){
        if(m.type==="tercero"&&(tab==="aportes"||tab==="beneficios"))continue;
        DATA=D; _CAJA_CACHE=null; FICHA_TAB=tab; const a=texto(_fichaHTMLpersonal(m,true));
        DATA=priv; _CAJA_CACHE=null; FICHA_TAB=tab; const b=texto(_fichaHTMLpersonal(m2,true));
        DATA=D; _CAJA_CACHE=null;
        if(a!==b){ let i=0; while(i<a.length&&a[i]===b[i])i++; const ctx=x=>x.slice(Math.max(0,i-35),i+35);
          errores.push(`Cuadre 5 · ficha de ${m.name} (${tab}): tú ves «…${ctx(a)}…» y en su app sale «…${ctx(b)}…»`); }
      }
    });
  } finally { DATA=D; _CAJA_CACHE=null; FICHA_TAB=tab0; }
  return errores;
}
