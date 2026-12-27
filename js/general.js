// Nuevos Horizontes · general.js
// Pantalla principal: render, pestañas, tarjetas, modales, compartir, auto-chequeo y Gestión
// Parte de la app (versión en APP_VERSION, js/utilidades… se cargan en el orden de index.html).
// Solo declaraciones: no ejecuta nada al cargarse (el arranque está en js/arranque.js).
function toast(msg,dur=2500){const t=document.getElementById("toast");t.classList.remove("abajo");t.textContent=msg;t.classList.remove("hidden");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.add("hidden"),dur);}
async function copyText(text,btnId){
  let ok=false;
  if(navigator.clipboard&&navigator.clipboard.writeText){try{await navigator.clipboard.writeText(text);ok=true;}catch{}}
  if(!ok){try{const ta=document.createElement("textarea");ta.value=text;ta.style.cssText="position:fixed;left:-9999px;top:0";document.body.appendChild(ta);ta.focus();ta.select();document.execCommand("copy");document.body.removeChild(ta);ok=true;}catch{}}
  if(btnId){const btn=document.getElementById(btnId);if(btn){btn.textContent="✅ ¡Copiado!";btn.classList.add("copied");clearTimeout(_copyRenderTimer);_copyRenderTimer=setTimeout(()=>render(),1800);}}
  toast(ok?"📋 Copiado — pega en WhatsApp ✓":"Error al copiar");
}

function openWA(text){
  window.open("https://wa.me/?text="+encodeURIComponent(text),"_blank");
}
async function shareT(text){
  if(navigator.share){try{await navigator.share({text});toast("Compartido ✓");return;}catch(e){if(e.name==="AbortError")return;}}
  openWA(text);
}

// FIX IPHONE: html2canvas y jsPDF se cargan LAZY aquí, solo cuando se necesitan
// v45.83: cada librería de internet lleva su huella (integrity): si el archivo de cdnjs estuviera alterado, el
// navegador no lo ejecuta (y la app avisa de que no se pudo crear el PDF o la imagen). jsPDF 2.5.1 → 4.2.1.
// Huellas calculadas el 05/11/2026 sobre el archivo publicado; al cambiar de versión hay que poner la nueva.
const NH_LIBS={
  html2canvas:{url:"https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",sri:"sha384-ZZ1pncU3bQe8y31yfZdMFdSpttDoPmOZg2wguVK9almUodir1PghgT0eY7Mrty8H"},
  jspdf:{url:"https://cdnjs.cloudflare.com/ajax/libs/jspdf/4.2.1/jspdf.umd.min.js",sri:"sha384-qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3"}
};
function _scriptConHuella(lib,onload,onerror){ const s=document.createElement("script"); s.src=lib.url; s.integrity=lib.sri; s.crossOrigin="anonymous"; s.referrerPolicy="no-referrer"; s.onload=onload; s.onerror=onerror; document.head.appendChild(s); return s; }
async function loadPDFLibs(){
  if(window.html2canvas&&window.jspdf)return true;
  return new Promise((resolve)=>{
    const conJspdf=()=>{ if(window.jspdf)return resolve(true); _scriptConHuella(NH_LIBS.jspdf,()=>resolve(true),()=>resolve(false)); };
    if(window.html2canvas)return conJspdf();
    _scriptConHuella(NH_LIBS.html2canvas,conJspdf,()=>resolve(false));
  });
}

async function sharePDF(){
  if(BUSY)return;
  BUSY=true;render();
  toast("⏳ Cargando librerías PDF...",4000);

  const loaded=await loadPDFLibs();
  if(!loaded){toast("Error al cargar PDF. Comprueba tu conexión.");BUSY=false;render();return;}

  toast("📄 Generando PDF...",4000);
  try{
    const el=document.getElementById("capture");
    _icFix(el);
    const canvas=await html2canvas(el,{backgroundColor:"#F5F0EB",scale:2,useCORS:true,logging:false});
    const{jsPDF}=window.jspdf;
    const imgData=canvas.toDataURL("image/jpeg",.92);
    const pW=100,pH=170,ratio=pW/canvas.width,totalH=canvas.height*ratio,pages=Math.ceil(totalH/pH);
    const pdf=new jsPDF({unit:"mm",format:[pW,pH]});
    for(let i=0;i<pages;i++){if(i>0)pdf.addPage([pW,pH]);pdf.addImage(imgData,"JPEG",0,-i*pH,pW,totalH);}
    const blob=pdf.output("blob");
    const file=new File([blob],`Reporte_${DATA.reportMonth}_${DATA.reportYear}.pdf`,{type:"application/pdf"});
    if(navigator.canShare&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file],title:"Reporte NH"});toast("Compartido ✓");BUSY=false;render();return;}catch(e){if(e.name==="AbortError"){BUSY=false;render();return;}}
    }
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=file.name;a.click();URL.revokeObjectURL(url);toast("PDF descargado ✓");
  }catch(err){console.error(err);toast("Error al generar PDF");}
  BUSY=false;render();
}

function fullText(){
  const{reportMonth:rm,reportYear:ry,members}=DATA;
  const a=members.filter(m=>m.type==="asociado"&&activoEnReporte(m)),t=members.filter(m=>m.type==="tercero");
  let sA=0,sT=0;
  let tx=`━━━━━━━━━━━━━━━━━━━━\n📋 *NUEVOS HORIZONTES*\nResumen ${rm} ${ry}\n━━━━━━━━━━━━━━━━━━━━\n\n*👥 ASOCIADOS*\n\n`;
  a.forEach(m=>{const d=due(m,rm,ry);if(d>0){tx+=`• ${m.name}: *${fmtEur(d)} €*\n`;sA+=d;}});
  tx+=`\n*🤝 TERCEROS*\n\n`;
  t.forEach(m=>{const d=due(m,rm,ry);if(d>0){tx+=`• ${m.name}: *${fmtEur(d)} €*\n`;sT+=d;}});
  sA=Math.round(sA*100)/100; sT=Math.round(sT*100)/100;
  tx+=`\n━━━━━━━━━━━━━━━━━━━━\n💰 *TOTAL ${rm.toUpperCase()} ${ry}*\n   Asociados: ${fmtEur(sA)} €\n   Terceros: ${fmtEur(sT)} €\n   *TOTAL: ${fmtEur(sA+sT)} €*\n━━━━━━━━━━━━━━━━━━━━`;
  return tx;
}

function sendFilteredMembers(){
  const{reportMonth:rm,reportYear:ry}=DATA;
  return DATA.members.filter(m=>{
    const hasAnyPending=m.loans.some(l=>l.pays.some(p=>!p.paid));
    if(!hasAnyPending)return false;
    if(SEND_FILTER!=="all"&&m.type!==SEND_FILTER)return false;
    if(SEND_SEARCH&&!m.name.toLowerCase().includes(SEND_SEARCH.toLowerCase()))return false;
    return true;
  });
}

function toggleSendSelect(mid){if(SEND_SELECTED.has(mid))SEND_SELECTED.delete(mid);else SEND_SELECTED.add(mid);render();}
function toggleSel(mid){toggleSendSelect(mid);}
function selectAll(){(SEND_FILTER==="tercero"?DATA.members.filter(m=>m.type==="tercero"&&m.loans.some(l=>l.pays.some(p=>!p.paid))):SEND_FILTER==="asociado"?DATA.members.filter(m=>m.type==="asociado"&&m.joinMonth&&activoEnReporte(m)):DATA.members.filter(m=>m.joinMonth||m.loans.some(l=>l.pays.some(p=>!p.paid)))).forEach(m=>SEND_SELECTED.add(m.id));render();}
function selectNone(){SEND_SELECTED.clear();render();}

async function copyBatch(){
  const members=DATA.members.filter(m=>SEND_SELECTED.has(m.id));
  if(!members.length)return;
  const combined=members.map(m=>mText(m)).join("\n\n"+"═".repeat(20)+"\n\n");
  await copyText(combined,null);
}

function startWAQueue(){
  const allVisible=DATA.members;
  const ids=[...SEND_SELECTED].filter(id=>allVisible.some(m=>m.id===id));
  if(!ids.length){toast("Selecciona al menos un asociado");return;}
  WA_QUEUE=ids;
  WA_IDX=0;
  MODAL={type:"wa_queue"};
  render();
}
function waQueueNext(){
  if(WA_IDX>=WA_QUEUE.length){
    SEND_SELECTED.clear();WA_QUEUE=[];WA_IDX=0;MODAL=null;render();
    toast("✅ Todos los mensajes enviados");return;
  }
  const m=DATA.members.find(x=>x.id===WA_QUEUE[WA_IDX]);
  if(!m){WA_IDX++;waQueueNext();return;}
  const text=mText(m);
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).catch(()=>{});}
  openWA(text);
  WA_IDX++;
  render();
}
function waQueueSkip(){
  WA_IDX++;
  if(WA_IDX>=WA_QUEUE.length){
    SEND_SELECTED.clear();WA_QUEUE=[];WA_IDX=0;MODAL=null;render();toast("Envíos completados");return;
  }
  render();
}
function waQueueCancel(){WA_QUEUE=[];WA_IDX=0;MODAL=null;render();}
function waQueueModalHTML(){
  const done=WA_IDX,total=WA_QUEUE.length,remaining=total-done;
  if(done>=total){
    return`<div class="modal-title">✅ Envíos completados</div>
<p style="font-size:15px;color:var(--muted);text-align:center;padding:12px 0">Se han procesado ${total} mensaje${total>1?"s":""}.</p>
<button class="m-primary" onclick="waQueueCancel()">Cerrar</button>`;
  }
  const m=DATA.members.find(x=>x.id===WA_QUEUE[done]);
  const name=m?escH(m.name):"(desconocido)";
  const firstName=m?escH(m.name.split(" ")[0]):"";
  const isTerc=m&&m.type==="tercero";
  return`<div class="modal-title" style="font-size:17px">📤 Envío por WhatsApp</div>
<div style="background:linear-gradient(135deg,#1a472a,#25855a);border-radius:14px;padding:14px;margin-bottom:16px;text-align:center">
  <div style="font-size:12px;color:rgba(255,255,255,.7);font-weight:600;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">Enviando ${done+1} de ${total}</div>
  <div style="font-size:20px;font-weight:800;color:#fff">${name}</div>
  ${isTerc?`<div style="font-size:12px;color:rgba(255,255,255,.6);margin-top:4px">🤝 Ref: ${escH(avalistaNombre(m)||"—")}</div>`:""}
  <div style="background:rgba(255,255,255,.15);border-radius:20px;margin:10px auto 0;height:6px;max-width:200px;overflow:hidden">
    <div style="background:#fff;height:100%;width:${Math.round((done/total)*100)}%;border-radius:20px;transition:width .3s"></div>
  </div>
</div>
<p style="font-size:13px;color:var(--muted);text-align:center;margin-bottom:16px;line-height:1.5">
  Se abrirá WhatsApp con el mensaje listo.<br>
  <b style="color:var(--dark)">Selecciona el contacto y envía.</b><br>
  Luego vuelve aquí y pulsa <b>Siguiente ▶</b>
</p>
<button class="m-primary" style="margin-bottom:10px" onclick="waQueueNext()">
  ${done===0?"📲 Abrir WhatsApp — "+firstName:"▶ Siguiente — "+firstName}
</button>
${done>0?`<button style="width:100%;padding:14px;border:none;border-radius:14px;background:#F5F5F5;color:#777;font-size:14px;font-weight:600;margin-bottom:8px" onclick="waQueueSkip()">⏭ Saltar este</button>`:""}
<button style="width:100%;padding:12px;border:2px solid #ddd;border-radius:14px;background:transparent;color:#999;font-size:13px;font-weight:600" onclick="waQueueCancel()">✕ Cancelar</button>
${remaining>1?`<div style="text-align:center;font-size:12px;color:var(--muted);margin-top:10px">Quedan ${remaining} mensaje${remaining>1?"s":""} después de este</div>`:""}`;
}

function openPreview(mid){previewMiembro(mid);}
function setReportMonth(val){DATA.reportMonth=val;save();}
function setReportYear(val){DATA.reportYear=parseInt(val);save();}
function openModal(type,extra){MODAL={type,...extra};render();}
// ══ v46.86 · AL VOLVER DE COMPARTIR (iPhone) ═══════════════════════════════════════════════════════
// Fallo real (Ángel, 03/12/2026, v46.85): tras compartir la tarjeta de bienvenida por WhatsApp, al volver la app quedaba
// congelada. La ventana seguía abierta encima de todo (capa oscura a pantalla completa) y el iPhone la dejaba sin poder
// moverse, con «Ahora no» fuera de la vista; en la app instalada, además, navigator.share a veces no responde nunca.
// Arreglo: al compartir se anota (nhSaleACompartir, lo llama arranque.js) y al volver —acabe bien, se cancele o el iPhone no
// conteste— se quitan las capas que hayan quedado, se cierra la ventana desde la que se compartió y se vuelve a pintar.
// Al volver de un enlace de WhatsApp (wa.me) solo se limpia y se vuelve a pintar, sin cerrar la ventana.
let _NH_FUERA=null; // {ts, modal, cerrar, oculta} mientras la app está en la hoja de compartir o en WhatsApp
const _NH_MODAL_COMPARTIR=new Set(["bienvenida","ayuda_ok","salida_ok","salida_opciones","pausa_ok","sim","app_tarjeta"]);
function nhSaleACompartir(cerrar){ _NH_FUERA={ts:Date.now(),modal:MODAL?MODAL.type:null,cerrar:cerrar!==false,oculta:false}; }
function _nhLimpiarCapas(){
  BUSY=false;
  document.querySelectorAll(".modal-bg.nh-sale,iframe.html2canvas-container").forEach(e=>{ try{ e.remove(); }catch(x){} });
  document.querySelectorAll("body > div").forEach(d=>{ if(d.id!=="app"&&/-9999px/.test(d.style.left||"")){ try{ d.remove(); }catch(x){} } }); // copias para hacer la imagen
  [document.body,document.documentElement].forEach(e=>{ if(!e)return; e.style.overflow=""; e.style.position=""; e.style.top=""; e.style.pointerEvents=""; e.style.touchAction=""; });
}
function nhVueltaDeCompartir(){
  if(!_NH_FUERA)return; const f=_NH_FUERA; _NH_FUERA=null;
  try{ _nhLimpiarCapas(); }catch(e){}
  if(f.cerrar&&MODAL&&MODAL.type===f.modal&&_NH_MODAL_COMPARTIR.has(MODAL.type)){ if(MODAL.type==="sim"&&typeof _simDejar==="function")_simDejar(); else closeModal(); }
  else render();
}
// Botón «✕ Cerrar» fijo arriba en las ventanas desde las que se comparte: siempre a la vista, aunque la ventana sea larga
// (el simulador no: ya tiene «← Volver» arriba)
function _nhCerrarFijoHTML(){ return MODAL&&MODAL.type!=="sim"&&_NH_MODAL_COMPARTIR.has(MODAL.type)?`<div class="modal-cerrar-fila"><button type="button" class="modal-cerrar" onclick="closeModal()">✕ Cerrar</button></div>`:""; }
function closeModal(){MODAL=null;if(typeof ALTA_VUELVE_DEC!=="undefined")ALTA_VUELVE_DEC=null;if(typeof ALTA_VUELTA_ANTES!=="undefined"){ALTA_VUELTA_ANTES=null;ALTA_ANTES_ARM=null;}render();} // v46.84: la aprobación de la vuelta (SA-8) tampoco // v46.73: la decisión del alta (SA-8) no sobrevive al cerrar

// FIX IPHONE: shareImg también carga html2canvas lazy
async function shareImg(mid){
  const loaded=await loadPDFLibs();
  if(!loaded||typeof html2canvas==="undefined"){toast("⏳ Error al cargar. Inténtalo de nuevo.");return;}
  const el=document.getElementById("card-capture-"+mid);
  if(!el){toast("Error: ficha no encontrada");return;}
  const clone=el.cloneNode(true);
  clone.style.cssText="position:fixed;left:-9999px;top:0;width:380px;background:#F5F0EB;padding:12px;";
  clone.querySelectorAll("*").forEach(n=>{n.style.overflow="visible";n.style.maxHeight="none";});
  document.body.appendChild(clone);
  _icFix(clone);
  toast("📸 Generando imagen...",4000);
  try{
    const canvas=await html2canvas(clone,{backgroundColor:"#F5F0EB",scale:2.5,useCORS:true,logging:false,width:380,windowWidth:400});
    // FIX IPHONE: eliminar clone inmediatamente tras captura, antes de procesar blob
    if(document.body.contains(clone))document.body.removeChild(clone);
    canvas.toBlob(async(blob)=>{
      if(!blob){toast("Error al generar imagen");return;}
      const file=new File([blob],`Reporte_${DATA.reportMonth}_${DATA.reportYear}.png`,{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[file]})){
        try{await navigator.share({files:[file],title:"Reporte Nuevos Horizontes"});toast("📸 Imagen enviada ✓");}
        catch(e){if(e.name!=="AbortError"){const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=file.name;a.click();URL.revokeObjectURL(url);toast("📸 Imagen descargada ✓");}}
      }else{const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=file.name;a.click();URL.revokeObjectURL(url);toast("📸 Imagen descargada ✓");}
    },"image/png");
  }catch(e){
    if(document.body.contains(clone))document.body.removeChild(clone);
    console.error(e);toast("Error al generar imagen: "+e.message);
  }
}
function setSearch(val){
  SEND_SEARCH=val;
  // Filtrar mostrando/ocultando tarjetas por CSS, SIN render() (así no se cierra el teclado)
  const t=(val||"").trim().toLowerCase();
  document.querySelectorAll('.send-card[data-envio-nombre]').forEach(card=>{
    const nom=card.getAttribute('data-envio-nombre')||"";
    card.style.display = (!t || nom.indexOf(t)>=0) ? "" : "none";
  });
}

// v47.05 · NH 48 bloque 2: lo escrito en los buscadores de Personas y Cobros se conserva al abrir una ficha y volver, al marcar
// a alguien o al cambiar de pestaña (solo en memoria; al recargar la app se vacía). Tras cada pintado se vuelve a filtrar.
let _BUSCA={asoc:"",cierre:"",app:"",tel:"",g:""}; // v47.13: también los buscadores de App de asociados y Teléfonos
function _nhBuscarOtraVez(){ try{ if(MODAL&&MODAL.type==="buscar"&&_BUSCA.g)_nhBuscaG(_BUSCA.g); [["asoc","#asoc-listas"],["cierre","#cierre-listas"],["app","#mg-app-lista"],["tel","#mg-tel-lista"]].forEach(([k,sel])=>{ if(_BUSCA[k]&&document.querySelector(sel))filtrarEnVivo(_BUSCA[k],sel); }); }catch(e){} }
function filtrarEnVivo(texto, scopeSelector){
  const q=(texto||"").toLowerCase().trim();
  const scope=document.querySelector(scopeSelector)||document;
  scope.querySelectorAll("[data-nombre]").forEach(el=>{
    const n=(el.getAttribute("data-nombre")||"").toLowerCase();
    el.style.display=(!q||n.includes(q))?"":"none";
  });
  scope.querySelectorAll("details.pl-hist").forEach(d=>{ if(q)d.open=n0(d,q); }); // v46.88 · GE-10: al buscar, el Historial se abre si alguien de dentro coincide
  function n0(d,q){ return [...d.querySelectorAll(".pl-fila[data-nombre]")].some(e=>(e.getAttribute("data-nombre")||"").toLowerCase().includes(q)); }
}

// v45.46: mientras se pinta una pantalla los datos no cambian (el render no escribe), así que lo que
// se calcula muchas veces (las cuotas del mes) se guarda solo durante ese pintado.
let _MEMO_RENDER=null;
// v45.75: pantalla ancha (tablet en horizontal u ordenador): menú a la izquierda y Cobros a dos columnas.
// Al girar la tablet o cambiar el tamaño de la ventana se vuelve a dibujar solo si se cruza ese límite.
const _NH_MQ_ANCHO=window.matchMedia?window.matchMedia("(min-width: 1000px)"):null;
function _nhAncho(){ return !!(_NH_MQ_ANCHO&&_NH_MQ_ANCHO.matches); }
if(_NH_MQ_ANCHO){ const f=()=>{ try{ if(typeof DATA!=="undefined"&&DATA)render(); }catch(e){} }; if(_NH_MQ_ANCHO.addEventListener)_NH_MQ_ANCHO.addEventListener("change",f); else if(_NH_MQ_ANCHO.addListener)_NH_MQ_ANCHO.addListener(f); }
// v45.87: la letra de las dos apps sigue el tamaño de texto del iPhone (Ajustes › Pantalla y brillo ›
// Tamaño del texto). Safari no agranda solo las páginas web, así que se lee el tamaño del sistema
// (-apple-system-body: 17 px con el tamaño normal) y se agranda toda la pantalla la MITAD de lo que
// crece la letra del iPhone (v45.88, Ángel: entera se veía demasiado grande), entre 1 y 1,2. En Android lo hace ya Chrome. «Texto grande» sigue
// valiendo en la app del administrador: se usa lo mayor de los dos.
let _NH_LETRA_SIS=null;
function nhLetraSistema(){
  if(typeof window.NH_LETRA_PRUEBA==="number") return window.NH_LETRA_PRUEBA; // solo pruebas
  if(_NH_LETRA_SIS!==null) return _NH_LETRA_SIS;
  let e=1;
  try{
    if(window.CSS&&CSS.supports&&CSS.supports("font","-apple-system-body")&&document.body){
      const x=document.createElement("span"); x.textContent="A";
      x.style.cssText="font:-apple-system-body;position:absolute;visibility:hidden;pointer-events:none;left:-99px;top:0";
      document.body.appendChild(x); const fs=parseFloat(getComputedStyle(x).fontSize); x.remove();
      if(fs>0) e=1+(fs/17-1)/2;
    }
  }catch(err){}
  _NH_LETRA_SIS=Math.round(Math.min(1.2,Math.max(1,e))*100)/100;
  return _NH_LETRA_SIS;
}
// v47.05 · NH 48 bloque 2: dónde estabas en cada pantalla (solo en memoria, nunca en DATA ni en la nube). Al cambiar de
// pantalla, _renderPantalla apunta la posición de la que dejas; al volver a ella desde el menú de abajo, vuelves a ese sitio.
// Tocar la pestaña en la que ya estás sube arriba (como en el iPhone). Ficha y grupo abierto cuentan como pantallas aparte.
let _Y_VISTA={}, _VISTA_ANT=null;
// v47.13 · NH 48b bloque 5: App de asociados, Teléfonos y Permanencias se abren desde Más en una pantalla propia, con
// «← Más» arriba (MAS_SUB: "app" | "tel" | "perm"; solo memoria). Los demás apartados de Más siguen siendo desplegables.
let MAS_SUB=null;
const _MAS_SUB_TIT={app:"📱 App de asociados",tel:"📞 Teléfonos",perm:"⏳ Permanencias"}, _MAS_SUB_NOM={app:"App de asociados",tel:"Teléfonos",perm:"Permanencias"};
function nhMasIr(k){ if(!_MAS_SUB_TIT[k])return; FICHA_ID=null; TAB="manage"; MAS_SUB=k; render(); window.scrollTo(0,0); }
function _masSubHTML(asocAll,tercAll){
  let s="";
  try{ s=MAS_SUB==="app"?appAsociadosGestionHTML():MAS_SUB==="tel"?telefonosGestionHTML(asocAll,tercAll):permanenciasGestionHTML(); }catch(e){ console.error("[NH] Más:",e); }
  s=s.replace(/^\s*<div class="mg-acc-head"[\s\S]*?<\/div>/,""); // el título ya va en la barra de arriba
  return barraVolverHTML("nhVolver()",escH(nhVolverTxt()),_MAS_SUB_TIT[MAS_SUB])+`<div class="mas-sub">${s}</div>`;
}
function _nhVista(){
  if(FICHA_ID)return "ficha:"+FICHA_ID;
  if(TAB==="manage"&&MAS_SUB)return "mas:"+MAS_SUB;
  if(TAB==="mes"){ const g=gruposCierre().find(x=>!!DESP["grupo-"+x.id]); if(g)return "grupo:"+g.id; }
  return TAB;
}
// v47.06 · NH 48 bloque 3: el recorrido (_PILA_NAV, solo en memoria). Cada cambio de pantalla apunta la que dejas; si vuelves a la
// que está arriba del montón (con «← …», cerrando un grupo o desde el menú), se quita en vez de añadirse. «Inicio» abajo lo vacía.
let _PILA_NAV=[], _EST_ANT=null;
function _nhEstadoVista(){ const g=TAB==="mes"&&!FICHA_ID?gruposCierre().find(x=>!!DESP["grupo-"+x.id]):null; return {v:_nhVista(),TAB,FICHA_ID,FICHA_TAB,gid:g?g.id:null,lista:_TAB_LISTA,sub:TAB==="manage"?MAS_SUB:null}; }
function _nhApuntarVista(){ if(TAB!=="manage"&&!FICHA_ID)MAS_SUB=null; const v=_nhVista(); if(v!==_VISTA_ANT){
    if(_VISTA_ANT!=null){ _Y_VISTA[_VISTA_ANT]=window.scrollY||0;
      const top=_PILA_NAV[_PILA_NAV.length-1];
      if(top&&top.v===v)_PILA_NAV.pop(); else if(_EST_ANT){ _PILA_NAV.push(Object.assign({},_EST_ANT,{y:window.scrollY||0})); if(_PILA_NAV.length>30)_PILA_NAV.shift(); } }
    _VISTA_ANT=v; }
  _EST_ANT=_nhEstadoVista(); }
// v47.08 · NH 48 bloque 5: los desplegables de Más. Solo uno abierto a la vez (al abrir uno se cierran los demás de Más); al abrirlo,
// su título sube arriba y se queda fijo mientras lo recorres, con «Cerrar»; y al final del apartado, «▲ Cerrar este apartado».
// Los de dentro (p. ej. «Enlaces por persona» en App de asociados) no cambian. Solo memoria y lo que se ve; no toca DATA.
const _MG_SOLO_UNO=["mg-copia","mg-cfg","mg-chq","mg-gas","mg-aut"]; // v47.13: App de asociados, Permanencias y Teléfonos ya no son desplegables
function _nhMasCabeza(k){ return [...document.querySelectorAll(".mg-acc-head")].find(e=>(e.getAttribute("onclick")||"").indexOf("nhMasDesp('"+k+"')")>=0)||null; }
function nhMasDesp(k){
  const abrir=!DESP[k]; if(abrir)_MG_SOLO_UNO.forEach(x=>{ if(x!==k&&DESP[x])DESP[x]=false; });
  DESP[k]=abrir; render();
  const h=_nhMasCabeza(k); if(!h)return;
  const r=h.getBoundingClientRect(), arriba=parseFloat(getComputedStyle(h).top)||0;
  if(abrir||r.top<0)window.scrollBy(0,r.top-arriba-(abrir?0:8));
}
function _nhMasFijas(){ try{
  _MG_SOLO_UNO.forEach(k=>{ if(!DESP[k])return; const h=_nhMasCabeza(k); if(!h||h.parentElement.classList.contains("mg-sec-ab"))return;
    const c=h.nextElementSibling, w=document.createElement("div"); w.className="mg-sec-ab"; h.before(w); w.appendChild(h);
    if(c&&!c.matches(".mg-acc-head,.mas-sec,.mg-audit"))w.appendChild(c);
    h.classList.add("mg-fija");
    const b=document.createElement("button"); b.type="button"; b.className="mg-cerrar-fin"; b.textContent="▲ Cerrar este apartado"; b.onclick=()=>nhMasDesp(k); w.appendChild(b); });
}catch(e){} }
// v47.07 · NH 48 bloque 4: el Atrás del navegador (gesto o botón del móvil) hace lo mismo que «← Volver», en este orden: cierra la
// ventana abierta (si tiene datos escritos, pide pulsar otra vez), sale de «Ver como lo ve» o del documento, retrocede un paso del
// recorrido, va a Inicio y, en Inicio, avisa: «Pulsa Atrás otra vez para salir». Hay UNA sola entrada propia en el historial
// ({nhSim:1,nhNav:1}, la misma que usaba el simulador desde la v46.68); se pone al tocar la pantalla y tras cada Atrás atendido.
// La app NUNCA llama a history.back(): uno de más sacaría de la app.
function nhGuardaAtras(){ try{ if(!(history.state&&history.state.nhSim))history.pushState({nhSim:1,nhNav:1},""); }catch(e){} }
let _NH_DATOS_ARM=0;
function _nhVentanaConDatos(){ if(MODAL&&MODAL.type==="buscar")return false; const r=document.querySelector(".modal-bg .modal-sheet"); if(!r)return false;
  return [...r.querySelectorAll("input,textarea,select")].some(el=>{ if(el.type==="checkbox"||el.type==="radio")return el.checked!==el.defaultChecked;
    if(el.tagName==="SELECT")return [...el.options].some(o=>o.selected!==o.defaultSelected); if(el.type==="range"||el.type==="hidden")return false; return el.value!==el.defaultValue; }); }
function nhAtrasNavegador(){
  const ahora=Date.now();
  if(MODAL){
    if(MODAL.type==="sim"){ _simDejar(); nhGuardaAtras(); return; }
    if(_nhVentanaConDatos()&&ahora-_NH_DATOS_ARM>5000){ _NH_DATOS_ARM=ahora; toast("Tienes datos sin guardar. Pulsa Atrás otra vez para cerrar sin guardar.",5000); nhGuardaAtras(); return; }
    _NH_DATOS_ARM=0; closeModal(); nhGuardaAtras(); return; }
  if(VISTA_ASOC){ salirVistaAsoc(); nhGuardaAtras(); return; }
  if(DOC_IMP){ cerrarDocImp(); nhGuardaAtras(); return; }
  if(_PILA_NAV.length){ nhVolver(); nhGuardaAtras(); return; }
  if(TAB!=="inicio"||FICHA_ID){ navIr("inicio"); nhGuardaAtras(); return; }
  toast("Pulsa Atrás otra vez para salir de la app",3000); // sin entrada propia: el siguiente Atrás sale
}
// Nombre de la pantalla a la que lleva «← …»
function nhVolverTxt(){ const e=_PILA_NAV[_PILA_NAV.length-1]; if(!e)return "Inicio";
  if(e.FICHA_ID){ const m=DATA.members.find(x=>x.id===e.FICHA_ID); return m?nombreCorto(m):"Personas"; }
  if(e.sub&&_MAS_SUB_NOM[e.sub])return _MAS_SUB_NOM[e.sub];
  if(e.gid){ const g=gruposCierre().find(x=>x.id===e.gid), p=g&&DATA.members.find(x=>x.id===g.principalId); return p?"Grupo de "+nombreCorto(p):"Cobros"; }
  return ({inicio:"Inicio",mes:"Cobros",asociados:"Personas",ayudas:"Ayudas",manage:"Más",historico:"Histórico",torre:"Torre"})[e.TAB]||"Inicio"; }
// «← …»: un paso atrás, al sitio donde estabas
function nhVolver(){ const e=_PILA_NAV[_PILA_NAV.length-1]||{TAB:"inicio",y:0};
  gruposCierre().forEach(g=>{ if(DESP["grupo-"+g.id])DESP["grupo-"+g.id]=false; }); CG_FORM=null;
  TAB=e.TAB||"inicio"; FICHA_ID=e.FICHA_ID||null; if(e.FICHA_ID)FICHA_TAB=e.FICHA_TAB||"resumen"; if(e.gid)DESP["grupo-"+e.gid]=true; _TAB_LISTA=e.lista||null; MAS_SUB=e.sub||null;
  if(TAB==="manage"&&typeof irGestion==="function"){ irGestion(); } else render();
  window.scrollTo(0,e.y||0); }
function navIr(tab){
  const act=(TAB==="historico"||TAB==="torre")?"manage":TAB, enSuLista=act===tab&&!FICHA_ID&&TAB!=="historico"&&TAB!=="torre";
  const grAb=TAB==="mes"?gruposCierre().find(x=>!!DESP["grupo-"+x.id]):null;
  _TAB_LISTA=null;
  const enSub=TAB==="manage"&&!!MAS_SUB&&!FICHA_ID; MAS_SUB=null;
  if(enSub&&tab==="manage"){ irGestion(); window.scrollTo(0,_Y_VISTA["manage"]||0); return; } // v47.13: desde App de asociados, Teléfonos o Permanencias, «Más» vuelve a la lista de Más
  if(enSuLista&&grAb){ DESP["grupo-"+grAb.id]=false; CG_FORM=null; render(); window.scrollTo(0,_Y_GRUPOS||0); return; } // en un grupo abierto: a la lista de grupos
  if(tab==="manage"){ FICHA_ID=null; irGestion(); } else { TAB=tab; FICHA_ID=null; render(); }
  if(tab==="inicio")_PILA_NAV=[]; // v47.06: Inicio, abajo, empieza el recorrido de cero
  window.scrollTo(0,enSuLista?0:(_Y_VISTA[_nhVista()]||0));
}
// v47.14 · NH 48c bloque 1: buscador desde cualquier pantalla (lupa arriba, en la cabecera). Ventana «buscar» (MODAL), con la
// lista de todas las personas ya pintada y oculta: al escribir se filtra sin volver a pintar (el teclado no se cierra). Sin
// acentos ni mayúsculas («angel» encuentra «Ángel»). Desde cada persona: su ficha, sus aportes, sus ayudas o copiar su enlace.
// Al abrir la ficha, «← Volver» y el Atrás del móvil vuelven a donde estabas (el recorrido de la v47.06). Solo lee DATA.
function _nhSinAcentos(t){ return String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""); }
function nhBuscarAbrir(){ _BUSCA.g=""; openModal("buscar"); const i=document.getElementById("busca-g"); if(i)i.focus(); } // el foco, en el mismo toque: así el iPhone abre el teclado
function _nhBuscaG(t){
  const q=_nhSinAcentos(t).trim(), cont=document.getElementById("busca-g-res"); if(!cont)return;
  let n=0; cont.querySelectorAll(".bg-fila").forEach(f=>{ const v=!!q&&f.getAttribute("data-n").includes(q); f.style.display=v?"":"none"; if(v)n++; });
  const ay=document.getElementById("busca-g-vacio"); if(ay)ay.textContent=!q?"Escribe parte del nombre.":n?"":"No hay nadie con ese nombre.";
  if(ay)ay.style.display=!q||!n?"":"none";
  const rec=document.getElementById("busca-g-rec"); if(rec)rec.style.display=q?"none":""; // v47.15
}
// v47.17 · NH 48c bloque 5: no perder lo escrito. Mientras rellenas un formulario, lo escrito se guarda en este teléfono
// (localStorage «nh-borrador», nunca en la nube). Si el iPhone cierra la app (p. ej. mientras miras WhatsApp), al volver
// a abrirla sale «Tenías a medias: … · Seguir · Descartar». «Seguir» vuelve a abrir el formulario y lo rellena; NUNCA
// guarda nada: lo guardas tú, como siempre. El borrador se borra al guardar, cancelar o cerrar el formulario, al
// «Descartar» y a las 24 horas. No se usa al ver una ficha (?socio=), al ver la app como un asociado ni con &adm=1.
// Administrador: las ventanas de la lista _NH_BORR_TIPOS y la «Nueva solicitud» de Ayudas (se copian sus casillas).
// Asociados: la persona autorizada, el cambio de la solicitud y «Pedir una ayuda» del simulador (con el comentario).
const _NH_BORR_MAX=24*3600e3;
// v47.18 (NH 49 bloque 1): cada app en su propio hueco. Las dos están en la misma dirección y comparten lo guardado en el
// teléfono: con un solo «nh-borrador», al abrir una app se borraba lo que la otra tenía a medias.
function _nhBorrClave(){ return _nhBorrAso()?"nha-borrador":"nh-borrador"; }
const _NH_BORR_TIPOS={member:"Alta de persona",baja:"Baja",puntual:"Aporte puntual",extra:"Aporte extra",referido:"Referido",ciclo:"Cambio de permanencia",avalista:"Avalista",pausa:"Pausa",retirada:"Retirada",telefono:"Teléfono",autorizado:"Persona autorizada",nombre:"Cambio de nombre",editloan:"Corregir una ayuda",cierreloan:"Cerrar una ayuda",histloan:"Ayuda antigua",soltemporal:"Aporte temporal",solvarias:"Varias solicitudes"};
let _nhBorrListo=false, _nhBorrToc=null, _nhBorrT=null, _nhBorrRest=false;
const _nhBorrAso=()=>typeof NHA!=="undefined";
function _nhBorrFuera(){ if(_nhBorrAso())return !!(typeof NHA_ADM!=="undefined"&&NHA_ADM); // en la app de asociados VISTA_ASOC es la propia persona
  return !!((typeof READONLY_ID!=="undefined"&&READONLY_ID)||(typeof VISTA_ASOC!=="undefined"&&VISTA_ASOC)||(typeof DOC_IMP!=="undefined"&&DOC_IMP)); }
function _nhBorrLeer(){ try{ const d=JSON.parse(localStorage.getItem(_nhBorrClave())||"null"); return d&&typeof d==="object"&&d.k?d:null; }catch(e){ return null; } }
function _nhBorrQuitar(){ try{ localStorage.removeItem(_nhBorrClave()); }catch(e){} }
function _nhBorrRaiz(){ if(_nhBorrAso())return null;
  if(MODAL&&_NH_BORR_TIPOS[MODAL.type])return document.querySelector(".modal-bg .modal-sheet");
  if(!MODAL&&TAB==="ayudas"&&typeof SOL_FORM!=="undefined"&&SOL_FORM)return document.getElementById("so-form"); return null; }
function _nhBorrClase(){ // qué formulario está abierto ahora (o null)
  if(_nhBorrAso()){ if(!NHA.m)return null; if(NHA.confForm)return "a:conf"; if(NHA.solCam)return "a:cam";
    if(NHA.pant==="simular"&&typeof SIM!=="undefined"&&SIM&&SIM.tab==="ayuda")return "a:pedir"; return null; }
  if(MODAL&&_NH_BORR_TIPOS[MODAL.type])return "m:"+MODAL.type;
  if(!MODAL&&TAB==="ayudas"&&typeof SOL_FORM!=="undefined"&&SOL_FORM)return "sol"; return null; }
const _NH_BORR_ASO_TIT={"a:conf":"Tu persona autorizada","a:cam":"Cambiar tu solicitud","a:pedir":"Pedir una ayuda"};
function _nhBorrTitulo(k){ return k==="sol"?"Nueva solicitud de ayuda":k.startsWith("m:")?(_NH_BORR_TIPOS[k.slice(2)]||"Un formulario"):(_NH_BORR_ASO_TIT[k]||"Un formulario"); }
function _nhBorrFoto(k){ // lo escrito ahora, o null si no hay nada que guardar
  if(_nhBorrAso()){ const b={k,t:Date.now(),cod:NHA.codigo||"",pant:NHA.pant};
    if(k==="a:conf"){ b.txt=NHA.confTxt||""; return b.txt.trim()?b:null; }
    if(k==="a:cam"){ b.cap=NHA.solCapTxt!=null?NHA.solCapTxt:null; b.n=NHA.solN||null; return b.cap!=null||b.n?b:null; }
    if(k==="a:pedir"){ if(!(typeof nhaSimListo==="function"&&nhaSimListo()))return null; const t=document.getElementById("nha-nota");
      Object.assign(b,{cap:SIM.cap,n:SIM.n,ciclo:SIM.ciclo,ap:SIM.ap,nota:t?t.value:""}); return b.nota.trim()?b:null; } return null; } // solo si ha escrito un comentario: mover el simulador no es «escribir»
  if(_nhBorrToc!==k)return null; const r=_nhBorrRaiz(); if(!r)return null;
  const c=[], bs=[]; r.querySelectorAll("input,select,textarea").forEach((e,i)=>{ if(/^(search|hidden|file|password|button|submit)$/.test(e.type))return; c.push({i,id:e.id||"",v:(e.type==="checkbox"||e.type==="radio")?e.checked:e.value}); });
  r.querySelectorAll("button").forEach((e,i)=>{ const oc=e.getAttribute("onclick")||""; if((e.classList.contains("active")||e.classList.contains("on"))&&!/Submit|uardar|closeModal|save\(|confirmar|otorgar/i.test(oc)&&!e.classList.contains("m-primary"))bs.push(i); });
  let modal=null; try{ modal=MODAL?JSON.parse(JSON.stringify(MODAL)):null; }catch(e){ return null; }
  return {k,t:Date.now(),tab:TAB,ficha:FICHA_ID||null,modal,c,b:bs}; }
function _nhBorrGuardar(){ clearTimeout(_nhBorrT); _nhBorrT=null; if(!_nhBorrListo||_nhBorrRest||_nhBorrFuera())return; const k=_nhBorrClase(); if(!k)return;
  const f=_nhBorrFoto(k); if(!f)return; try{ localStorage.setItem(_nhBorrClave(),JSON.stringify(f)); }catch(e){} }
function _nhBorrPronto(ev){ if(!_nhBorrListo||_nhBorrFuera())return; const k=_nhBorrClase(); if(!k)return;
  if(!_nhBorrAso()){ const r=_nhBorrRaiz(); if(!r||!ev||!r.contains(ev.target))return; if(ev.type!=="click")_nhBorrToc=k; else if(_nhBorrToc!==k)return; }
  clearTimeout(_nhBorrT); _nhBorrT=setTimeout(_nhBorrGuardar,ev&&ev.type==="click"?80:400); }
document.addEventListener("input",_nhBorrPronto,true); document.addEventListener("change",_nhBorrPronto,true); document.addEventListener("click",_nhBorrPronto,true);
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden"&&_nhBorrT)_nhBorrGuardar(); });
window.addEventListener("pagehide",()=>{ if(_nhBorrT)_nhBorrGuardar(); });
function _nhBorrRevisar(){ // tras cada pintado: al empezar, ofrece el borrador; después, lo borra si ese formulario ya no está abierto
  try{
    if(!_nhBorrListo){ if(_nhBorrFuera()){ _nhBorrListo=true; return; } if(_nhBorrAso()&&!NHA.m)return; if(!_nhBorrAso()&&!(DATA&&DATA.members))return;
      const d=_nhBorrLeer(), mal=!d||!(Date.now()-d.t<_NH_BORR_MAX&&Date.now()-d.t>-6e4)||(_nhBorrAso()?!/^a:/.test(d.k)||d.cod!==(NHA.codigo||""):/^a:/.test(d.k));
      if(mal){ _nhBorrQuitar(); _nhBorrListo=true; return; } _nhBorrOferta(d); return; }
    if(_nhBorrRest)return; const k=_nhBorrClase(); if(k!==_nhBorrToc&&!_nhBorrAso())_nhBorrToc=null;
    const d=_nhBorrLeer(); if(d&&(d.k!==k||(_nhBorrAso()&&!_nhBorrFoto(k)))){ _nhBorrQuitar(); } // otro formulario, o ya no hay nada escrito
  }catch(e){}
}
function _nhBorrHace(t){ const m=Math.max(0,Math.round((Date.now()-t)/6e4)); return m<1?"hace un momento":m<60?`hace ${m} min`:`hace ${Math.round(m/60)} h`; }
function _nhBorrOferta(d){ if(document.getElementById("nh-borr"))return; const x=document.createElement("div"); x.id="nh-borr"; x.className="nh-borr"; x.setAttribute("role","alertdialog"); x.setAttribute("aria-label","Tenías algo a medias");
  x.innerHTML=`<div class="nh-borr-t">💾 Tenías a medias: <b>${escH(_nhBorrTitulo(d.k))}</b> <span>(${_nhBorrHace(d.t)})</span></div><div class="nh-borr-bs"><button type="button" class="nh-borr-si" onclick="nhBorradorSeguir()">Seguir</button><button type="button" class="nh-borr-no" onclick="nhBorradorDescartar()">Descartar</button></div>`;
  document.body.appendChild(x); _nhSubirPronto(); }
function _nhBorrCerrarOferta(){ const x=document.getElementById("nh-borr"); if(x)x.remove(); _nhBorrListo=true; _nhSubirPronto(); }
function nhBorradorDescartar(){ _nhBorrQuitar(); _nhBorrCerrarOferta(); toast("Descartado"); }
function nhBorradorSeguir(){
  const d=_nhBorrLeer(); _nhBorrCerrarOferta(); if(!d)return; _nhBorrRest=true;
  try{
    if(_nhBorrAso()){
      if(d.k==="a:pedir"){ abrirSimulador(NHA.m.id,"ayuda"); Object.assign(SIM,{cap:d.cap,n:d.n,ciclo:d.ciclo,ap:d.ap,tocCap:true,tocN:true}); render(); const t=document.getElementById("nha-nota"); if(t)t.value=d.nota||""; }
      else { if(d.pant&&d.pant!==NHA.pant)nhaIr(d.pant,1);
        if(d.k==="a:conf"){ Object.assign(NHA,{confForm:true,confTxt:d.txt||"",confArm:false}); }
        if(d.k==="a:cam"){ Object.assign(NHA,{solCam:true,solCamArm:null,solCapTxt:d.cap,solN:d.n}); } render(); }
    } else {
      TAB=d.tab||TAB; FICHA_ID=d.ficha||null; if(d.k==="sol"){ MODAL=null; SOL_FORM=true; } else MODAL=d.modal; render();
      const R=()=>_nhBorrRaiz(); if(!R())throw 0;
      (d.b||[]).forEach(i=>{ const x=R()&&R().querySelectorAll("button")[i]; if(x&&!x.classList.contains("active")&&!x.classList.contains("on"))x.click(); });
      (d.c||[]).forEach(f=>{ const r=R(); if(!r)return; const e=(f.id&&r.querySelector("#"+CSS.escape(f.id)))||r.querySelectorAll("input,select,textarea")[f.i]; if(!e)return;
        if(e.type==="checkbox"||e.type==="radio"){ if(e.checked!==f.v){ e.checked=!!f.v; e.dispatchEvent(new Event("change",{bubbles:true})); } return; }
        if(e.value===f.v)return; if(e.tagName==="SELECT"&&![...e.options].some(o=>o.value===f.v))return;
        e.value=f.v; e.dispatchEvent(new Event("input",{bubbles:true})); e.dispatchEvent(new Event("change",{bubbles:true})); });
      _nhBorrToc=d.k;
    }
    toast("Está como lo dejaste. Revísalo y guarda ✓",3500);
  }catch(e){ toast("No se pudo volver a abrir. Empieza de nuevo, por favor.",4000); }
  finally{ _nhBorrRest=false; _nhBorrGuardar(); }
}
// v47.16 · NH 48c bloque 4: botón «↑ Arriba» para las pantallas largas, en las dos apps (este archivo lo cargan las dos).
// Un solo botón, fuera de #app (los pintados no lo borran). Sale cuando has bajado más de dos pantallas y se va al
// volver arriba. Se coloca justo encima del menú de abajo (lo mide), y no sale con una ventana abierta, un documento
// del mes, el aviso de versión nueva ni el teclado abierto. Solo mueve la pantalla.
let _NH_SUBIR=null, _nhSubirPend=false;
function _nhSubirEl(){
  if(_NH_SUBIR&&document.body.contains(_NH_SUBIR))return _NH_SUBIR;
  const b=document.createElement("button"); b.type="button"; b.className="nh-subir"; b.setAttribute("aria-label","Volver arriba");
  b.innerHTML=`<span aria-hidden="true">↑</span><span class="nh-subir-t">Arriba</span>`;
  b.onclick=()=>{ const suave=!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches); try{ window.scrollTo({top:0,behavior:suave?"smooth":"auto"}); }catch(e){ window.scrollTo(0,0); } };
  document.body.appendChild(b); _NH_SUBIR=b; return b;
}
function _nhSubir(){
  try{
    const b=_nhSubirEl(), vv=window.visualViewport, teclado=vv&&vv.height<innerHeight*0.75;
    const tapa=document.querySelector(".modal-bg,.nha-inst-panel,.update-banner.show,.nha-upd,.doc-a4,.nh-borr")||teclado||document.body.classList.contains("doc-abierto");
    const ver=!tapa&&(window.scrollY||0)>innerHeight*2;
    if(ver){ // el menú de abajo (en el ordenador es la barra de la izquierda: esa no cuenta)
      const r=[...document.querySelectorAll(".nav-inf,.nha-nav")].map(n=>n.getBoundingClientRect()).find(r=>r.height>0&&r.top>innerHeight/2&&r.top<innerHeight);
      const abajo=r?innerHeight-r.top+12:20;
      b.style.bottom=Math.round(abajo)+"px"; }
    b.classList.toggle("ver",ver); b.tabIndex=ver?0:-1;
  }catch(e){}
}
function _nhSubirPronto(){ if(_nhSubirPend)return; _nhSubirPend=true; requestAnimationFrame(()=>{ _nhSubirPend=false; _nhSubir(); }); }
window.addEventListener("scroll",_nhSubirPronto,{passive:true});
window.addEventListener("resize",_nhSubirPronto);
if(window.visualViewport)visualViewport.addEventListener("resize",_nhSubirPronto);
// v47.15 · NH 48c bloque 2: las últimas 5 personas abiertas (su ficha). Solo el código interno de cada una, en este
// teléfono (localStorage «nh-recientes»), nunca en la nube. Salen en Inicio y arriba del buscador; un toque abre su ficha.
const _NH_REC_CLAVE="nh-recientes";
function _nhApuntarReciente(mid){ try{ if(READONLY_ID||VISTA_ASOC||!mid)return; let l=JSON.parse(localStorage.getItem(_NH_REC_CLAVE)||"[]"); if(!Array.isArray(l))l=[]; l=[mid].concat(l.filter(x=>x!==mid)).slice(0,5); localStorage.setItem(_NH_REC_CLAVE,JSON.stringify(l)); }catch(e){} }
function nhRecientes(){ let l=[]; try{ l=JSON.parse(localStorage.getItem(_NH_REC_CLAVE)||"[]"); }catch(e){} if(!Array.isArray(l))return []; return l.map(id=>DATA.members.find(m=>m.id===id)).filter(Boolean).slice(0,5); }
function recientesHTML(pre){
  const L=nhRecientes(); if(!L.length)return "";
  const nc=L.map(nombreCorto), nom=(m,i)=>nc.filter(x=>x===nc[i]).length>1?m.name:nc[i]; // si dos se llaman igual en corto, el nombre entero
  return `<div class="nh-recientes${pre?" "+pre+"-recientes":""}"><div class="nh-rec-tit">🕒 Últimas personas</div><div class="nh-rec-lista">${L.map((m,i)=>`<button type="button" class="nh-rec-b" onclick="MODAL=null;openFicha('${esc(m.id)}')">${escH(nom(m,i))}</button>`).join("")}</div></div>`;
}
function _nhBuscaIr(mid,tab){ MODAL=null; openFicha(mid); if(tab&&tab!=="resumen"){ FICHA_TAB=tab; render(); window.scrollTo(0,0); } }
function buscarModalHTML(){
  const L=DATA.members.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),"es"));
  const fila=m=>{ const terc=m.type==="tercero", sal=!!m.baja, enl=tieneFichaApp(m)&&m.codigoApp;
    const tipo=sal?"Salió":terc?"Tercero":"Asociado";
    const b=(fn,ic,txt)=>`<button type="button" class="bg-b" onclick="${fn}">${ic} ${txt}</button>`;
    return `<div class="bg-fila" data-n="${escH(_nhSinAcentos(m.name+" "+(m.nombreCorto||"")))}" style="display:none">
      <div class="bg-nom">${escH(m.name)} <span class="bg-tipo${sal?" sal":terc?" ter":""}">${tipo}</span></div>
      <div class="bg-bs">${b(`_nhBuscaIr('${esc(m.id)}','resumen')`,"👤","Ficha")}${terc?"":b(`_nhBuscaIr('${esc(m.id)}','aportes')`,"💰","Aportes")}${b(`_nhBuscaIr('${esc(m.id)}','ayudas')`,"🤝","Ayudas")}${enl?b(`copiarEnlaceApp('${esc(m.id)}')`,"🔗","Copiar enlace"):""}</div></div>`; };
  return `<div class="modal-title">🔍 Buscar persona</div>
    <input id="busca-g" class="bg-input" type="search" inputmode="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Nombre o parte del nombre" value="${escH(_BUSCA.g||"")}" oninput="_BUSCA.g=this.value;_nhBuscaG(this.value)">
    <div id="busca-g-rec"${_BUSCA.g?' style="display:none"':""}>${recientesHTML("bg")}</div>
    <div id="busca-g-vacio" class="bg-vacio">Escribe parte del nombre.</div>
    <div id="busca-g-res">${L.map(fila).join("")}</div>`;
}
// v47.04 · NH 48 bloque 1: barra fija arriba con «← Volver» y el nombre de la pantalla (css .nh-barra-volver). titulo ya escapado.
function barraVolverHTML(accion,txt,titulo){
  return `<div class="nh-barra-volver"><button class="nh-bv-btn" onclick="${accion}">← ${txt}</button>${titulo?`<div class="nh-bv-tit">${titulo}</div>`:""}</div>`;
}
// v47.11 · NH 48b bloque 3: «Tamaño de letra» en Más (Normal · Grande +15 % · Muy grande +30 %), guardado solo en este
// teléfono (administrador: nh-letra; asociados: nha-letra, para que no se mezclen en el mismo móvil). Manda lo mayor entre
// lo elegido y el tamaño del iPhone. Quien tenía «Texto grande» (nh-texto-grande, v45.39) empieza en Grande.
const NH_LETRAS=[[1,"Normal"],[1.15,"Grande"],[1.3,"Muy grande"]];
function _nhLetraClave(){ return window.NH_ES_APP_ASOCIADOS?"nha-letra":"nh-letra"; }
function nhLetraElegida(){
  try{ const g=localStorage.getItem(_nhLetraClave());
    if(g!==null){ const v=parseFloat(g); return v===1.15||v===1.3?v:1; }
    if(!window.NH_ES_APP_ASOCIADOS&&localStorage.getItem("nh-texto-grande")==="1")return 1.15;
  }catch(e){}
  return 1;
}
function nhCambiarLetra(v){
  try{ localStorage.setItem(_nhLetraClave(),String(v)); }catch(e){}
  render(); const n=NH_LETRAS.find(x=>x[0]===v); toast("Letra: "+(n?n[1]:"Normal"));
}
function tamanoLetraHTML(){
  const el=nhLetraElegida(), sis=nhLetraSistema();
  return `<div class="nh-letra-sel" role="group" aria-label="Tamaño de letra">${NH_LETRAS.map(([v,t],i)=>`<button type="button" class="${el===v?"on":""}" aria-pressed="${el===v}" onclick="nhCambiarLetra(${v})"><span class="nh-letra-aa" style="font-size:${[15,19,23][i]}px" aria-hidden="true">Aa</span><span>${t}</span></button>`).join("")}</div>`
    +(sis>el?`<div class="nh-letra-nota">Tu iPhone ya tiene la letra más grande, y aquí manda la mayor de las dos.</div>`:"");
}
function nhEscalaLetra(){
  let e=nhLetraSistema();
  try{ const usa=window.NH_ES_APP_ASOCIADOS?!(typeof NHA_ADM!=="undefined"&&NHA_ADM):document.body.classList.contains("nh-grande"); // «Ver como lo ve»: sin lo elegido aquí
    if(usa)e=Math.max(e,nhLetraElegida()); }catch(err){}
  return e;
}
function _nhAplicarLetra(){
  const a=document.getElementById("app"); if(!a)return;
  const e=nhEscalaLetra(), v=e>1?String(e):"";
  if(a.style.zoom!==v)a.style.zoom=v;
  document.documentElement.classList.toggle("nh-letra-g",e>=1.08);
  document.documentElement.classList.toggle("nh-letra-mg",e>=1.3);
}
// al volver a la app (por si se cambió el tamaño del texto en Ajustes) se mide otra vez
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState!=="visible")return; const antes=_NH_LETRA_SIS; _NH_LETRA_SIS=null; if(nhLetraSistema()!==antes){ try{ if(typeof DATA!=="undefined"&&DATA)render(); }catch(e){} } });
// v45.89: accesibilidad básica (WCAG 2.2 AA) sin cambiar el aspecto. Tras cada pintado:
//  · los interruptores de «pagado» dicen qué marcan («Marcar pagado: Aporte · Karla España») y si están marcados;
//  · los campos sin nombre toman el de su etiqueta de encima (selectores, deslizadores del simulador…);
//  · las ventanas que suben desde abajo se anuncian como ventana, reciben el foco al abrirse,
//    se cierran con Esc (si se pueden cerrar tocando fuera) y al cerrarse el foco vuelve al botón que las abrió.
let _NH_TOQUE=null, _NH_VENT_ABIERTA=false, _NH_VENT_ORIGEN=null;
document.addEventListener("click",e=>{ const t=e.target&&e.target.closest?e.target.closest("button,a,[onclick]"):null; if(t&&!t.classList.contains("modal-bg")) _NH_TOQUE=t.getAttribute("onclick"); },true);
document.addEventListener("keydown",e=>{ if(e.key!=="Escape")return; const bg=document.querySelector(".modal-bg[onclick]"); if(bg){ e.preventDefault(); bg.click(); } });
function _nhTxtEtiqueta(el){
  if(!el)return "";
  let t="";
  if(el.tagName==="LABEL"||el.classList.contains("m-label")){ const c=el.cloneNode(true); c.querySelectorAll("b,span,small,select,input").forEach(x=>x.remove()); t=c.textContent; }
  else t=el.textContent;
  t=(t||"").replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu,"").replace(/\s+/g," ").replace(/^[·•\s]+|[·•\s]+$/g,"").trim();
  return t.length>1&&t.length<=80?t:"";
}
function _nhEtiquetarCampos(raiz){
  raiz.querySelectorAll('select,textarea,input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=button])').forEach(el=>{
    if(el.hasAttribute("aria-label")||el.hasAttribute("aria-labelledby")||el.closest("label"))return;
    if(el.id){ try{ if(document.querySelector('label[for="'+CSS.escape(el.id)+'"]'))return; }catch(e){} }
    // orden: título del campo › etiqueta de encima › texto de ayuda dentro › texto de encima › primera opción
    let n=el.getAttribute("title")||"", p=el.previousElementSibling, cerca="";
    for(let i=0;i<3&&p&&!n;i++,p=p.previousElementSibling){ if(p.matches("select,input,textarea,button"))break; if(p.tagName==="LABEL"||p.classList.contains("m-label")){ n=_nhTxtEtiqueta(p); break; } if(i===0&&!p.classList.contains("modal-title")) cerca=_nhTxtEtiqueta(p); }
    if(!n) n=el.getAttribute("placeholder")||cerca;
    if(!n&&el.parentElement) n=_nhTxtEtiqueta(el.parentElement.previousElementSibling);
    if(!n&&el.tagName==="SELECT"&&el.options.length) n=(el.options[0].textContent||"").replace(/[—–-]/g," ").trim();
    if(n) el.setAttribute("aria-label",n);
  });
}
function _nhNombrarInterruptores(raiz){
  raiz.querySelectorAll("button.toggle-btn").forEach(b=>{
    b.setAttribute("aria-pressed",b.classList.contains("on")?"true":"false");
    if(b.hasAttribute("aria-label"))return;
    let txt="";
    const fila=b.closest(".cob-it");
    if(fila){ const c=fila.querySelector(".cob-it-c div"), per=fila.parentElement&&fila.parentElement.querySelector(".aporte-name");
      txt=(c?c.textContent.trim():"")+(per&&per.firstChild?" · "+per.firstChild.textContent.trim():""); }
    else { let q=b.parentElement; for(let i=0;i<5&&q&&!txt;i++,q=q.parentElement){ const n=q.querySelector(".aporte-name,.cc-name,.cuota-name"); if(n) txt=n.textContent.replace(/\s+/g," ").trim(); } }
    b.setAttribute("aria-label","Marcar pagado"+(txt?": "+txt.slice(0,90):""));
  });
}
function _nhVentanas(){
  const bg=document.querySelector(".modal-bg"), s=bg&&bg.querySelector(".modal-sheet");
  if(s){
    s.setAttribute("role","dialog"); s.setAttribute("aria-modal","true"); s.tabIndex=-1;
    const t=s.querySelector(".modal-title,h2,h3"); if(t){ if(!t.id)t.id="nh-vent-tit"; s.setAttribute("aria-labelledby",t.id); }
    if(!_NH_VENT_ABIERTA){ _NH_VENT_ABIERTA=true; _NH_VENT_ORIGEN=_NH_TOQUE; if(!_nhSinMovimiento()) bg.classList.add("nh-entra"); if(!s.contains(document.activeElement)){ try{ s.focus({preventScroll:true}); }catch(e){} } }
  } else if(_NH_VENT_ABIERTA){
    _NH_VENT_ABIERTA=false;
    if(_NH_VENT_ORIGEN){ const o=[...document.querySelectorAll("[onclick]")].find(x=>x.getAttribute("onclick")===_NH_VENT_ORIGEN); if(o){ try{ o.focus({preventScroll:true}); }catch(e){} } }
    _NH_VENT_ORIGEN=null;
  }
}
// Ahora tu app deja ampliar con dos dedos. El iPhone, además, amplía solo al tocar un campo con letra de menos
// de 16 px; para que no lo haga, en iPhone esos campos (solo los menores de 16 px) pasan a 16 px.
const _NH_IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
function _nhCampos16(){
  if(!_NH_IOS||!document.body.classList.contains("nh-admin"))return;
  document.querySelectorAll("input:not([type=range]):not([type=checkbox]):not([type=radio]),select,textarea").forEach(el=>{ if(parseFloat(getComputedStyle(el).fontSize)<16) el.style.fontSize="16px"; });
}
// v45.91: las filas de Gestión que se despliegan se anuncian como botón, con «abierto / cerrado», y se abren con el teclado
function _nhFilasDesplegables(raiz){
  raiz.querySelectorAll(".mg-acc-head").forEach(h=>{
    const fl=h.querySelector(".mg-acc-fl"); if(!fl)return;
    h.setAttribute("role",fl.classList.contains("ir")?"link":"button"); if(!h.hasAttribute("tabindex"))h.tabIndex=0;
    if(!fl.classList.contains("ir")) h.setAttribute("aria-expanded",fl.classList.contains("ab")?"true":"false");
    if(!h._nhTecla){ h._nhTecla=1; h.addEventListener("keydown",e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); h.click(); } }); }
  });
}
// v45.97 · movimientos suaves (bloque 4). La app se vuelve a pintar entera en cada cambio, así que el movimiento
// se pone solo a lo que acaba de cambiar: la ventana que se abre sube desde abajo (250 ms) y al cerrarse baja (150 ms);
// lo que se despliega aparece deslizándose y su flecha gira. Con «Reducir movimiento» del iPhone no se mueve nada.
let _NH_ABIERTOS=null;
function _nhSinMovimiento(){ try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){ return false; } }
function _nhMovimientos(){
  const ahora=new Set(), quieto=_nhSinMovimiento()||_NH_ABIERTOS===null;
  document.querySelectorAll('[aria-expanded][onclick]').forEach(h=>{
    const k=h.getAttribute("onclick"), ab=h.getAttribute("aria-expanded")==="true", fl=h.querySelector(".mg-acc-fl");
    if(ab) ahora.add(k);
    if(quieto) return;
    if(ab&&!_NH_ABIERTOS.has(k)){ const c=h.nextElementSibling; if(c&&!c.hasAttribute("aria-expanded")&&c.tagName!=="BUTTON") c.classList.add("nh-despliega"); if(fl) fl.classList.add("nh-gira-ab"); }
    else if(!ab&&_NH_ABIERTOS.has(k)&&fl) fl.classList.add("nh-gira-ce");
  });
  _NH_ABIERTOS=ahora;
}
function _nhVentanaSale(prev){
  // la ventana que se acaba de cerrar: se vuelve a poner un momento, solo para verla bajar (no se puede tocar)
  if(!prev||_nhSinMovimiento()||document.querySelector(".modal-bg"))return;
  const a=document.getElementById("app")||document.body;
  prev.classList.remove("nh-entra"); prev.classList.add("nh-sale"); prev.removeAttribute("onclick"); prev.setAttribute("aria-hidden","true");
  a.appendChild(prev); setTimeout(()=>{ try{ prev.remove(); }catch(e){} },170);
}
function _nhAccesible(){ try{ const a=document.getElementById("app")||document.body; _nhNombrarInterruptores(a); _nhFilasDesplegables(a); _nhEtiquetarCampos(document.body); _nhVentanas(); _nhCampos16(); _nhMovimientos(); }catch(e){} }
// v46.5: en lo pintado, el número y su «€» o «%» van siempre juntos (espacio que no se parte). Solo cambia cómo se ve.
// v47.12 · NH 48b bloque 4: ningún texto de pantalla por debajo de 14 px (administrador) ni de 15 px (asociados), y sin
// medios puntos (14,5 → 15). Se hace tras cada pintado y solo dentro de #app: no toca los documentos del mes (.doc-a4), los
// dibujos (svg), las tarjetas de WhatsApp ni los PDF (se hacen fuera de #app) ni el menú de abajo (14 px en el CSS).
// Con zoom, algunos navegadores dan el tamaño ya agrandado: por eso se mide primero una muestra de 100 px.
function _nhLetraMinima(){ try{
  const a=document.getElementById("app"); if(!a||(typeof DOC_IMP!=="undefined"&&DOC_IMP))return;
  const min=window.NH_ES_APP_ASOCIADOS?15:14;
  const pr=document.createElement("span"); pr.style.cssText="font-size:100px;position:absolute;visibility:hidden;left:0;top:0"; pr.textContent="A"; a.appendChild(pr);
  const f=(parseFloat(getComputedStyle(pr).fontSize)||100)/100; pr.remove();
  const w=document.createTreeWalker(a,NodeFilter.SHOW_TEXT), vis=new Set(), cam=[]; let n;
  while((n=w.nextNode())){ const e=n.parentElement; if(!e||vis.has(e)||!n.nodeValue.trim())continue; vis.add(e);
    if(/^(SCRIPT|STYLE|OPTION|TEXTAREA)$/.test(e.nodeName)||e.closest(".doc-a4,svg,.nav-inf,.nha-nav,.nh-letra-aa"))continue;
    const fs=parseFloat(getComputedStyle(e).fontSize)/f; if(!(fs>0))continue;
    const r=Math.round(fs*100)/100, nv=r<min?min:(r%1?Math.round(r):0); if(nv)cam.push([e,nv]); }
  // sin animación: algunos botones tienen «transition:all» y se verían crecer
  cam.forEach(x=>{ const e=x[0]; x[2]=e.style.getPropertyValue("transition"); x[3]=e.style.getPropertyPriority("transition"); e.style.setProperty("transition","none","important"); e.style.setProperty("font-size",x[1]+"px","important"); });
  if(cam.length){ void a.offsetHeight; cam.forEach(([e,,t,p])=>{ if(t)e.style.setProperty("transition",t,p); else e.style.removeProperty("transition"); }); }
}catch(err){} }
// v47.12: si con la letra grande un nombre del menú de abajo se parte en dos líneas («Mi grupo»), el menú se agranda un poco
// menos (nunca por debajo del tamaño normal).
function _nhMenuCabe(){ try{
  const nav=document.querySelector("#app .nha-nav, #app .nav-inf"); if(!nav)return; nav.style.zoom="";
  const e=nhEscalaLetra(); if(!(e>1))return;
  const parte=()=>[...nav.querySelectorAll("button span")].some(s=>{ const lh=parseFloat(getComputedStyle(s).lineHeight)||parseFloat(getComputedStyle(s).fontSize)*1.3; return s.getClientRects().length&&s.offsetHeight>lh*1.5; });
  let z=1; while(parte()&&z>1/e+0.001){ z=Math.max(1/e,Math.round((z-0.05)*1000)/1000); nav.style.zoom=String(z); }
}catch(err){} }
function _nhSinPartir(){ try{ const app=document.getElementById("app"); if(!app)return; const w=document.createTreeWalker(app,NodeFilter.SHOW_TEXT); let n;
  while((n=w.nextNode())){ const v=n.nodeValue; if(v.indexOf(" €")<0&&v.indexOf(" %")<0)continue; const p=n.parentNode; if(p&&/^(TEXTAREA|SCRIPT|STYLE|OPTION)$/.test(p.nodeName))continue;
    const nv=v.replace(/(\d) (€|%)/g,"$1\u00A0$2"); if(nv!==v)n.nodeValue=nv; } }catch(e){} }
function render(){ if(window.NH_ENLACE_RETIRADO)return; /* v46.4 */ if(typeof _usoTick==="function")_usoTick(); /* v46.50 · v46.51: protegido */ _MEMO_RENDER={}; const _vPrev=document.querySelector(".modal-bg:not(.nh-sale)"); try{ _renderPantalla(); } finally { _MEMO_RENDER=null; _nhBuscarOtraVez(); _nhAplicarLetra(); _nhAccesible(); _nhMasFijas(); _nhLetraMinima(); _nhMenuCabe(); _nhSinPartir(); _nhSubirPronto(); _nhBorrRevisar(); try{ _nhVentanaSale(_vPrev&&!_vPrev.isConnected?_vPrev:null); }catch(e){} } }
function _renderPantalla(){
  // v45.39: el nuevo orden y la letra más grande son solo para la app del administrador
  // (los enlaces de los asociados, «Así lo ve» y los papeles del mes se ven como siempre)
  document.body.classList.toggle("nh-admin",!READONLY_ID&&!VISTA_ASOC&&!ES_MODO_GRUPO&&!DOC_IMP);
  document.body.classList.toggle("nh-grande",!READONLY_ID&&!VISTA_ASOC&&!ES_MODO_GRUPO&&!DOC_IMP&&nhLetraElegida()>1); // v47.11
  if(READONLY_ID){renderReadonly();return;}
  if(VISTA_ASOC){if(DATA.members.some(x=>x.id===VISTA_ASOC.mid)){renderVistaAsoc();return;}VISTA_ASOC=null;}
  if(ES_MODO_GRUPO){renderGrupo();return;}
  if(DOC_IMP){renderDocImp();return;} // v44.17: documento del mes para imprimir
  _nhApuntarVista(); // v47.05 · NH 48 bloque 2: recuerda dónde estabas en la pantalla que dejas (solo memoria; no toca DATA)
  const{reportMonth:rm,reportYear:ry,monthlyFee:fee}=DATA;
  const asoc=DATA.members.filter(m=>m.type==="asociado");
  const terc=DATA.members.filter(m=>m.type==="tercero");
  const tA=asoc.reduce((s,m)=>s+due(m,rm,ry),0);
  const tT=terc.reduce((s,m)=>s+due(m,rm,ry),0);
  const mOpts=MONTHS.map(mo=>`<option value="${mo}"${mo===rm?" selected":""}>${mo}</option>`).join("");
  const yOpts=YEARS.map(y=>`<option value="${y}"${y===ry?" selected":""}>${y}</option>`).join("");

  let h=`<div class="header">
    ${READONLY_ID||VISTA_ASOC||ES_MODO_GRUPO||DOC_IMP?"":`<button type="button" class="h-buscar" onclick="nhBuscarAbrir()" aria-label="Buscar persona">${_icSVG("search")}</button>`}<!-- v47.14 -->
    <div class="h-title">NUEVOS HORIZONTES</div>
    <div class="h-date-row">
      <span style="color:rgba(255,255,255,.75);font-size:13px;font-weight:600">📅 <span class="h-mes-txt">Mes de trabajo</span></span>
      <select class="h-date-sel" onchange="setReportMonth(this.value)" title="Cambiar mes">${mOpts}</select>
      <span style="color:rgba(255,255,255,.5);font-weight:700">·</span>
      <select class="h-date-sel" onchange="setReportYear(this.value)" title="Cambiar año">${yOpts}</select>
    </div>
    <div style="margin-top:8px;font-size:11px;color:rgba(255,255,255,.6)"><span class="sync-indicator">${syncHTML()}</span> <span class="h-version">· ${APP_VERSION}</span></div><!-- v45.39: la versión va en la cabecera (abajo está la barra) -->
  </div>`; // v45.39: la auditoría se ve en Inicio («Cómo va el mes»)

  if(TAB==="send")TAB="asociados"; // v45.22: la pestaña Envíos se quitó (los enlaces se actualizan solos; enlace y bienvenida están en la ficha)
  // v45.39: las pestañas de arriba pasan a la barra de abajo (navInferiorHTML, js/inicio.js)
  h+=`<div class="content tab-${TAB}${_nhAncho()&&TAB==="mes"?" dk-ancho":""}">`; // v45.75: la pestaña, para colocarla en tablet y ordenador

  // ── INICIO (v45.39) ──
  if(TAB==="inicio")h+=`<div class="ini-cols">${inicioHTML()}</div>`; // v45.75: en pantalla ancha, en columnas
  // ── AYUDAS (v45.39): dinero disponible, solicitudes y cartera ──
  if(TAB==="ayudas")h+=ayudasPantallaHTML();

  // ── PESTAÑA MES ──
  // v45.75: en el ordenador (pantalla ancha) Cobros va a dos columnas: los grupos a la izquierda y el grupo abierto a la
  // derecha. Es la misma pantalla de siempre dibujada dos veces (cerrada y abierta), sin cálculos nuevos.
  const _mesHTML=()=>{ let h="";
    // v44.2: el render ya NO escribe el recargo del mes activo (antes, recalcMesRecargo()
    // lo sobrescribía en silencio en cada render, anulando el banner de reconciliación
    // para ese mes — así cambió el recargo de julio de 565 a 615 sin que Ángel lo supiera).
    // El render solo CALCULA (recAuto) y COMPARA; guardar es siempre una acción explícita
    // (togglePay/toggleAporte/toggleCuotaCierre, o el botón "Reconciliar" del banner).
    // Única excepción legítima: un mes que nunca se ha tocado (monthlyData no lo tenía
    // todavía) se inicializa con el automático — eso no sobrescribe nada existente.
    const _mesYaExistia=!!(DATA.monthlyData&&DATA.monthlyData[getMesKey(rm,ry)]);
    const md=getMesData(rm,ry);
    if(!_mesYaExistia&&!md.recargoManual)md.recargo=recargoAutoMes(rm,ry);
    const recAuto=recargoAutoMes(rm,ry);
    const asocMesTodos=DATA.members.filter(m=>m.type==="asociado"&&m.joinMonth&&yaEraAsociadoMes(m,rm,ry)&&activoEnReporte(m)); // v47.00: sin las altas de meses posteriores
    const asocMes=asocMesTodos.filter(m=>!enPausaMes(m,rm,ry)), asocPausa=asocMesTodos.filter(m=>enPausaMes(m,rm,ry)); // v45.33
    const ri2=MONTHS.indexOf(rm);
    const conDerecho=asocMes.filter(m=>{const ji=MONTHS.indexOf(m.joinMonth),jy=m.joinYear;return(jy<ry)||(jy===ry&&ji<ri2);});
    // v44.13: beneficio por nivel de cada asociado (Documento Maestro), no un tope igual para todos
    const _rep=repartoBeneficioMes(md.recargo,rm,ry);
    // v44.13: contar SOLO a los asociados de la lista (activos). Antes contaba todas las marcas
    // guardadas del mes, incluidas las de fichas borradas o dadas de baja → "31/30".
    const aptPagados=asocMes.filter(m=>!!(md.aportes&&md.aportes[m.id])).length;

    h+=bannerRecargoHTML();
    // v45.39: los avisos de permanencias y las salidas previstas están en Inicio

    // Modo enfoque: si hay un bloque abierto, solo se ve ese
    // v45.42: un grupo abierto (desde su tarjeta) se ve solo, a pantalla completa
    const _grDet=gruposCierre().find(g=>!!DESP["grupo-"+g.id])||null;
    const apAbierto=!_grDet&&!!DESP["cierre-aportes"];
    const cuAbierto=!_grDet&&!!DESP["cierre-cuotas"];
    const grAbierto=!!_grDet;
    const hayAbierto=apAbierto||cuAbierto||grAbierto;

    // ── CABECERA: título + cuánto se lleva cobrado + buscador ── (v45.42: los papeles del mes van abajo)
    const idxMes=MONTHS.indexOf(rm);
    const _dmMes=grAbierto?null:dineroAyudasMes(); // v45.46: una sola vez por pantalla
    if(!grAbierto){
      const _dm=_dmMes, _cobM=_r2(_dm.previsto-_dm.porCobrar), _pctM=_dm.previsto>0?Math.round(_cobM/_dm.previsto*100):100;
      h+=`<div class="mes-card">
      <div class="mes-title" style="margin-bottom:4px">💶 Cobros de ${MONTHS_FULL[MONTHS.indexOf(rm)].toLowerCase()} ${ry}</div>
      <div style="font-size:12px;color:var(--muted);margin-bottom:10px">Para ver otro mes, cámbialo arriba (📅 Mes de trabajo).</div>
      ${_dm.previsto>0?`<div class="cgt-cifras" style="font-size:15px">Cobrado <b>${fmtEur(_cobM)} €</b> de ${fmtEur(_dm.previsto)} €${_dm.porCobrar>0?` · faltan <b style="color:var(--warm-txt)">${fmtEur(_dm.porCobrar)} €</b>`:" · ✅ todo"}</div>
      <div class="reserva-bar-bg" style="margin:6px 0 12px"><div class="reserva-bar-fill" style="width:${_pctM}%"></div></div>`:""}
      ${cgAvisoRetenidoHTML()}
      ${typeof libBotonHTML==="function"?libBotonHTML():""}
      ${mesCerrado(getMesKey(rm,ry))?`<div style="margin:0 0 10px;padding:9px 11px;border-radius:10px;background:#1B4332;color:#fff;font-size:14px;font-weight:800">🔒 Este mes está cerrado: no se puede marcar ni desmarcar nada. Para cambiarlo, reábrelo abajo.</div>`:""}
      <input id="cierre-search" type="text" placeholder="Buscar persona…" value="${escH(_BUSCA.cierre||"")}" oninput="_BUSCA.cierre=this.value;filtrarEnVivo(this.value,'#cierre-listas')"
        style="width:100%;padding:11px 14px;border:1.5px solid var(--border);border-radius:12px;font-size:15px;box-sizing:border-box">
    </div>`;
    }

    // Contenedor de listas filtrables en vivo
    h+=`<div id="cierre-listas">`;
    // v45.42: primero los grupos (casi todo se cobra a través de ellos); debajo, «Por persona»
    if(!hayAbierto){
      h+=cobrosGruposHTML();
      const _dmR=_dmMes.resto;
      h+=`<div class="mes-title" style="margin:18px 2px 8px">👤 Por persona</div>`;
      if(_dmR.total>0)h+=`<div class="ini-sin" style="margin:-4px 2px 8px">Sin grupo: ${fmtEur(_dmR.cobrado)} € cobrados de ${fmtEur(_dmR.total)} €. Se marcan aquí abajo.</div>`;
    }

    // KPIs (se muestran AL FINAL)
    const _bonM=bonosReferidoMes(rm,ry), _excN=Math.round((_rep.excedente-_bonM)*100)/100; // v44.19
    // v45.22: «💰 Las cuentas del mes» — antes 4 recuadros; ahora una cuenta que se lee de arriba abajo
    const kpiHTML=`<div class="mes-card">
      <div class="mes-title" style="margin-bottom:10px">💰 Las cuentas del mes</div>
      <div id="mes-cuentas">${cuentasMesHTML(md,rm,ry)}</div>
      ${md.recargoManual
        ?`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;margin-top:10px"><span style="color:var(--warm-txt)">✏️ Retorno corregido a mano (calculado: ${fmtEur(recAuto)} €)</span><button onclick="recalcRecargoForzar()" style="background:none;border:none;color:#2D6A4F;font-size:12px;font-weight:700;cursor:pointer;padding:2px 4px">↻ Volver al calculado</button></div>`
        :`<button onclick="DESP['ret-edit']=!DESP['ret-edit'];render()" style="background:none;border:none;color:var(--muted);font-size:12px;text-decoration:underline;cursor:pointer;padding:8px 0 0">${DESP["ret-edit"]?"Ocultar":"✏️ Corregir el retorno a mano"}</button>`}
      ${(md.recargoManual||DESP["ret-edit"])?`<div style="display:flex;align-items:center;gap:10px;margin-top:8px">
        <label style="font-size:13px;font-weight:600;color:var(--muted);flex:1">Retorno cobrado este mes (€)</label>
        <input type="number" value="${md.recargo}" style="width:90px;padding:8px;border:2px solid ${md.recargoManual?'var(--warm)':'var(--border)'};border-radius:10px;font-size:15px;font-weight:700;text-align:right" oninput="setMesRecargo(this.value)">
      </div>`:""}
    </div>`;

    // Lista de aportes por asociado (DESPLEGABLE)
    if(!hayAbierto||apAbierto){
    h+=`<div class="mes-card" style="padding-bottom:${apAbierto?'18px':'8px'}">
      <button onclick="DESP['cierre-aportes']=!DESP['cierre-aportes'];render()" style="width:100%;background:none;border:none;display:flex;align-items:center;justify-content:space-between;cursor:pointer;padding:0;text-align:left">
        <span class="mes-title" style="margin:0">✅ Aportes del mes — ${aptPagados}/${asocMes.length}</span>
        <span class="ft-drop-chevron" style="${apAbierto?'transform:rotate(90deg)':''}">›</span>
      </button>`;
    if(apAbierto){
      h+=`<div style="margin-top:14px">`;
      // Barra de progreso
      const pct=asocMes.length>0?Math.round(aptPagados/asocMes.length*100):0;
      h+=`<div class="reserva-bar-bg"><div class="reserva-bar-fill" style="width:${pct}%"></div></div>
        <div style="margin-bottom:12px"></div>`;
      // Botones de acción rápida
      h+=`<div style="display:flex;gap:8px;margin-bottom:14px">
        <button onclick="marcarTodosAportes()" style="flex:2;padding:11px;border:none;border-radius:10px;background:#2D6A4F;color:#fff;font-size:14px;font-weight:700;cursor:pointer">✅ Marcar todos pagados</button>
        <button onclick="desmarcarToque()" style="flex:1;padding:11px;border:1.5px solid ${DESP['ap-desm']?"#C0492C":"#D9C9B0"};border-radius:10px;background:${DESP['ap-desm']?"#C0492C":"#fff"};color:${DESP['ap-desm']?"#fff":"#6E6048"};font-size:13px;font-weight:700;cursor:pointer">${DESP['ap-desm']?"¿Desmarcar todo? Toca otra vez":"Desmarcar todo"}</button><!-- v45.43: dos toques -->
      </div>
      <div style="font-size:12px;color:var(--muted);text-align:center;margin-bottom:12px">Luego desmarca abajo a quien no haya pagado</div>`;
      // Orden FIJO por ingreso
      const ingKey=m=>{const mi=MONTHS.indexOf(m.joinMonth);return (m.joinYear||9999)*100+(mi>=0?mi:99);};
      const aporteSorted=[...asocMes].sort((a,b)=>ingKey(a)-ingKey(b)||a.name.localeCompare(b.name));
      aporteSorted.forEach(m=>{
        const paid=!!(md.aportes&&md.aportes[m.id]);
        const months=memberMonths(m);
        const lv=memberLevel(m);
        const _dRef=descuentoReferidoMes(m.id,rm,ry).descuento;
        h+=`<div class="aporte-row" data-nombre="${escH(m.name)}">
          <div>
            <div class="aporte-name">${escH(m.name)}</div>
            <div class="aporte-meta">Mes ${months} · <span class="nivel-badge">Año ${lv}</span>${_dRef>0?` · <span style="color:#7A5F12">🎁 −${_dRef} € bono</span>`:""}</div>
          </div>
          <div class="aporte-toggle">
            <span class="aporte-amt ${paid?"ap-ok":""}">${selectorAporteHTML(m,getMesKey(rm,ry),false)}</span>
            <button class="toggle-btn ${paid?"on":"off"}" onclick="toggleAporte('${esc(m.id)}')"></button>
          </div>
        </div>`;
      });
      asocPausa.forEach(m=>{ const p=pausasDe(m).find(x=>enPausaIdx(m,_idxMes(rm,ry))&&x.desde<=_idxMes(rm,ry)&&_idxMes(rm,ry)<x.desde+x.meses); // v45.33
        h+=`<div class="aporte-row" data-nombre="${escH(m.name)}" style="opacity:.85">
          <div><div class="aporte-name">${escH(m.name)}</div><div class="aporte-meta">⏸ En pausa · vuelve a aportar en ${p?_txtIdx(p.desde+p.meses):"—"}</div></div>
          <div style="font-size:12.5px;font-weight:800;color:#6B5310;background:#FFF4D6;border-radius:20px;padding:4px 10px">Sin aporte</div></div>`; });
      h+=`</div>`;
    }
    h+=`</div>`;
    } // fin modo enfoque aportes

    // ── BLOQUE: CUOTAS COBRADAS (DESPLEGABLE) ──
    const cuotas=cuotasDelMes(rm,ry);
    const cuotasPagadas=cuotas.filter(c=>c.paid).length;
    const totalCuotasCobr=Math.round(cuotas.filter(c=>c.paid).reduce((s,c)=>s+c.inst,0)*100)/100;
    if(!hayAbierto||cuAbierto){
    h+=`<div class="mes-card" style="padding-bottom:${cuAbierto?'18px':'8px'}">
      <button onclick="DESP['cierre-cuotas']=!DESP['cierre-cuotas'];render()" style="width:100%;background:none;border:none;display:flex;align-items:center;justify-content:space-between;cursor:pointer;padding:0;text-align:left">
        <span class="mes-title" style="margin:0">💵 Cuotas del mes — ${cuotasPagadas}/${cuotas.length}</span>
        <span class="ft-drop-chevron" style="${cuAbierto?'transform:rotate(90deg)':''}">›</span>
      </button>`;
    if(cuAbierto){
      h+=`<div style="margin-top:14px">`;
      if(cuotas.length===0){
        h+=`<div style="text-align:center;color:var(--muted);font-size:14px;padding:14px 0">No hay cuotas que venzan este mes.</div>`;
      } else {
        h+=`<div style="font-size:12px;color:var(--muted);margin-bottom:10px">Marca las cuotas que se cobran en la reunión. El retorno se actualiza solo.</div>`;
        // Agrupar por persona, manteniendo separación asociados/terceros
        const orden=[];
        const porPersona={};
        cuotas.forEach(c=>{ if(!porPersona[c.mid]){porPersona[c.mid]=[];orden.push(c.mid);} porPersona[c.mid].push(c); });
        let tipoActual="";
        let _cuotaIdx=0;
        orden.forEach(pid=>{
          const lista=porPersona[pid];
          const tipo=lista[0].tipo;
          if(tipo!==tipoActual){
            tipoActual=tipo;
            h+=`<div style="font-size:12px;font-weight:700;color:${tipo==="asociado"?"var(--dark)":"var(--terc)"};margin:12px 0 6px">${tipo==="asociado"?"🏠 Asociados":"🤝 Terceros"}</div>`;
          }
          const subtotal=Math.round(lista.reduce((s,x)=>s+x.inst,0)*100)/100;
          h+=`<div data-nombre="${escH(lista[0].nombre)}" style="border-bottom:1px solid var(--border);padding:8px 0 6px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <div class="aporte-name" style="font-size:16px">${escH(lista[0].nombre)}</div>
              <span style="font-size:13px;color:var(--muted)">${fmtEur(subtotal)} €</span>
            </div>`;
          lista.forEach(c=>{
            _cuotaIdx++;
            h+=`<div style="display:flex;align-items:flex-start;gap:8px;justify-content:space-between;padding:4px 0 4px 10px">
              <span class="cuota-num">${_cuotaIdx}</span>
              <div style="flex:1;min-width:0">
                <div style="font-size:13px;color:var(--muted)">Ayuda ${escH(c.gMonth)} ${c.gYear} · ${c.numCuota>=c.totalCuotas&&c.totalCuotas>1?`<span class="ult-chip">🏁 Última cuota</span>`:c.totalCuotas<=1?"cuota única":`cuota ${c.numCuota}/${c.totalCuotas}`}</div>
                ${c.aplazada?`<span class="asoc-badge badge-deuda" style="display:inline-block;margin-top:4px">cuota aplazada</span>`:""}
              </div>
              <div style="display:flex;align-items:center;gap:10px">
                <span class="aporte-amt" style="color:${c.paid?"#2D6A4F":"var(--warm-txt)"};font-size:14px">${fmtEur(c.inst)} €</span>
                <button class="toggle-btn ${c.paid?"on":"off"}" onclick="toggleCuotaCierre('${esc(c.mid)}','${esc(c.lid)}',${c.pi})"></button>
              </div>
            </div>`;
          });
          h+=`</div>`;
        });
        h+=`<div style="display:flex;justify-content:space-between;font-size:14px;font-weight:700;color:var(--dark);border-top:2px solid var(--border);margin-top:10px;padding-top:10px">
          <span>Total cobrado este mes <span style="font-weight:400;color:var(--muted);font-size:12px">(${cuotas.length} ${cuotas.length===1?"cuota":"cuotas"})</span></span><span>${fmtEur(totalCuotasCobr)} €</span>
        </div>`;
      }
      { const nP=(DATA.solicitudes||[]).filter(x=>x.estado==="pendiente").length; // v45.16: las ayudas nuevas se otorgan en Solicitudes
        h+=`<button class="mgmt-btn primary" style="width:100%;margin-top:14px" onclick="irSolicitudes()">📝 Solicitudes de ayuda${nP?` (${nP} pendiente${nP>1?"s":""})`:""}</button>`; }
      h+=`</div>`;
    }
    h+=`</div>`;
    } // fin modo enfoque cuotas

    // ── BLOQUE: CIERRE GRUPAL ── v45.42: aquí solo se ve el grupo abierto desde su tarjeta
    const grupos=gruposCierre();
    if(grAbierto){
    { const _pp=DATA.members.find(x=>x.id===_grDet.principalId); // v47.04 · NH 48: barra fija con el grupo abierto
      h+=barraVolverHTML("nhVolver()",escH(nhVolverTxt()==="Cobros"?"Todos los grupos":nhVolverTxt()),_pp?"Grupo de "+escH(nombreCorto(_pp)):""); }
    h+=`<div class="mes-card" style="padding-bottom:18px">`;
    {
      h+=`<div>`;
      const grupoAbierto=_grDet; // v45.42: crear grupo está debajo de las tarjetas (crearGrupoHTML)
      // Cada grupo, plegable (si hay uno abierto, solo se muestra ese)
      grupos.forEach(g=>{
        if(grupoAbierto&&g.id!==grupoAbierto.id)return;
        const principal=DATA.members.find(m=>m.id===g.principalId);
        if(!principal)return;
        const items=itemsDeGrupo(g);
        const pendientes=items.filter(it=>!it.yaPagado);
        const totalPend=Math.round(pendientes.reduce((s,it)=>s+it.importe,0)*100)/100;
        const totalPagado=Math.round(items.filter(it=>it.yaPagado).reduce((s,it)=>s+it.importe,0)*100)/100;
        const gKey="grupo-"+g.id;
        const gOpen=!!DESP[gKey];
        h+=`<div style="border:1.5px solid var(--border);border-radius:14px;padding:12px;margin-bottom:12px;background:#fff">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <button class="cg-det-btn" onclick="cgDetToggle('${g.id}')" style="flex:1;background:none;border:none;text-align:left;cursor:pointer;padding:0"><span style="min-width:0">
              <div style="font-size:16px;font-weight:800;color:var(--dark)">${escH(principal.name)}${_cgCerrada(g)?' <span style="font-size:11.5px;font-weight:800;padding:3px 9px;border-radius:20px;background:#E3F1E7;color:#1B7A3D;white-space:nowrap;vertical-align:middle">✅ Liquidado</span>':""}</div>
              <div style="font-size:12px;color:var(--muted)">${(()=>{const d=_cgTarjetaDatos(g,cuotasDelMes(rm,ry),getMesKey(rm,ry));return `${items.length} ${items.length===1?"cobro":"cobros"} · ${d.cuadrada?"cuenta cuadrada · faltan "+d.sinMarcar+" por marcar":d.falta>0?"faltan "+fmtEur(d.falta)+" €":d.deMas>0?"le debes "+fmtEur(d.deMas)+" €":"nada pendiente"}`;})()}</div><!-- v45.42 · v46.67: la misma cuenta en cascada que su tarjeta -->
            </span><span class="ft-drop-chevron" style="width:28px;height:28px;font-size:24px;${gOpen?'transform:rotate(90deg)':''}" aria-hidden="true">›</span></button>
          </div>`;
        if(gOpen){
          h+=cuentaGrupoHTML(g,principal); // v45.13 · v45.42: la cuenta con el responsable va arriba (es lo que más se mira)
          h+=cuentasAnterioresHTML(g); // v45.47: historial de cuentas de meses anteriores
          h+=`<div style="margin-top:10px">`;
          // Agrupar items por persona (mid), preservando orden de aparición
          const orden=[];
          const porPersona={};
          items.forEach(it=>{ if(!porPersona[it.mid]){porPersona[it.mid]=[];orden.push(it.mid);} porPersona[it.mid].push(it); });
          const edG=!!DESP["edgr-"+g.id]; // v46.3: quitar personas, añadir y eliminar el grupo solo en «Editar grupo»
          // v46.71 (Ángel 28/11/2026): cada persona en UNA línea (nombre · total del mes · círculo de estado). El círculo marca o desmarca
          // todo lo suyo (cgPersonaToggle); el nombre despliega el detalle (cada cobro con su interruptor, Cambiar aporte, Estado y Nota).
          // Los estados son los de la v46.69 (GE-7); solo cambia cómo se ven.
          const iM=_idxMes(rm,ry), cerr=mesCerrado(getMesKey(rm,ry)), nj=escH(principal.name.split(" ")[0]), keyM=getMesKey(rm,ry);
          const dirs=new Set(_cgDirectos(g,iM)), tns=new Set(_cgTiene(g,iM)), RM=_cgRetMes(g,iM)||{propios:[]}, tardes={};
          _cgTarde(g,iM).forEach(x=>{ tardes[x.mid]=x; });
          const nCob=orden.filter(pid=>porPersona[pid].every(x=>x.yaPagado)).length;
          h+=`<div class="cgp-cab"><b>Personas del grupo</b><span>${nCob} de ${orden.length} cobrados</span></div>`;
          orden.forEach(pid=>{
            const lista=porPersona[pid];
            const esPrincipal=(pid===g.principalId);
            const nombre=lista[0].nombre;
            const subtotal=Math.round(lista.reduce((s,x)=>s+x.importe,0)*100)/100;
            const todo=lista.every(x=>x.yaPagado), algo=lista.some(x=>x.yaPagado), dir=dirs.has(pid), tn=tns.has(pid);
            const lote=tn?RM.propios.find(l=>l.mid===pid):null, P=`'${g.id}','${esc(pid)}'`;
            let est="pen", corto=algo?"a medias":"";
            if(todo){ if(tn&&lote&&lote.resta>0){ est="nar"; corto="lo tiene "+nj; } else { est="ok"; corto=dir?"me pagó a mí":""; } }
            else if(tardes[pid]){ est="nar"; corto=tardes[pid].dia?"paga el "+tardes[pid].dia:"paga más tarde"; }
            const conNota=typeof _nota==="function"&&!!_nota("personas",pid), editNota=!!(NOTA_ED&&NOTA_ED.tipo==="personas"&&NOTA_ED.id===pid);
            const kd="cgper-"+g.id+"-"+pid, ab=!!DESP[kd]||editNota;
            const qm=edG&&!esPrincipal?(()=>{const kq="qm-"+g.id+"-"+pid, aq=!!DESP[kq]; return `<button class="qm-btn${aq?" arm":""}" onclick="quitarToque('${g.id}','${esc(pid)}')" title="Quitar del grupo">${aq?"¿Quitar?":"✕"}</button>`;})():""; // v45.43: dos toques
            const estTxt=est==="ok"?"cobrado":est==="nar"?corto:"pendiente";
            h+=`<div class="cob-per cgp${ab?" ab":""}">
              <div class="cgp-fila">
                <button class="cgp-nom" aria-expanded="${ab?"true":"false"}" onclick="DESP['${esc(kd)}']=!DESP['${esc(kd)}'];render()"><span class="cgp-fl" aria-hidden="true">${ab?"▾":"▸"}</span><span class="cgp-n">${escH(nombre)}${esPrincipal?' <small>· responsable</small>':''}${conNota?' <span class="cgp-ico" title="Tiene nota">📝</span>':''}${corto?` <small class="cgp-est ${est}">· ${corto}</small>`:""}</span></button>
                <b class="cgp-tot">${fmtEur(subtotal)} €</b>${qm}
                <button class="cgp-dot ${est}" onclick="cgPersonaToggle(${P})" aria-label="${escH(nombre)}: ${estTxt}. ${todo?"Tocar para desmarcar todo":"Tocar para marcar todo como cobrado"}"${cerr?" disabled":""}></button>
              </div>`;
            if(ab){
              h+=`<div class="cgp-det">`;
              let hayAporte=false;
              lista.forEach(it=>{
                const colorImp=it.yaPagado?"#2D6A4F":"var(--warm-txt)";
                h+=`<div class="cob-it" style="display:flex;align-items:flex-start;gap:8px;justify-content:space-between;padding:4px 0 4px 10px">
                <div class="cob-it-c" style="flex:1;min-width:0">
                  ${(()=>{ if(it.tipo!=="aporte")return `<div class="cob-con">${it.concepto}</div>`; // v46.3: una línea por concepto
                    hayAporte=true;
                    const mm=DATA.members.find(x=>x.id===it.mid), br=mm?aporteBrutoKey(mm,keyM):0, bo=_r2(br-it.importe), nom=bo>0?nombresReferidosMes(it.mid,DATA.reportMonth,DATA.reportYear):[];
                    return `<div class="cob-con">Aporte</div>${bo>0?`<div class="cob-bono">Paga ${fmtEur(it.importe)}&nbsp;€ (${fmtEur(br)} − ${fmtEur(bo)} de bono${nom.length?` · ${nom.map(escH).join(", ")}`:""})</div>`:""}`; })()}
                  ${it.aplazada?`<span class="asoc-badge badge-deuda" style="display:inline-block;margin-top:4px">cuota aplazada</span>`:""}
                </div>
                <div class="cob-it-d" style="display:flex;align-items:center;gap:10px">
                  ${it.tipo==="aporte"?`<span class="aporte-amt ${it.yaPagado?"ap-ok":""}">${(()=>{const mm=DATA.members.find(x=>x.id===it.mid);return mm?aporteBrutoKey(mm,keyM):0;})()} €</span>`:`<span class="aporte-amt" style="color:${colorImp};font-size:14px">${fmtEur(it.importe)} €</span>`}
                  <button class="toggle-btn ${it.yaPagado?"on":"off"}" onclick="marcarItemGrupo('${it.tipo}','${esc(it.mid)}','${it.lid?esc(it.lid):''}',${it.pi!==undefined?it.pi:-1})"></button>
                </div>
              </div>`;
              });
              // Estado (v46.67 · v46.69, GE-7): Pendiente · Lo tiene el responsable · Resuelto · Me pagó a mí · v46.38: Paga más tarde
              let txt="", cls="", bts=[];
              const bD=`<button onclick="cgDirectoToggle(${P})">Me pagó a mí</button>`, bT=`<button onclick="cgTieneToggle(${P})">Lo tiene ${nj}</button>`;
              if(algo){
                if(dir){ cls=" dir"; txt=`👤 Me pagó a mí · no resta de la cuenta con ${nj}`; bts=[`<button onclick="cgDirectoToggle(${P})">Fue a través de ${nj}</button>`]; }
                else if(tn&&lote&&lote.resta>0){ cls=" tiene"; txt=`👜 Lo tiene ${nj} · al día, falta que te lo entregue${lote.resta<lote.importe?` (${fmtEur(lote.resta)} € de ${fmtEur(lote.importe)} €)`:""}`; bts=[`<button onclick="cgTieneToggle(${P})">Ya lo entregó</button>`,bD]; }
                else if(tn){ txt=`✅ Resuelto · ${nj} ya lo entregó${lote&&lote.cubierto!=null&&lote.cubierto>iM?" en "+_txtIdx(lote.cubierto).split(" ")[0]:""}`; }
                else { txt=`✅ Resuelto · a través de ${nj}`; bts=[bT,bD]; }
              } else { cls=" tiene"; txt="⏳ Pendiente"; bts=[`<button onclick="cgTieneToggle(${P})">Ya pagó a ${nj} (lo tiene)</button>`]; }
              if(!todo&&!cerr){ // v46.71: «Paga más tarde» también desde la persona (antes solo desde «＋ Alguien paga más tarde»)
                if(tardes[pid]){ const kt="cgtd-"+g.id+"-"+pid, arm=!!DESP[kt]; txt+=` · 🕒 paga más tarde${tardes[pid].dia?" (día "+tardes[pid].dia+")":""}${tardes[pid].fijo?" · todos los meses":""}`;
                  bts.push(`<button onclick="${arm?`cgTardeQuitar(${P})`:`DESP['${esc(kt)}']=true;render()`}">${arm?"¿Quitar? Toca otra vez":"Ya no paga más tarde"}</button>`); }
                else bts.push(`<button onclick="cgAbrir('${g.id}','tardeP');if(CG_FORM&&CG_FORM.tipo==='tardeP'){CG_FORM.mid='${esc(pid)}';render();}">🕒 Paga más tarde</button>`);
              }
              h+=`<div class="cgc-via${cls}"><span style="min-width:0">${txt}</span></div>`;
              const kE="cgest-"+g.id+"-"+pid, kA="cgap-"+g.id+"-"+pid, abE=!!DESP[kE], abA=!!DESP[kA], fT=CG_FORM&&CG_FORM.gid===g.id&&CG_FORM.tipo==="tardeP"&&CG_FORM.mid===pid;
              if(!cerr)h+=`<div class="cgp-bts">${hayAporte?`<button class="${abA?"on":""}" onclick="DESP['${esc(kA)}']=!DESP['${esc(kA)}'];render()">Cambiar aporte</button>`:""}${bts.length?`<button class="${abE||fT?"on":""}" onclick="DESP['${esc(kE)}']=!DESP['${esc(kE)}'];if(CG_FORM&&CG_FORM.tipo==='tardeP')CG_FORM=null;render()">Estado</button>`:""}${typeof notaEditar==="function"?`<button onclick="notaEditar('personas','${esc(pid)}')">Nota</button>`:""}</div>`;
              if(abA&&hayAporte&&!cerr){ const mm=DATA.members.find(x=>x.id===pid); if(mm)h+=`<label class="cgp-panel" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px">Aporte del mes <span class="aporte-amt">${selectorAporteHTML(mm,keyM,false)}</span></label>`; }
              if(fT)h+=`<div class="cgp-panel"><input type="hidden" id="cg-tarde" value="${escH(pid)}">
                <label class="m-label" style="margin-top:0">¿Qué día paga? <span style="font-weight:600;color:var(--muted)">(opcional)</span></label>
                <input id="cg-tarde-dia" type="number" inputmode="numeric" min="1" max="31" class="m-input" placeholder="Ej: 20" style="font-size:16px">
                <label class="cgpf-fijo"><input id="cg-tarde-fijo" type="checkbox"> Todos los meses (paga siempre hacia ese día)</label>
                <div style="font-size:12.5px;color:var(--muted);margin-top:6px;line-height:1.35">No se marca como cobrado: sigue pendiente, pero se aparta de lo que ${nj} te da ahora. Vale solo para este mes, salvo que marques «Todos los meses».</div>
                <div style="display:flex;gap:6px;margin-top:8px"><button onclick="CG_FORM=null;render()" class="cgt-b sec" style="flex:1">Cancelar</button><button onclick="cgGuardar('${g.id}')" class="cgt-b pri" style="flex:2">Guardar</button></div></div>`;
              else if(abE&&bts.length&&!cerr)h+=`<div class="cgc-via${cls} cgp-panel"><div class="cgc-via-b">${bts.join("")}</div></div>`;
              if(typeof libPersonaHTML==="function")h+=libPersonaHTML(pid); // v47.01: sus apuntes de la libreta (la nota antigua ya no se enseña)
              h+=`</div>`;
            }
            h+=`</div>`;
          });
          h+=`<div class="cgp-ley"><span><i class="cgp-dot ok"></i>cobrado</span><span><i class="cgp-dot nar"></i>paga más tarde o lo tiene ${nj}</span><span><i class="cgp-dot pen"></i>pendiente</span></div>`;
          if(typeof cgPagosFondoHTML==="function")h+=cgPagosFondoHTML(g,iM,cerr); // v46.96 (Maestro v19.25 · GE-7 y SA-5): salidas, retiradas y ayudas de su gente
          // Añadir miembro a este grupo — excluir a quien ya esté en CUALQUIER grupo
          const enCualquierGrupo=new Set();
          grupos.forEach(gg=>{enCualquierGrupo.add(gg.principalId);(gg.miembros||[]).forEach(x=>enCualquierGrupo.add(x));});
          // v44.16: fuera quien no tiene nada que pagar — bajas y terceros sin ayuda activa
          const cand=DATA.members.filter(m=>!enCualquierGrupo.has(m.id)&&activoEnReporte(m)&&(m.type==="asociado"||(m.loans||[]).length>0)).sort((a,b)=>a.name.localeCompare(b.name));
          if(edG)h+=`<label class="m-label" style="margin-top:8px">Añadir a este grupo</label>
            <select class="m-select" style="margin-bottom:10px;font-size:14px" onchange="if(this.value)añadirMiembroGrupo('${g.id}',this.value);this.value=''">
              <option value="">— Añadir persona —</option>
              ${cand.map(m=>`<option value="${esc(m.id)}">${escH(m.name)}${m.type==="tercero"?" (tercero)":""}</option>`).join("")}
            </select>`;
          h+=`<button class="cob-edit${edG?" on":""}" onclick="DESP['edgr-${g.id}']=!DESP['edgr-${g.id}'];DESP['del-${g.id}']=false;render()">${edG?"✓ Terminar de editar":"✏️ Editar grupo · añadir o quitar personas"}</button>`;
          h+=`<div style="display:flex;justify-content:space-between;font-size:14px;font-weight:700;color:var(--dark);border-top:1.5px solid var(--border);margin-top:4px;padding-top:10px">
            <span>Sin marcar en la lista</span><span>${fmtEur(totalPend)} €</span>
          </div>
          ${totalPagado>0?`<div style="display:flex;justify-content:space-between;font-size:12px;color:#2D6A4F;margin-top:2px"><span>Marcado como cobrado</span><span>${fmtEur(totalPagado)} €</span></div>`:""}`;
          if(totalPend>0){
            h+=`<button class="mgmt-btn primary" style="width:100%;margin-top:10px${DESP['cgtodo-'+g.id]?";background:#A64B19":""}" onclick="cgTodoToque('${g.id}')">${DESP['cgtodo-'+g.id]?"¿Marcar todo pagado? Toca otra vez":"✅ Marcar todo pagado"}</button>`; // v45.43: dos toques, como en la tarjeta
          }
          // Enlace estable del grupo (se auto-actualiza; no hay que reenviarlo al editar el grupo)
          h+=`<button style="width:100%;margin-top:8px;padding:11px;border:none;border-radius:10px;background:#25D366;color:#fff;font-size:14px;font-weight:700;cursor:pointer" onclick="openModal('cg_lista',{gid:'${g.id}'})">💬 Enviar lo que toca pagar</button>`; // v45.85: antes «Compartir enlace del grupo» (enlace antiguo)
          // ── Resumen del grupo: aportes, cuotas y total (completo) ──
          const _aportes=items.filter(it=>it.tipo==="aporte");
          const _cuotas=items.filter(it=>it.tipo==="cuota");
          const _totAportes=_aportes.reduce((s,it)=>s+it.importe,0);
          const _nAportes=_aportes.length;
          const _totCuotas=_cuotas.reduce((s,it)=>s+it.importe,0);
          const _nCuotas=_cuotas.length;
          const _totTodo=_totAportes+_totCuotas;
          h+=`<div style="background:var(--cream);border-radius:12px;padding:12px 14px;margin-top:12px">
            <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Resumen del grupo</div>`;
          if(_nAportes>0){
            h+=`<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--border)">
              <span style="font-size:13px;color:var(--dark)">Aportes <span style="color:var(--muted)">· ${_nAportes} ${_nAportes===1?"asociado":"asociados"}</span></span>
              <span style="font-size:14px;font-weight:700;color:var(--dark);white-space:nowrap">${fmtEur(_totAportes)} €</span>
            </div>`;
          }
          if(_nCuotas>0){
            h+=`<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--border)">
              <span style="font-size:13px;color:var(--dark)">Cuotas de ayudas <span style="color:var(--muted)">· ${_nCuotas} ${_nCuotas===1?"cuota":"cuotas"}</span></span>
              <span style="font-size:14px;font-weight:700;color:var(--dark);white-space:nowrap">${fmtEur(_totCuotas)} €</span>
            </div>`;
          }
          h+=`<div style="display:flex;justify-content:space-between;align-items:center;padding-top:9px;margin-top:2px">
              <span style="font-size:13px;font-weight:800;color:var(--dark)">Total de todo</span>
              <span style="font-size:20px;font-weight:900;color:var(--brand,#1B4332);white-space:nowrap">${fmtEur(_totTodo)} €</span>
            </div>
          </div>`;
          // ── Eliminar grupo (confirmación de dos toques) ──
          const delKey="del-"+g.id;
          if(!edG){}
          else if(DESP[delKey]){
            h+=`<div style="display:flex;align-items:center;gap:8px;margin-top:16px">
              <span style="flex:1;font-size:13px;color:#A63A20;font-weight:700">¿Eliminar este grupo?</span>
              <button onclick="DESP['${delKey}']=false;render()" style="background:none;border:1.5px solid var(--border);border-radius:10px;color:var(--muted);font-size:13px;font-weight:700;cursor:pointer;padding:8px 14px">No</button>
              <button onclick="DESP['${delKey}']=false;borrarGrupo('${g.id}')" style="background:#C0492C;border:none;border-radius:10px;color:#fff;font-size:13px;font-weight:700;cursor:pointer;padding:8px 16px">Sí, eliminar</button>
            </div>`;
          } else {
            h+=`<button onclick="DESP['${delKey}']=true;render()" style="width:100%;background:none;border:1px solid #E8C9BE;border-radius:10px;color:#A63A20;font-size:13px;font-weight:700;cursor:pointer;padding:10px;margin-top:16px">🗑 Eliminar grupo</button>`;
          }
          h+=`</div>`;
        }
        h+=`</div>`;
      });
      h+=`</div>`;
    }
    h+=`</div>`;
    } // fin modo enfoque grupal

    h+=`</div>`; // cierra #cierre-listas
    // KPIs al final (solo si no hay ningún bloque abierto) · v45.42: + crear grupo y papeles del mes
    if(!hayAbierto){
      h+=crearGrupoHTML();
      h+=cierreMesHTML(); // v45.46: comprobación, papeles del mes y cerrar el mes
      h+=kpiHTML;
    }
      return h;
  };
  if(TAB==="mes"){
    const _grA=_nhAncho()?gruposCierre().find(g=>!!DESP["grupo-"+g.id]):null;
    if(!_nhAncho())h+=_mesHTML();
    else if(_grA){ DESP["grupo-"+_grA.id]=false; window._DK_SEL=_grA.id; const _cgF=CG_FORM; if(_cgF&&_cgF.gid===_grA.id)CG_FORM=null; // el formulario abierto de ese grupo, solo a la derecha (sin casillas repetidas)
      let izq; try{ izq=_mesHTML(); }finally{ DESP["grupo-"+_grA.id]=true; window._DK_SEL=null; CG_FORM=_cgF; }
      h+=`<div class="dk-cob"><div class="dk-izq">${izq}</div><div class="dk-der">${_mesHTML()}</div></div>`; }
    else h+=`<div class="dk-cob"><div class="dk-izq">${_mesHTML()}</div><div class="dk-der dk-vacio"><div style="font-size:44px">👈</div><div style="font-size:17px;font-weight:800;color:var(--dark);margin-top:8px">Toca «Abrir» en un grupo</div><div style="font-size:14px;color:var(--muted);margin-top:4px">Su detalle y la cuenta con el responsable se ven aquí, sin perder la lista.</div></div></div>`;
  }

  // ── PESTAÑA ASOCIADOS ──
  if(TAB==="asociados"){
    if(FICHA_ID){
      // Vista ficha individual
      const mFicha=DATA.members.find(x=>x.id===FICHA_ID);
      if(mFicha){h+=fichaHTML(mFicha);}
    } else {
      // Vista fusionada: filtros + fichas estilo reporte (tocables) + Recaudación + Resumen General
      const ordered=buildOrderedMembers().filter(activoEnReporte); // baja: fuera de la lista de Asociados (solo en Histórico)
      const totApt=totalAportesMes(rm,ry);
      h+=`<div id="capture" style="background:#F5F0EB;padding-bottom:10px">`;
      // 1) Recaudación — cobrado vs pendiente del MES EN CURSO (cálculos; el bloque se
      // pinta más abajo, DESPUÉS del desplegable de asociados — ver punto 3)
      const asocC=DATA.members.filter(m=>m.type==="asociado");
      const tercC=DATA.members.filter(m=>m.type==="tercero");
      const intSplit=asocC.reduce((a,m)=>{const s=dueSplit(m,rm,ry);a.cob+=s.cobrado;a.pen+=s.pendiente;return a;},{cob:0,pen:0});
      const extSplit=tercC.reduce((a,m)=>{const s=dueSplit(m,rm,ry);a.cob+=s.cobrado;a.pen+=s.pendiente;return a;},{cob:0,pen:0});
      const aptSplit=aportesSplit(rm,ry);
      // Aportes extra del mes (p.ej. aporte adicional al fondo). Se registran ya entregados,
      // por eso cuentan como cobrado dentro de "Aportes del mes".
      const aptCob=aptSplit.cobrado; // v45: el aporte elegido ese mes ya va en aportesSplit
      const totCob=intSplit.cob+extSplit.cob+aptCob;
      const totPen=intSplit.pen+extSplit.pen+aptSplit.pendiente;
      // Contador de aportes cobrados X/Y para mostrar junto a "Aportes del mes"
      const _mdRec=getMesData(rm,ry),_riRec=MONTHS.indexOf(rm);
      const _asocAct=DATA.members.filter(m=>m.type==="asociado"&&m.joinMonth&&((m.joinYear<ry)||(m.joinYear===ry&&MONTHS.indexOf(m.joinMonth)<=_riRec))&&activoEnReporte(m)&&!enPausaMes(m,rm,ry));
      const _aptPag=_asocAct.filter(m=>_mdRec.aportes&&_mdRec.aportes[m.id]).length;
      // Subtotal de devoluciones (internas + externas) antes de aportes
      const devCob=intSplit.cob+extSplit.cob;
      // Desglose de aportes puntuales a devolver este mes (pendiente vs ya devuelto) —
      // se calcula aquí porque Recaudación (punto 3, abajo) también lo necesita.
      const spl=salidasPuntualesSplit(rm,ry);
      const bj=resumenBajasMes(rm,ry); // v44.13: devoluciones por baja que se pagan este mes
      const rt=retiradasMes(rm,ry);    // v45.1: beneficio retirado sin salir que se paga este mes
      const salidasYaDevueltas=spl.items.filter(it=>it.devuelto).reduce((s,it)=>s+it.total,0);
      // 2) Botón para desplegar/plegar la lista de asociados (arranca plegada)
      const nAsociados=DATA.members.filter(m=>m.type==="asociado"&&activoEnReporte(m)).length;
      const nAyudasActivas=ordered.filter(m=>(m.loans||[]).some(l=>(l.pays||[]).some(p=>!p.paid))).length; // v45.23: personas, no ayudas
      // v45.39: Personas — la lista se ve siempre, con buscador arriba y filtros
      const nTerc=ordered.length-nAsociados;
      {
        h+=`<div class="mes-title" style="margin:6px 2px 10px">👥 <span>Personas <span style="font-weight:600;color:var(--muted)">· ${nAsociados} asociados${nTerc>0?` + ${nTerc} terceros`:""}</span></span></div>`; // v46.2: título y cifras en un solo bloque (antes se descolocaba)
        // Buscador de miembros
        h+=`<input id="asoc-search" type="text" placeholder="Buscar por nombre…" value="${escH(_BUSCA.asoc||"")}" oninput="_BUSCA.asoc=this.value;filtrarEnVivo(this.value,'#asoc-listas')"
          style="width:100%;padding:12px 14px;border:1.5px solid var(--border);border-radius:12px;font-size:16px;box-sizing:border-box;margin-bottom:10px">`;
        // Botones de filtro
        h+=`<div class="rep-filtros">
          <button class="rep-filtro ${REPORT_FILTER==="todos"?"on":""}" onclick="REPORT_FILTER='todos';render()">Todos<span class="filtro-num">${ordered.length}</span></button>
          <button class="rep-filtro ${REPORT_FILTER==="asoc"?"on":""}" onclick="REPORT_FILTER='asoc';render()">Asociados<span class="filtro-num">${nAsociados}</span></button>
          ${nTerc>0?`<button class="rep-filtro ${REPORT_FILTER==="terc"?"on":""}" onclick="REPORT_FILTER='terc';render()">Terceros<span class="filtro-num">${nTerc}</span></button>`:""}
          <button class="rep-filtro ${REPORT_FILTER==="activas"?"on":""}" onclick="REPORT_FILTER='activas';render()">Con ayuda<span class="filtro-num">${nAyudasActivas}</span></button>
        </div>`;
        // Fichas estilo reporte (tocables → abren la ficha completa)
        let lista=ordered;
        if(REPORT_FILTER==="activas"){
          const tieneActiva=m=>m.loans.some(l=>l.pays.some(p=>!p.paid));
          lista=ordered.filter(tieneActiva);
        }
        if(REPORT_FILTER==="asoc")lista=ordered.filter(m=>m.type==="asociado");
        if(REPORT_FILTER==="terc")lista=ordered.filter(m=>m.type==="tercero");
        h+=`<div id="asoc-listas">`;
        h+=listaPersonasHTML(lista); // v45.42: una línea por persona, por grupos (antes, la tarjeta grande de cada una)
        { // v45.47: quien ya salió pero aún no se le ha pagado sigue a mano aquí (si no, solo estaría en Histórico)
          const pend=DATA.members.filter(m=>m.baja&&!m.baja.pagada&&!activoEnReporte(m));
          if(pend.length)h+=`<div class="pl-sec" data-nombre="${escH(pend.map(m=>m.name).join(" | "))}"><div class="pl-tit">🚪 Han salido · falta pagarles <span>· ${pend.length}</span></div>${pend.map(m=>{const b=datosBaja(m);return `<button class="pl-fila" data-nombre="${escH(m.name)}" onclick="openFicha('${esc(m.id)}')"><span class="pl-txt"><span class="pl-nom">${escH(m.name)}</span><span class="pl-meta">Se le paga ${escH(b.fechaPago||"")}</span></span><span class="pl-est pend">${fmtEur(Math.abs(b.total||0))} €</span><span class="pl-fl">›</span></button>`;}).join("")}</div>`; }
        if(lista.length===0){
          h+=`<p style="text-align:center;color:var(--muted);font-size:14px;padding:20px 0">No hay miembros con ayudas activas este mes.</p>`;
        }
        h+=`</div>`;
        h+=`<div class="ini-rapidos" style="margin-top:14px">
          <button class="ini-rapido" onclick="openModal('member',{preset:'asociado'})">👤 Alta de asociado</button>
          <button class="ini-rapido" onclick="openModal('member',{preset:'tercero'})">🤝 Alta de tercero</button></div>`;
      }
      // v45.39: «Dinero del mes» está en Inicio y en Ayudas; la cartera pendiente, en Ayudas
      h+=`</div>`;
    }
  }

  // ── PESTAÑA HISTÓRICO (solo admin; nunca se renderiza en enlaces de asociado/grupo,
  //    porque render() hace return antes en READONLY_ID / ES_MODO_GRUPO / VISTA_ASOC) ──
  if(TAB==="historico"){
    const bajas=DATA.members.filter(m=>m.baja).sort((a,b)=>{
      const ka=a.baja.year*12+MONTHS.indexOf(a.baja.month), kb=b.baja.year*12+MONTHS.indexOf(b.baja.month);
      return kb-ka || a.name.localeCompare(b.name);
    });
    h+=barraVolverHTML("nhVolver()",escH(nhVolverTxt()),""); // v45.39: el Histórico está dentro de «Más» · v47.04: barra fija
    h+=`<div class="mes-card"><div class="mes-title" style="margin-bottom:10px">📜 Histórico — Bajas de asociados</div>`;
    if(bajas.length===0){
      h+=`<div style="text-align:center;padding:16px;color:var(--muted);font-size:13px">Aún no hay bajas registradas.</div>`;
    }else{
      // v44.13: tarjetas (legibles en el iPhone) con la gestión del pago de cada baja
      bajas.forEach(m=>{
        const b=datosBaja(m), pAct=mesPagoBaja(b);
        let optsPago="";{let i=MONTHS.indexOf(b.month)+(b.v18?0:1),y=b.year; /* v45.1: la salida v18 se paga el mes de baja (día 5) */ for(let k=0;k<6;k++){if(i>11){i=0;y++;}const sel=(MONTHS[i]===pAct.mes&&y===pAct.anio)?"selected":"";optsPago+=`<option value="${MONTHS[i]}|${y}" ${sel}>${MONTHS_FULL[i]} ${y}</option>`;i++;}}
        h+=`<div style="border:1px solid #ece5da;border-radius:14px;padding:12px 14px;margin-bottom:12px;background:#fff">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div><div style="font-size:16px;font-weight:800;color:var(--dark)">${escH(m.name)}</div>
              <div style="font-size:12.5px;color:var(--muted);margin-top:2px">Baja: ${escH(MONTHS_FULL[MONTHS.indexOf(b.month)]||b.month)} ${b.year}</div></div>
            <span style="flex-shrink:0;font-size:12px;font-weight:800;padding:4px 10px;border-radius:20px;background:${b.pagada?"#E3F1E7":"#FDECE8"};color:${b.pagada?"#1B7A3D":"#A63A20"}">${b.pagada?"✓ Pagado":"Pendiente"}</span>
          </div>
          ${b.v18?`<div style="font-size:12.5px;color:var(--muted);margin-top:2px">${b.tipo==="fin"?"Termina su permanencia":b.tipo==="indefinida"?"Sale de la indefinida":"Sale antes de terminar"} · último aporte: ${escH(MONTHS_FULL[MONTHS.indexOf(b.ultimoMes)]||"")} ${b.ultimoAnio}</div>`:""}
          <div style="display:flex;justify-content:space-between;font-size:13.5px;margin-top:10px"><span>Capital a devolver</span><b>${fmtEur(b.capitalDevuelto)} €</b></div>
          ${b.v18?`<div style="display:flex;justify-content:space-between;font-size:13.5px;margin-top:4px"><span>Beneficio que se le paga</span><b>${fmtEur(b.beneficioConservado)} €</b></div>
          ${b.ayudaDescontada?`<div style="display:flex;justify-content:space-between;font-size:13.5px;margin-top:4px;color:#A63A20"><span>Ayuda pendiente descontada</span><b>−${fmtEur(b.ayudaDescontada)} €</b></div>`:""}
          <div style="display:flex;justify-content:space-between;font-size:14.5px;margin-top:6px;padding-top:6px;border-top:1px solid #ece5da"><span>${b.total>=0?"Recibe":"Falta por cubrir (pasa a su avalista)"}</span><b>${fmtEur(Math.abs(b.total))} €</b></div>`:""}
          <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--muted);margin-top:4px"><span>Beneficio perdido (queda en el fondo)</span><span>${fmtEur(b.beneficioPerdido)} €</span></div>
          ${b.v18&&!b.pagada?`<div style="font-size:11.5px;color:var(--muted);margin-top:3px">Cifras provisionales: se fijan al marcarla como pagada.</div>`:""}
          ${b.pagada&&b.fechaPagada?`<div style="font-size:12px;color:#1B7A3D;margin-top:4px">Pagado el ${escH(b.fechaPagada)}</div>`:""}
          <div style="margin-top:12px;background:#FAF6F0;border:1px solid #ece5da;border-radius:10px;padding:10px">
            <label class="m-label" style="margin-bottom:6px">${b.v18?"Se paga en (entre el día 5 y el 10)":"Se paga en (día 5)"}</label>
            <select class="m-select" style="font-size:14px;margin-bottom:10px" onchange="setPagoBaja('${esc(m.id)}','mes',this.value)">${optsPago}</select>
            <button onclick="setPagoBaja('${esc(m.id)}','pagada',${b.pagada?"false":"true"})" style="width:100%;padding:11px;border-radius:10px;border:1.5px solid ${b.pagada?"#D9C9B0":"#2D6A4F"};background:${b.pagada?"#fff":"#2D6A4F"};color:${b.pagada?"#6E6048":"#fff"};font-size:14px;font-weight:800;cursor:pointer">${b.pagada?"↩ Marcar como pendiente":"✓ Marcar como pagada"}</button>
            ${b.v18?`<button onclick="salidaEnviarWA('${esc(m.id)}')" style="width:100%;margin-top:8px;padding:10px;border-radius:10px;border:none;background:#25D366;color:#fff;font-size:13.5px;font-weight:800;cursor:pointer">💬 Enviar resumen a ${escH(m.name.split(" ")[0])}</button>`:""}
          </div>
        </div>`;
      });
      const totalDev=_r2(bajas.reduce((s,m)=>s+(datosBaja(m).total||0),0));
      const totalPag=_r2(bajas.filter(m=>m.baja.pagada).reduce((s,m)=>s+(m.baja.total||0),0));
      h+=`<div style="text-align:right;margin-top:4px;font-weight:800;color:#7A2418;line-height:1.5">Total a devolver: ${fmtEur(totalDev)} €<br><span style="font-size:13px">Pagado: ${fmtEur(totalPag)} € · Pendiente: ${fmtEur(totalDev-totalPag)} €</span></div>`;
    }
    h+=`</div>`+historicoRetiradasHTML()+`<div class="mes-card" style="padding-top:10px;padding-bottom:10px"><div style="font-size:11px;color:var(--muted)">Sección de administración. Preparada para crecer (futuros: reingresos, cesiones de plaza).</div></div>`;
  }

  // ── PESTAÑA TORRE DE CONTROL (v46.50 · Maestro FO-8; solo admin, igual que Histórico) ──
  if(TAB==="torre")h+=torreHTML();

  // ── PESTAÑA ENVÍOS ──
  // ── PESTAÑA GESTIÓN ──
  if(TAB==="manage"&&MAS_SUB){ // v47.13: pantalla propia
    h+=_masSubHTML(DATA.members.filter(m=>m.type==="asociado"&&activoEnReporte(m)),DATA.members.filter(m=>m.type==="tercero"));
  } else if(TAB==="manage"){
    const asocAll=DATA.members.filter(m=>m.type==="asociado"&&activoEnReporte(m)); // baja: fuera de Gestión (solo en Histórico)
    const tercAll=DATA.members.filter(m=>m.type==="tercero");

    // v45.42: sin buscador ni «👥 Personas y ayudas» aquí: las personas (con su buscador) están en «Personas»
    // y editar o eliminar sus ayudas, en la ficha de cada una.
    // v45.39: las Solicitudes están en la pestaña «Ayudas». Aquí, lo de consultar y los ajustes.
    h+=nombresPorCorregirHTML(); // v45.49: solo sale si hay nombres con las mayúsculas mal puestas
    h+=`<div class="mas-sec">📂 Consultas</div>`; // v45.43: Más en tres apartados
    h+=torreGestionHeadHTML(); // v46.50: Torre de control, primera (también se abre desde Inicio)
    h+=`<div class="mg-acc-head" onclick="_Y_MAS=window.scrollY||0;TAB='historico';render();window.scrollTo(0,0)">
      <span>📜 Histórico <span style="font-weight:600;color:var(--muted)">· bajas y retiradas</span></span>
      <span class="mg-acc-fl ir" aria-hidden="true"></span></div>`;
    // ⏳ v45.28: fechas de fin de permanencia de los asociados (solo lectura)
    h+=permanenciasGestionHTML();
    // 🤝 v46.45: personas de confianza (SA-11) — quién la tiene, quién no y cuáles están por aprobar
    h+=autorizadosGestionHTML(asocAll);
    // 📞 v45.22: teléfonos de todos (para tenerlos guardados, sin enviar nada)
    h+=telefonosGestionHTML(asocAll,tercAll);
    // 🧾 v45.23: gastos administrativos (Maestro v18.9 · FO-6)
    h+=gastosGestionHTML();
    h+=`<div class="mas-sec">🔍 Revisión</div>`;
    // 🔍 Auditoría interna (dinero/reglas) — antes del auto-chequeo técnico
    h+=auditoriaInternaHTML();
    // 🛡️ Auto-chequeo del sistema · v45.43: plegado si todo está en verde (se abre solo si hay un aviso)
    h+=chequeoPlegableHTML();
    h+=`<div class="mas-sec">⚙️ Datos y ajustes</div>`;
    h+=appAsociadosGestionHTML(); // v45.52: app de asociados (códigos y fichas privadas)
    { const ab=!!DESP["mg-copia"], upd=DATA.updatedAt?new Date(DATA.updatedAt).toLocaleString("es-ES",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):"—";
      h+=`<div class="mg-acc-head" onclick="nhMasDesp('mg-copia')"><span>💾 Copia de seguridad <span style="font-weight:600;color:var(--muted)">· subida ${escH(upd)}</span></span><span class="mg-acc-fl${ab?" ab":""}" aria-hidden="true"></span></div>`;
      if(ab)h+=`<div style="background:#fff;border-radius:16px;padding:16px;margin:-4px 0 12px;border:1px solid var(--border)">
      <div style="font-size:13px;color:var(--muted);margin-bottom:12px">Cada noche se guarda una copia en tu ordenador (si está encendido). Aquí puedes guardar o recuperar los datos a mano.</div>
      <button class="backup-btn" style="background:#2D6A4F;color:#fff" onclick="subirAhoraNube()">☁️ Subir ahora a la nube</button>
      <button class="backup-btn backup-export" onclick="exportData()">📤 Exportar datos (JSON)</button>
      <button class="backup-btn backup-import" onclick="importData()">📂 Importar backup</button>
      <button style="width:100%;padding:8px;border:none;background:transparent;color:var(--muted);font-size:13px;text-decoration:underline;cursor:pointer" onclick="openModal('restaurar_backups',{})">Restaurar copia de seguridad local</button>
    </div>`; }
    { const ab=!!DESP["mg-cfg"];
      h+=`<div class="mg-acc-head" onclick="nhMasDesp('mg-cfg')"><span>⚙️ Configuración <span style="font-weight:600;color:var(--muted)">· retorno ${DATA.rate}&nbsp;% · mes nuevo el día ${DATA.diaAvisoProximo!=null?DATA.diaAvisoProximo:25}</span></span><span class="mg-acc-fl${ab?" ab":""}" aria-hidden="true"></span></div>`;
      if(ab)h+=configHTML(); }
    h+=pantallaAjustesHTML(); // v45.39: Texto grande
    h+=sesionHTML(); // v45.27

  }

  h+=`</div>`;
  h+=navInferiorHTML(); // v45.39: barra de abajo

  if(MODAL){
    const dismissable=MODAL.type!=="wa_queue"&&MODAL.type!=="sync_conflict"&&MODAL.type!=="otra_pestana";
    h+=`<div class="modal-bg${MODAL.type==="buscar"?" nh-busca":""}" ${dismissable?`onclick="closeModal()"`:""} ><div class="modal-sheet" onclick="event.stopPropagation()"><div class="modal-handle"></div>${_nhCerrarFijoHTML()}`; // v46.86: «✕ Cerrar» fijo
    if(MODAL.type==="member")h+=memberFormHTML();
    if(MODAL.type==="loan")h+=loanFormHTML();
    if(MODAL.type==="cierreloan")h+=cierreLoanFormHTML();
    if(MODAL.type==="editloan")h+=editLoanFormHTML();
    if(MODAL.type==="histloan")h+=histLoanFormHTML();
    if(MODAL.type==="preview")h+=previewFormHTML();
    if(MODAL.type==="link")h+=linkModalHTML();
    if(MODAL.type==="wa_queue")h+=waQueueModalHTML();
    if(MODAL.type==="history")h+=historyModalHTML();
    if(MODAL.type==="extra")h+=extraFormHTML();
    if(MODAL.type==="referido")h+=referidoFormHTML();
    if(MODAL.type==="ciclo")h+=cicloFormHTML();
    if(MODAL.type==="puntual")h+=puntualFormHTML();
    if(MODAL.type==="avalista")h+=avalistaFormHTML();
    if(MODAL.type==="grupo_link")h+=grupoLinkModalHTML();
    if(MODAL.type==="sync_conflict")h+=syncConflictModalHTML();
    if(MODAL.type==="memoria_llena")h+=memoriaLlenaModalHTML(); // v47.37
    if(MODAL.type==="otra_pestana")h+=otraPestanaModalHTML(); // v47.35
    if(MODAL.type==="restaurar_backups")h+=restaurarBackupsModalHTML();
    if(MODAL.type==="baja")h+=bajaFormHTML();
    if(MODAL.type==="salida_ok")h+=salidaOkModalHTML(); // v45.31
    if(MODAL.type==="salida_opciones")h+=salidaOpcionesModalHTML(); // v45.33
    if(MODAL.type==="pausa")h+=pausaFormHTML(); // v45.33
    if(MODAL.type==="pausa_ok")h+=pausaOkModalHTML(); // v45.33
    if(MODAL.type==="retirada")h+=retiradaFormHTML();
    if(MODAL.type==="sim")h+=simuladorHTML();
    if(MODAL.type==="importar")h+=importarModalHTML(); // v45.21
    if(MODAL.type==="bienvenida")h+=bienvenidaModalHTML(); // v45.21
    if(MODAL.type==="telefono")h+=telefonoModalHTML(); // v45.22
    if(MODAL.type==="buscar")h+=buscarModalHTML(); // v47.14
    if(MODAL.type==="ayuda_ok")h+=ayudaOkModalHTML(); // v45.39
    if(MODAL.type==="solvarias")h+=solVariasModalHTML(); // v46.54 · AY-9
    if(MODAL.type==="soltemporal")h+=solTemporalModalHTML(); // v46.54 · AT-1
    if(MODAL.type==="cg_cola")h+=cgColaModalHTML(); // v45.43
    if(MODAL.type==="cg_lista")h+=cgListaModalHTML(); // v45.85
    if(MODAL.type==="cg_envio")h+=cgEnvioModalHTML(); // v46.7
    if(MODAL.type==="nombre")h+=nombreModalHTML(); // v45.50
    if(MODAL.type==="autorizado")h+=autorizadoModalHTML(); // v46.45 · SA-11
    if(MODAL.type==="app_cola")h+=appColaModalHTML(); // v45.52
    if(MODAL.type==="tel_import")h+=telImportModalHTML(); // v45.73
    if(MODAL.type==="app_tarjeta")h+=appTarjetaModalHTML(); // v45.52
    if(MODAL.type==="app_qr")h+=appQrModalHTML(); // v47.30
    h+=`</div></div>`;
  }
  document.getElementById("app").innerHTML=h;
}

function sendCardHTML(m,rm,ry,dimmed){
  const dMes=due(m,rm,ry);
  const dTot=pendAll(m);
  const isTerc=m.type==="tercero";
  const isSel=SEND_SELECTED.has(m.id);
  const selClass=isSel?(isTerc?"terc-selected":"selected"):"";
  const btnId=`copy-${m.id}`;
  return`<div class="send-card ${selClass}${dimmed?" no-cuota-this-month":""}" data-envio-nombre="${escH(m.name.toLowerCase())}" onclick="toggleSendSelect('${esc(m.id)}')">
    <div class="send-card-head">
      <div class="send-card-info">
        <div class="send-card-name">${escH(m.name)}</div>
        <div class="send-card-meta">${isTerc?"🤝 ref: "+escH(avalistaNombre(m)||"—"):"👥 Asociado"} · ${m.loans.length} ayuda${m.loans.length>1?"s":""}</div>
      </div>
      <div class="send-amt-wrap">
        ${dMes>0
          ?`<div class="send-amt-this">${fmtEur(dMes)} €</div><div class="send-amt-label">este mes</div>`
          :`<div class="send-amt-none">sin cuota<br>en ${rm}</div>`
        }
        ${dTot>dMes?`<div class="send-amt-future">Pend. total: ${fmtEur(dTot)} €</div>`:""}
      </div>
      <div class="send-card-check">${isSel?"✓":""}</div>
    </div>
    <div class="send-card-bottom">
      <button id="${btnId}" class="copy-btn ${isTerc?"terc-type":""}" onclick="event.stopPropagation();copyText(mText(DATA.members.find(x=>x.id==='${esc(m.id)}')),this.id)">📋 Copiar mensaje</button>
      <button class="preview-btn" onclick="event.stopPropagation();openPreview('${esc(m.id)}')">👁️</button>
    </div>
  </div>`;
}

function cardHTML(m,isT,tappable){
  const{reportMonth:rm,reportYear:ry}=DATA;
  // Total: SIEMPRE el mes del sistema (misma fuente que fichaHTML y fichaResumenHTML —
  // Bloque 8 v2: antes esta tarjeta usaba el mes OBJETIVO como mes principal y podía no
  // coincidir con lo que el asociado ve al entrar en su ficha o en el reporte grupal).
  const totSis=totalDelMes(m,rm,ry);
  const d=totSis.totalCuotas; // Total de cuotas del MES DEL SISTEMA (sin el aporte mensual)
  // mesObjetivo (desgloseDelMes) se usa SOLO para decidir si mostrar el aviso secundario
  // "Próximo": informa de quien ya pagó por adelantado, sin cambiar el total principal.
  const dObj=desgloseDelMes(m);
  const hayAdelanto=(dObj.mesObj!==rm||dObj.anioObj!==ry);
  let proximoHTML="";
  if(hayAdelanto){
    const iRep=MONTHS.indexOf(rm);
    const iSig=(iRep+1)%12, ySig=ry+(iRep+1>=12?1:0);
    const totSig=totalDelMes(m,MONTHS[iSig],ySig).totalCuotas;
    if(totSig>0){
      proximoHTML=`<div style="font-size:11px;color:rgba(255,255,255,.75);margin-top:2px">Próximo: ${fmtEur(totSig)} € de ${MONTHS_FULL[iSig]} ${ySig}</div>`;
    }
  }
  const hCount=memberHistoryCount(m);
  // Fundador: asociado que ingresó en agosto 2025
  const esFundador=(m.type==="asociado"&&m.joinMonth==="Ago"&&m.joinYear===2025);
  let h=`<div id="card-capture-${m.id}" style="background:#F5F0EB;padding:4px 0 8px">`;
  const tapAttr=tappable?` onclick="openFicha('${esc(m.id)}')" style="cursor:pointer${esFundador?';border-left:3px solid #C9A227':''}"`:(esFundador?' style="border-left:3px solid #C9A227"':"");
  h+=`<div class="card ${isT?"terc":""}"${tapAttr}><div class="card-head" style="display:block"><div class="card-name" style="font-size:23px">${escH(window.NH_ES_APP_ASOCIADOS?nombreCorto(m):m.name)}</div>${esFundador?`<span style="display:inline-block;margin-top:4px;font-size:11px;font-weight:700;color:#9A7B1A;background:#FBF3DC;border:1px solid #EAD9A0;border-radius:20px;padding:2px 10px;letter-spacing:.3px">⭐ Fundador</span>`:""}${avalistaNombre(m)?`<div class="card-ref">Referido por ${escH(avalistaNombre(m))}</div>`:""}`;
  if(m.joinMonth){
    const lv=memberLevel(m);
    const months=memberMonths(m);
    const ben=beneficioGuardado(m); // v45.1: descontado lo ya retirado
    h+=`<div class="member-info" style="font-size:14px"><span>📅 Miembro desde ${MONTHS_FULL[MONTHS.indexOf(m.joinMonth)]} ${m.joinYear}</span></div>`;
    h+=`<div class="member-stat-grid">
      <div class="mstat"><div class="mstat-val">${months}</div><div class="mstat-lbl">meses</div></div>
      <div class="mstat"><div class="mstat-val nivel-badge" style="font-size:14px">${m.ciclo===0?"∞":m.ciclo!=null?m.ciclo:"⛔"}</div><div class="mstat-lbl">permanencia</div></div>
      <div class="mstat"><div class="mstat-val" style="color:#2D6A4F">${fmtEur(ben)}€</div><div class="mstat-lbl">beneficio</div></div>
    </div>`;
  }
  h+=`</div>`;
  if(m.loans.length===0){
    h+=`<div style="padding:16px;text-align:center;color:var(--muted);font-size:14px">Sin ayudas activas</div>`;
  }
  m.loans.forEach((loan,li)=>{
    const activeIdx=activePayIndex(loan,rm,ry);
    h+=`<div class="loan"${li>0?' style="border-top:1px dashed #E8E0D8"':""}>`;
    h+=`<div class="loan-row"><div><div class="loan-lbl">Ayuda ${loan.gMonth} ${loan.gYear}</div><div class="loan-amt">${fmtEur(loan.capital)},00 €</div></div></div>`;
    h+=`<div class="timeline">`;
    loan.pays.forEach((p,pi)=>{
      const isActive=(pi===activeIdx);
      const st=(p.aplazada&&!p.paid)?"aplazada":p.paid?"paid":isActive?"due":"future";
      const impPi=fmtEur(cuotaDe(loan,pi));
      if(tappable){
        h+=`<div class="cuota cuota-${st}${esUltimaCuota(loan,pi)?" cuota-ultima":""}"><div class="cuota-month">${p.m}</div><div class="cuota-val" style="white-space:nowrap">${impPi} €</div><div class="cuota-status">${p.aplazada&&!p.paid?"⏸ APLAZ.":p.paid?"PAGADA":isActive?"POR PAGAR":"—"}</div></div>`;
      } else {
        const armadaC=_cuotaArmada===m.id+"|"+loan.id+"|"+pi; // v45.21: dos toques (sin confirm)
        h+=`<button class="cuota cuota-${st}${esUltimaCuota(loan,pi)?" cuota-ultima":""}"${armadaC?' style="outline:3px solid #C75B0E;outline-offset:1px"':""} onclick="cuotaToque('${esc(m.id)}','${esc(loan.id)}',${pi})"><div class="cuota-month">${p.m}</div><div class="cuota-val" style="white-space:nowrap">${impPi} €</div><div class="cuota-status">${p.aplazada&&!p.paid?"⏸ APLAZ.":p.paid?"PAGADA":isActive?"POR PAGAR":"—"}</div></button>`;
      }
    });
    h+=`</div></div>`;
  });
  if(m.loans.length>0){
    h+=`<div class="total-ban"><div class="total-ban-lbl">Cuotas de ${MONTHS_FULL[MONTHS.indexOf(rm)].toLowerCase()} ${ry}${m.loans.length>1?` (${m.loans.length} ayudas)`:""}</div><div class="total-ban-val">${fmtEur(d)} €</div>${proximoHTML}</div>`;
  }
  h+=`</div></div>`;
  return h;
}

// Abre la pestaña Gestión y lanza el auto-chequeo de código la primera vez.
let _Y_MAS=0; // v46.13: volver de Histórico al mismo sitio de «Más»
function irGestion(){
  TAB="manage";
  if(!CODE_CHECKS.ran && !CODE_CHECKS.running) runCodeChecks();
  render();
}
// Comprueba que el archivo PUBLICADO sigue teniendo los arreglos críticos intactos.
// Se descarga a sí mismo (igual que el aviso de "nueva versión") y examina el texto;
// la comprobación del tope/beneficio extra no necesita descarga: ejecuta el cálculo
// real con datos de prueba que no tocan la información de ningún asociado.
function runCodeChecks(force){
  if(CODE_CHECKS.running) return;
  if(CODE_CHECKS.ran && !force) return;
  CODE_CHECKS.running=true;
  if(TAB==="manage")render();
  const url=location.href.split("?")[0]+"?_selfcheck="+Date.now();
  fetch(url,{cache:"no-store"}).then(r=>r.text()).then(async html=>{
    // v45.36: la app está repartida en archivos; sanitizeData vive en js/datos.js. Se descarga
    // ese archivo (con la misma versión) y se examina igual. Si no lo hay (app de un solo
    // archivo), se examina el propio index.html como antes.
    const mDat=html.match(/<script src="(js\/datos\.js[^"]*)"/);
    let src=html;
    if(mDat){ const u=new URL(mDat[1],location.href); u.searchParams.set("_selfcheck",Date.now());
      src=await fetch(u.href,{cache:"no-store"}).then(r=>{ if(!r.ok)throw new Error("datos.js "+r.status); return r.text(); }); }
    // Solo se examina el texto ANTERIOR a este propio auto-chequeo: así el código
    // de esta comprobación (que menciona estos mismos textos) no se confunde consigo
    // mismo y da un falso "todo bien" si algo real hubiera sido borrado.
    const limite=src.indexOf('function runCodeChecks');
    const zona=limite>-1?src.slice(0,limite):src;
    const iSD=zona.indexOf('function sanitizeData(');
    let ok1=false,ok2=false,ok5=false;
    if(iSD>-1){
      // Busca la llave '}' que cierra de verdad sanitizeData (contando llaves,
      // no basta con mirar si el texto siguiente "termina en }").
      let i=zona.indexOf('{',iSD),depth=0,iClose=-1;
      for(;i<zona.length;i++){
        if(zona[i]==='{')depth++;
        else if(zona[i]==='}'){depth--;if(depth===0){iClose=i;break;}}
      }
      if(iClose>-1){
        const resto=zona.slice(iClose+1,iClose+1+200);
        ok1=/^\s*const URL_PARAMS=new URLSearchParams\(window\.location\.search\);/.test(resto);
        const entre=zona.slice(iSD,iClose);
        ok2=/origen\s*===\s*"app"/.test(entre) && /id\.charAt\(0\)\s*===\s*"m"/.test(entre);
        // Protección añadida en v43.23: un asociado del archivo (INITIAL) al que le
        // cambian el nombre en caliente debe seguir reconociéndose por su id, si no
        // sanitizeData lo trata como fantasma y lo borra (bug real: caso [asociado]).
        ok5=/validIds\.has\(m\.id\)/.test(entre);
      }
    }
    const zonaMeta=mDat?html:zona; // las etiquetas anti-caché están siempre en index.html
    const ok3 = zonaMeta.includes('Cache-Control" content="no-cache, no-store, must-revalidate"')
      && zonaMeta.includes('http-equiv="Pragma" content="no-cache"')
      && zonaMeta.includes('http-equiv="Expires" content="0"');
    CODE_CHECKS.online=true; CODE_CHECKS.ok1=ok1; CODE_CHECKS.ok2=ok2; CODE_CHECKS.ok3=ok3; CODE_CHECKS.ok5=ok5;
  }).catch(()=>{ CODE_CHECKS.online=false; }).then(()=>{
    try{
      const t1=tarifaNivelMes({joinMonth:"Ago",joinYear:2025,ciclo:24},"2026-08")===10; // mes venc 12 → Nivel 1
      const t2=tarifaNivelMes({joinMonth:"Ago",joinYear:2025,ciclo:24},"2026-09")===12; // mes venc 13 → Nivel 2
      const b1=levelBenefit({joinMonth:DATA.reportMonth,joinYear:DATA.reportYear,aporte:100});
      const b2=levelBenefit({joinMonth:DATA.reportMonth,joinYear:DATA.reportYear,aporte:50});
      CODE_CHECKS.ok4 = t1 && t2 && b1===20 && b2===10;
    }catch(e){ CODE_CHECKS.ok4=false; }
    CODE_CHECKS.ran=true; CODE_CHECKS.running=false; CODE_CHECKS.ts=Date.now();
    if(TAB==="manage")render();
  });
}
// Tarjeta "🔍 Auditoría interna" (Gestión): SOLO informa (auditarNH nunca corrige nada).
// v45.80: cuadre 5 bajo demanda (pinta la ficha de cada persona dos veces: tarda un poco)
let CUADRE_FICHAS=null;
function revisarFichasAhora(){ CUADRE_FICHAS={err:cuadreFichas(),t:Date.now()}; render(); }
function _cuadreFichasHTML(){
  const r=CUADRE_FICHAS;
  return `<div style="margin-top:8px;padding:9px 10px;border-radius:10px;background:#fff;border:1px solid #DCE9E0;color:#1B4332">
    <div style="font-size:12.5px;font-weight:800">Cuadre 5 · lo que ve cada asociado en su app = lo que ves tú</div>
    ${r?(r.err.length?r.err.map(e=>`<div style="display:flex;gap:8px;margin:4px 0;font-size:12.5px;color:#7A2418"><span>❌</span><span>${escH(e)}</span></div>`).join(""):`<div style="font-size:12.5px;margin-top:3px">✅ Todas las fichas coinciden (revisado a las ${new Date(r.t).toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"})})</div>`):""}
    <button onclick="revisarFichasAhora()" style="margin-top:6px;width:100%;padding:8px;border-radius:9px;border:1.5px solid #2D6A4F;background:#fff;color:#1B4332;font-weight:800;font-size:13px">🔎 ${r?"Volver a revisar":"Revisar las fichas ahora"}</button></div>`;
}
function auditoriaInternaHTML(){
  const r=auditarNHCached();
  const nE=r.errores.length,nA=r.advertencias.length;
  const ok=nE===0;
  const linea=(txt,esError)=>`<div style="display:flex;align-items:flex-start;gap:8px;margin:4px 0;font-size:12.5px"><span>${esError?"❌":"⚠️"}</span><span>${escH(txt)}</span></div>`;
  return `<div class="mg-audit" style="background:${ok?"#F0F7F2":"#FDF0EE"};border:1px solid ${ok?"#9FC9B0":"#E3A79B"};border-radius:12px;padding:16px;margin:0 0 8px;font-size:13px;line-height:1.5;color:${ok?"#1B4332":"#7A2418"}">
    <button onclick="AUDIT_OPEN=!AUDIT_OPEN;render()" aria-expanded="${AUDIT_OPEN?"true":"false"}" style="width:100%;gap:12px;background:none;border:none;display:flex;align-items:center;justify-content:space-between;cursor:pointer;padding:0;text-align:left;color:inherit">
      <span style="font-weight:800;font-size:16px">🔍 Auditoría interna — ${ok?"✅ Todo cuadra":`${nE} error${nE>1?"es":""}`}${nA>0?` · ${nA} aviso${nA>1?"s":""}`:""}</span>
      <span class="mg-acc-fl${AUDIT_OPEN?" ab":""}" aria-hidden="true"></span>
    </button>
    ${AUDIT_OPEN?`<div style="margin-top:10px">
      ${nE===0&&nA===0?`<div style="font-size:12.5px">Sin errores ni avisos. Los ${(function(){let c=0;DATA.members.forEach(m=>{c+=(m.loans||[]).length+(m.closedLoans||[]).length;});return c;})()} ayudas registradas cuadran.</div>`:""}
      ${r.errores.map(e=>linea(e,true)).join("")}
      ${r.advertencias.map(a=>linea(a,false)).join("")}
      ${_cuadreFichasHTML()}
      <div style="border-top:1px solid ${ok?"#cfe0d5":"#f0c9c2"};margin:10px 0 8px"></div>
      <button style="width:100%;padding:10px;border:none;border-radius:10px;background:${ok?"#2D6A4F":"#C0492C"};color:#fff;font-weight:700" onclick="AUDIT_OPEN=false;render();toast('Auditoría cerrada — no se ha corregido nada automáticamente')">Cerrar</button>
    </div>`:""}
  </div>`;
}
function chequeoHTML(){
  let totalLoans=0; DATA.members.forEach(m=>{totalLoans+=(m.loans||[]).length;});
  let lsRaw=""; try{lsRaw=localStorage.getItem(KEY)||"";}catch(e){lsRaw="";}
  let lsLoans=null;
  try{const lsObj=JSON.parse(lsRaw);let c=0;(lsObj.members||[]).forEach(m=>{c+=(m.loans||[]).length;});lsLoans=c;}catch(e){lsLoans=null;}
  const upd=DATA.updatedAt?new Date(DATA.updatedAt).toLocaleString("es-ES"):"(sin fecha)";
  const chk=[];
  const linea=(ok,txt)=>`<div style="display:flex;align-items:flex-start;gap:8px;margin:3px 0"><span>${ok?"✅":"⚠️"}</span><span>${txt}</span></div>`;
  // Igual que linea(), pero admite un tercer estado "aún comprobando" (⏳) y uno
  // de "sin conexión" para no dar una falsa alarma cuando no hay internet.
  const lineaEstado=(estado,txtOk,txtMal,txtEspera,txtSinConexion)=>{
    const icono = estado===true?"✅":estado===false?"⚠️":"⏳";
    const txt = estado===true?txtOk:estado===false?txtMal:estado==="offline"?txtSinConexion:txtEspera;
    return `<div style="display:flex;align-items:flex-start;gap:8px;margin:3px 0"><span>${icono}</span><span>${txt}</span></div>`;
  };
  const coincide = (lsLoans===null) || (lsLoans===totalLoans);
  chk.push(linea(coincide, coincide
    ? "Ayudas guardadas correctamente ("+totalLoans+" en memoria y en el teléfono)"
    : "Descuadre: "+totalLoans+" en memoria vs "+lsLoans+" en el teléfono — avisar al soporte"));
  const syncOk = SYNC_STATUS==="ok";
  chk.push(linea(syncOk, syncOk
    ? "Conectado con la nube — los asociados ven tus cambios"
    : "Sin confirmar subida a la nube — pulsa «Subir ahora» antes de cerrar"));

  const s1 = !CODE_CHECKS.ran ? null : (!CODE_CHECKS.online ? "offline" : CODE_CHECKS.ok1);
  chk.push(lineaEstado(s1,
    "Código de arranque intacto (no se queda en pantalla en blanco)",
    "Aviso: el código de arranque cambió de posición — avisar al soporte",
    "Comprobando código de arranque…",
    "Sin conexión: no se pudo comprobar el código de arranque"));
  const s2 = !CODE_CHECKS.ran ? null : (!CODE_CHECKS.online ? "offline" : CODE_CHECKS.ok2);
  chk.push(lineaEstado(s2,
    "Protección de asociados creados en la app activa",
    "Aviso: no se detecta la protección de asociados creados en la app — avisar al soporte",
    "Comprobando protección de asociados…",
    "Sin conexión: no se pudo comprobar la protección de asociados"));
  const s3 = !CODE_CHECKS.ran ? null : (!CODE_CHECKS.online ? "offline" : CODE_CHECKS.ok3);
  chk.push(lineaEstado(s3,
    "Etiquetas anti-caché presentes (el iPhone no usa versiones viejas)",
    "Aviso: faltan etiquetas anti-caché — avisar al soporte",
    "Comprobando etiquetas anti-caché…",
    "Sin conexión: no se pudo comprobar la caché"));
  const s5 = !CODE_CHECKS.ran ? null : (!CODE_CHECKS.online ? "offline" : CODE_CHECKS.ok5);
  chk.push(lineaEstado(s5,
    "Miembros del archivo (INITIAL) se conservan por id al renombrarlos",
    "Aviso: un asociado renombrado en caliente podría borrarse solo al recargar — avisar al soporte",
    "Comprobando protección de renombrados…",
    "Sin conexión: no se pudo comprobar la protección de renombrados"));
  const s4 = !CODE_CHECKS.ran ? null : CODE_CHECKS.ok4;
  chk.push(lineaEstado(s4,
    "Cálculo de tope de mes y beneficio extra correcto",
    "Aviso: el cálculo de tope de mes o beneficio extra no da el resultado esperado — avisar al soporte",
    "Comprobando cálculo de tope y beneficio extra…",
    "Comprobando cálculo de tope y beneficio extra…"));

  return `<div style="background:#F0F7F2;border:2px solid #2D6A4F;border-radius:14px;padding:14px;margin-top:-4px;margin-bottom:12px;font-size:13px;line-height:1.5;color:#1B4332">
    ${chk.join("")}
    <div style="border-top:1px solid #cfe0d5;margin:10px 0 8px"></div>
    <div>☁️ Última subida a la nube: <b>${upd}</b></div>
    <div style="display:flex;gap:8px;margin-top:10px">
      ${syncOk?"":`<button style="flex:1;padding:10px;border:none;border-radius:10px;background:#2D6A4F;color:#fff;font-weight:700" onclick="subirAhoraNube()">☁️ Subir ahora</button>`}<!-- v45.43: solo si hace falta (también está en Copia de seguridad) -->
      <button style="flex:1;padding:10px;border:none;border-radius:10px;background:#E07A3A;color:#fff;font-weight:700" onclick="diagLeerLS();runCodeChecks(true)">🔄 Re-verificar</button>
    </div>
  </div>`;
}
function chequeoPlegableHTML(){ // v45.43
  const html=chequeoHTML(), nMal=(html.match(/⚠️/g)||[]).length, nEsp=(html.match(/⏳/g)||[]).length;
  const ab=DESP["mg-chq"]!=null?!!DESP["mg-chq"]:nMal>0; // con un aviso se abre solo
  const est=nMal?`<span style="color:#A93C25">⚠️ ${nMal} ${nMal===1?"aviso":"avisos"}</span>`:nEsp?`<span style="color:var(--muted)">⏳ sin terminar de comprobar</span>`:`<span style="color:#1B7A3D">✅ todo en verde</span>`;
  return `<div class="mg-acc-head" onclick="nhMasDesp('mg-chq')"><span>🛡️ Auto-chequeo · ${est}</span><span class="mg-acc-fl${ab?" ab":""}" aria-hidden="true"></span></div>`+(ab?html:"");
}
function configHTML(){
  return `<div style="background:#fff;border-radius:16px;padding:16px;margin:-4px 0 12px;border:1px solid var(--border)">
    <div class="cfg-row">
      <div><div class="cfg-label">Retorno compartido por cuota</div><div class="cfg-sub">% sobre el capital en cada cuota. Es una regla del Documento Maestro: cámbialo solo si cambia el Maestro. Afecta a las ayudas nuevas.</div></div>
      ${DESP["cfg-rate"]?`<input id="cfg-rate" class="cfg-input" type="number" value="${DATA.rate}" min="0" step="0.5"> %`:`<span style="white-space:nowrap;font-weight:800;font-size:16px">${DATA.rate} %</span>`}
    </div>
    ${DESP["cfg-rate"]?"":`<button onclick="DESP['cfg-rate']=true;render()" style="background:none;border:none;color:var(--muted);font-size:13px;text-decoration:underline;cursor:pointer;padding:0 0 8px">🔒 Cambiar el retorno</button>`}<!-- v45.43: protegido -->
    <div class="cfg-row">
      <div><div class="cfg-label">Día en que se pasa al mes siguiente</div><div class="cfg-sub">Desde este día la app y los enlaces de los asociados muestran ya el mes siguiente (aportes y cuotas). Normalmente el 25.</div></div>
      <input id="cfg-diaaviso" class="cfg-input" type="number" value="${DATA.diaAvisoProximo!=null?DATA.diaAvisoProximo:25}" min="1" max="28">
    </div>
    <button style="width:100%;padding:12px;border:none;border-radius:12px;background:var(--accent);color:#fff;font-size:14px;font-weight:700;margin-top:12px" onclick="saveCfg()">💾 Guardar configuración</button>
  </div>`;
}
function manageHTML(m,isT){
  const memArmed=(_delMemberArmed===m.id);
  let h=`<div class="mg-card" data-nombre="${escH((m.name||"").toLowerCase())}"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div><div style="font-weight:700;font-size:16px;color:${isT?"var(--terc)":"var(--dark)"}">${escH(m.name)}</div><div style="font-size:12px;color:var(--muted)">${isT?"Ref: "+escH(avalistaNombre(m)||"—"):"Asociado"} · ${m.loans.length} ayuda${m.loans.length>1?"s":""}</div></div><button class="del-btn ${memArmed?"armed":""}" onclick="delMember('${esc(m.id)}')">${memArmed?"¿Seguro?":"🗑️"}</button></div>`;
  if(memArmed&&esPrincipalDeGrupo(m.id)){
    h+=`<div style="background:#FFF8F0;border:1px solid #F5D5B0;border-radius:10px;padding:9px 11px;margin:-2px 0 12px;font-size:12px;color:#7A4A1E">⚠️ Es principal de un grupo de Cierre — su enlace de grupo dejará de funcionar. Toca 🗑️ otra vez para confirmar.</div>`;
  }
  m.loans.forEach(l=>{
    const armed=(_delLoanArmed===(m.id+"|"+l.id));
    const _cu=(l.cuotas&&l.cuotas.length===l.n)?l.cuotas:ayudaCuotas(l.capital,l.n,l.rate).cuotas;
    const _iguales=_cu.every(x=>x===_cu[0]);
    const _txt=_iguales
      ?`${l.n} cuotas de ${fmtEur(_cu[0])} € · total ${fmtEur(l.total)} €`
      :`${l.n} cuotas · total ${fmtEur(l.total)} € (${fmtEur(Math.max(..._cu))} € y ${fmtEur(Math.min(..._cu))} €)`;
    h+=`<div class="mg-loan"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
      <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:600;color:#555">${l.gMonth} ${l.gYear} · ${fmtEur(l.capital)} €</div><div style="font-size:12px;color:#999">${_txt}</div></div>
      <button class="edit-btn" style="padding:6px 10px;font-size:12px" onclick="openModal('editloan',{mid:'${esc(m.id)}',lid:'${esc(l.id)}'})">✏️</button>
      <button class="del-btn ${armed?"armed":""}" style="padding:6px 10px;font-size:12px" onclick="delLoan('${esc(m.id)}','${esc(l.id)}')">${armed?"¿Seguro?":"✕"}</button>
    </div></div>`;
  });
  h+=`<button class="add-loan-btn" onclick="solDesdeGestion('${esc(m.id)}')">+ Nueva solicitud</button>`; // v45.16: las ayudas nuevas entran por Solicitudes
  if((m.history||[]).length>0){
    h+=`<button class="add-loan-btn" style="background:#EFE7DC;color:#7A6A55;margin-top:6px" onclick="openModal('histloan',{mid:'${esc(m.id)}'})">🧹 Corregir historial de ayudas</button>`;
  }
  if(!isT){ // Dar de baja: solo asociados (los terceros salen del grupo por otro mecanismo — ver TAREA FUTURA)
    h+=`<button class="add-loan-btn" style="background:#FDECE8;color:#A63A20;margin-top:6px" onclick="openSalida('${esc(m.id)}')">🚪 Salida del fondo</button>`;
  }
  h+=`</div>`;
  return h;
}

// v45.1: retiradas del beneficio guardado sin salir (PE-5, PE-7) con su gestión de pago
function historicoRetiradasHTML(){
  const lista=[]; DATA.members.forEach(m=>(m.retiradas||[]).filter(r=>!r.anulada).forEach(r=>lista.push({m,r})));
  lista.sort((a,b)=>b.r.finIdx-a.r.finIdx||a.m.name.localeCompare(b.m.name));
  let h=`<div class="mes-card"><div class="mes-title" style="margin-bottom:10px">💶 Retiradas de beneficio (sin salir)</div>`;
  if(!lista.length)return h+`<div style="text-align:center;padding:12px;color:var(--muted);font-size:13px">Aún no hay retiradas anotadas. Se anotan al ampliar la permanencia (⚙️) o en el aniversario de la indefinida (aviso del cierre).</div></div>`;
  lista.forEach(({m,r})=>{
    const imp=importeRetirada(m,r), k="anular-"+r.id, armado=!!DESP[k];
    h+=`<div style="border:1px solid #ece5da;border-radius:14px;padding:12px 14px;margin-bottom:12px;background:#fff">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
        <div><div style="font-size:16px;font-weight:800;color:var(--dark)">${escH(m.name)}</div>
          <div style="font-size:12.5px;color:var(--muted);margin-top:2px">${r.motivo==="aniv"?"Aniversario de la indefinida":"Al ampliar su permanencia"} · beneficio hasta ${_txtIdx(r.finIdx)}</div></div>
        <span style="flex-shrink:0;font-size:12px;font-weight:800;padding:4px 10px;border-radius:20px;background:${r.pagada?"#E3F1E7":"#FDECE8"};color:${r.pagada?"#1B7A3D":"#A63A20"}">${r.pagada?"✓ Pagado":"Pendiente"}</span>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:14.5px;margin-top:10px"><span>Importe${r.pagada?"":" (provisional)"}</span><b>${fmtEur(imp)} €</b></div>
      <div style="font-size:12.5px;color:var(--muted);margin-top:3px">Se paga del 5 al 10 de ${_txtIdx(pagoRetiradaIdx(r))}${r.pagada&&r.fechaPagada?` · pagado el ${escH(r.fechaPagada)}`:""}</div>
      <div style="display:flex;gap:8px;margin-top:10px">
        <button onclick="setPagoRetirada('${esc(m.id)}','${esc(r.id)}','pagada',${r.pagada?"false":"true"})" style="flex:2;padding:11px;border-radius:10px;border:1.5px solid ${r.pagada?"#D9C9B0":"#2D6A4F"};background:${r.pagada?"#fff":"#2D6A4F"};color:${r.pagada?"#6E6048":"#fff"};font-size:14px;font-weight:800;cursor:pointer">${r.pagada?"↩ Marcar como pendiente":"✓ Marcar como pagada"}</button>
        ${r.pagada?"":`<button onclick="${armado?`setPagoRetirada('${esc(m.id)}','${esc(r.id)}','anular',true)`:`DESP['${k}']=true;render()`}" style="flex:1;padding:11px;border-radius:10px;border:1.5px solid #D9C9B0;background:${armado?"#C0492C":"#fff"};color:${armado?"#fff":"#6E6048"};font-size:13px;font-weight:700;cursor:pointer">${armado?"¿Anular?":"Anular"}</button>`}
      </div></div>`;
  });
  return h+`</div>`;
}
