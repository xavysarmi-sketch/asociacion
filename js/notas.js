// ══ v46.67 · NOTAS PERSONALES DEL COORDINADOR (Ángel 26/11/2026) ══════════════════════════════════════════════
// Una nota por grupo (debajo de la cuenta con el jefe) y una por persona (📝 junto a su nombre en Cobros). Con fecha;
// se pueden editar y archivar. FUERA DE LA CONTABILIDAD: no van en DATA, sino en Firebase privado/notas (solo las lee y
// escribe la cuenta del administrador; reglas: match /privado/{doc}), con copia en este móvil. Así NUNCA entran en las
// cuentas, la auditoría, el Excel, sync_nh.py ni nh_balance.py (leen nh/data), ni en las fichas de la app de asociados.
// La app de asociados no carga este archivo (NO_ASOCIADOS en verificar_app.js).
// Solo declaraciones: el estado (NOTAS, NOTAS_EST, NOTA_ED) está en arranque.js. Leer las notas no escribe en DATA.
const NOTAS_LS="nh-notas-v1", NOTAS_PEND="nh-notas-pend";
function _notasLS(){ try{ return JSON.parse(localStorage.getItem(NOTAS_LS)||"null"); }catch(e){ return null; } }
function _notasGuardaLS(){ try{ localStorage.setItem(NOTAS_LS,JSON.stringify(NOTAS||{})); }catch(e){} }
function _notasPend(){ try{ return JSON.parse(localStorage.getItem(NOTAS_PEND)||"[]"); }catch(e){ return []; } }
function _notasSetPend(a){ try{ if(a.length)localStorage.setItem(NOTAS_PEND,JSON.stringify(a)); else localStorage.removeItem(NOTAS_PEND); }catch(e){} }
async function _notasSubir(op){ if(!window._fbNotas)throw new Error("sin nube"); if(op.lib){ if(!window._fbNotas.guardarLib)throw new Error("sin nube"); await window._fbNotas.guardarLib(op.id,op.ap,op.mig||null); return; } await window._fbNotas.guardar(op.tipo,op.id,op.nota,op.arch||null); } // v47.01: op.lib = apunte de la libreta
// Se leen de la nube la primera vez que se pinta una nota (y se reintenta como mucho cada 30 s si no hay conexión)
function _notasCargar(){
  if(NOTAS===null)NOTAS=_notasLS()||{};
  if(NOTAS_EST==="ok"||NOTAS_EST==="cargando")return;
  if(NOTAS_EST.indexOf("err:")===0&&Date.now()-(+NOTAS_EST.slice(4))<30000)return;
  if(!window._fbNotas){ NOTAS_EST="err:"+Date.now(); return; }
  NOTAS_EST="cargando";
  (async()=>{
    try{
      const pend=_notasPend(); for(const op of pend)await _notasSubir(op); _notasSetPend([]); // lo que se guardó sin conexión
      const d=await window._fbNotas.leer(); NOTAS={grupos:d.grupos||{},personas:d.personas||{},archivo:d.archivo||[],libreta:d.libreta||{},libretaMig:d.libretaMig||{}}; // v47.01: + libreta
      NOTAS_EST="ok"; _notasGuardaLS();
      try{ await _libMigrar(); }catch(e){ console.warn("[NH] Libreta: no se pudieron pasar las notas (se intentará la próxima vez)",e); } // v47.01: con las notas de la nube de ese momento, una sola vez
    }catch(e){ NOTAS_EST="err:"+Date.now(); console.warn("[NH] Notas: no se han podido leer de la nube (se ve la copia de este móvil)",e); }
    if(typeof render==="function")render();
  })();
}
function _notaHoy(){ const d=new Date(); return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+"/"+d.getFullYear(); }
function _nota(tipo,id){ _notasCargar(); return (NOTAS&&NOTAS[tipo]&&NOTAS[tipo][id])||null; }
function _notaAplicar(op){
  if(!NOTAS)NOTAS={}; NOTAS[op.tipo]=NOTAS[op.tipo]||{};
  if(op.nota)NOTAS[op.tipo][op.id]=op.nota; else delete NOTAS[op.tipo][op.id];
  if(op.arch)(NOTAS.archivo=NOTAS.archivo||[]).push(op.arch);
  _notasGuardaLS();
  _notasSubir(op).catch(()=>{ _notasSetPend([..._notasPend(),op]); toast("⚠️ Sin conexión: la nota queda en este móvil y se subirá al volver a abrirla",5000); });
}
function notaEditar(tipo,id){ NOTA_ED={tipo,id}; render(); setTimeout(()=>{ const t=document.getElementById("nota-txt"); if(t)t.focus(); },60); }
function notaGuardar(tipo,id){
  const t=String((document.getElementById("nota-txt")||{}).value||"").trim().slice(0,1000);
  if(!t){ toast("Escribe la nota o toca Cancelar"); return; }
  const ant=_nota(tipo,id), nota=ant?{t,f:ant.f,e:_notaHoy()}:{t,f:_notaHoy()};
  _notaAplicar({tipo,id,nota}); NOTA_ED=null; render(); toast("Nota guardada · no cuenta en las cuentas");
}
function notaArchivar(tipo,id){
  const n=_nota(tipo,id); if(!n)return; delete DESP["notaarch-"+tipo+"-"+id];
  _notaAplicar({tipo,id,nota:null,arch:Object.assign({tipo,id,a:_notaHoy()},n)}); render(); toast("Nota archivada");
}
// Caja de la nota (borde de rayas: no es dinero)
function _notaCajaHTML(tipo,id,tit){
  const n=_nota(tipo,id), ed=!!(NOTA_ED&&NOTA_ED.tipo===tipo&&NOTA_ED.id===id), k=esc(id);
  const cab=`<div class="nota-cab"><b>📝 ${tit}</b><span class="nota-aviso">No cuenta en las cuentas</span></div>`;
  if(ed)return `<div class="nota-caja">${cab}
    <textarea id="nota-txt" class="nota-txt" rows="3" maxlength="1000" placeholder="Escribe lo que quieras recordar…">${escH(n?n.t:"")}</textarea>
    <div class="nota-btns"><button class="nota-b" onclick="NOTA_ED=null;render()">Cancelar</button><button class="nota-b pri" onclick="notaGuardar('${tipo}','${k}')">Guardar nota</button></div></div>`;
  if(!n)return tipo==="grupos"?`<button class="nota-nueva" onclick="notaEditar('grupos','${k}')">📝 ＋ Nota del grupo <small>· no cuenta en las cuentas</small></button>`:"";
  const ka="notaarch-"+tipo+"-"+id, arm=!!DESP[ka];
  return `<div class="nota-caja">${cab}
    <div class="nota-texto">${escH(n.t).replace(/\n/g,"<br>")}</div>
    <div class="nota-pie"><span class="nota-fecha">${n.e?"Cambiada el "+n.e:"Escrita el "+n.f}</span>
      <span class="nota-btns"><button class="nota-b" onclick="notaEditar('${tipo}','${k}')">✏️ Editar</button><button class="nota-b${arm?" arm":""}" onclick="${arm?`notaArchivar('${tipo}','${k}')`:`DESP['${esc(ka)}']=true;render()`}">${arm?"¿Archivar? Toca otra vez":"🗄 Archivar"}</button></span></div></div>`;
}
function notaGrupoHTML(g){ return `<div style="margin-top:12px">${_notaCajaHTML("grupos",g.id,"Nota del grupo")}</div>`; }
// v46.71 (Ángel 28/11/2026): la nota del grupo, en una línea (icono + inicio del texto); al tocarla se abre para editar o archivar
function notaGrupoLineaHTML(g){
  const n=_nota("grupos",g.id), ed=!!(NOTA_ED&&NOTA_ED.tipo==="grupos"&&NOTA_ED.id===g.id), k="notaab-grupos-"+g.id;
  if(!n||ed)return notaGrupoHTML(g); // sin nota: «📝 ＋ Nota del grupo» (ya es una línea) · escribiendo: el cuadro de siempre
  if(DESP[k])return `<div style="margin-top:12px">${_notaCajaHTML("grupos",g.id,"Nota del grupo")}<button class="nota-cerrar" onclick="DESP['${esc(k)}']=false;render()">Cerrar la nota</button></div>`;
  return `<button class="nota-linea" onclick="DESP['${esc(k)}']=true;render()" aria-expanded="false"><span class="nota-linea-t">▸ Notas internas · fuera del saldo</span></button>`;
}
function notaPersonaBotonHTML(mid){ const n=_nota("personas",mid);
  return ` <button class="nota-ico${n?" con":""}" onclick="notaEditar('personas','${esc(mid)}')" aria-label="${n?"Cambiar la nota":"Añadir una nota"}" title="Nota personal (no cuenta en las cuentas)">📝</button>`; }
function notaPersonaHTML(mid){ const n=_nota("personas",mid), ed=!!(NOTA_ED&&NOTA_ED.tipo==="personas"&&NOTA_ED.id===mid);
  return (n||ed)?`<div style="margin:6px 0 2px 10px">${_notaCajaHTML("personas",mid,"Nota")}</div>`:""; }

// ══ v47.01 · «📒 MI LIBRETA» (Ángel 10/12/2026) ═══════════════════════════════════════════════════════════════════
// El cuaderno personal del coordinador: apuntes con fecha, texto, grupo o persona (por ID; el nombre se busca al pintar) y una cifra
// en € que NO CUENTA (solo para recordar). Se pueden editar, tachar/destachar y borrar (dos toques). Igual que las notas: va en
// privado/notas (campo «libreta», un apunte por clave, siempre con todos sus campos para que el guardado con merge no deje restos),
// nunca en DATA; sin conexión queda en el móvil (NOTAS_PEND) y se sube al volver. Las notas antiguas (grupos/personas/archivo) se
// quedan guardadas como copia y ya no se enseñan: al leer de la nube por primera vez con esta versión pasan a apuntes (las archivadas,
// tachadas) y cada una se apunta en «libretaMig», para que nunca pase dos veces ni vuelva si se borra el apunte.
function _libAll(){ _notasCargar(); return (NOTAS&&NOTAS.libreta)||{}; }
function _libTs(f){ const m=String(f||"").match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m?new Date(+m[3],+m[2]-1,+m[1]).getTime():0; }
function _libLista(filtro){ const A=_libAll(); return Object.keys(A).filter(id=>A[id]&&(!filtro||filtro(A[id]))).map(id=>Object.assign({id},A[id])).sort((a,b)=>(b.ts||0)-(a.ts||0)); }
function _libSinTachar(gid){ return _libLista(a=>!a.ta&&a.g===gid).length; }
function _libAp(o){ return {t:String(o.t||""),f:o.f||_notaHoy(),e:o.e||null,ta:o.ta||null,g:o.g||null,p:o.p||null,eur:(o.eur>0?+o.eur:null),ts:o.ts||Date.now()}; }
function _libAplicar(id,ap,mig){
  if(!NOTAS)NOTAS={}; NOTAS.libreta=NOTAS.libreta||{};
  if(ap)NOTAS.libreta[id]=ap; else delete NOTAS.libreta[id];
  if(mig){ NOTAS.libretaMig=Object.assign(NOTAS.libretaMig||{},mig); }
  _notasGuardaLS();
  const op={lib:1,id,ap:ap||null,mig:mig||null};
  _notasSubir(op).catch(()=>{ _notasSetPend([..._notasPend(),op]); toast("⚠️ Sin conexión: el apunte queda en este móvil y se subirá al volver",5000); });
}
// Paso de las notas antiguas a la libreta (solo tras leer la nube: así usa las notas de ese momento). No borra las notas antiguas.
// UNA SOLA VEZ en todos los aparatos (Ángel 10/12/2026): se hace en una transacción de privado/notas que deja la marca
// libretaMig._hecho {fecha, n, abiertas, tachadas}; si la marca ya está (la puso otro aparato), no se repite. Sin conexión no se hace.
function _libConstruir(d){
  const lib={}, mig={}, hoy=_notaHoy(); let abiertas=0, tachadas=0;
  const h=s=>{ let x=0; for(const c of String(s))x=(x*31+c.charCodeAt(0))|0; return (x>>>0).toString(36); };
  ["grupos","personas"].forEach(tipo=>Object.keys(d[tipo]||{}).forEach(id=>{ const n=d[tipo][id]; if(!n||!n.t)return; const src=tipo[0]+":"+id+":"+h(n.t+"|"+n.f);
    lib["m"+tipo[0]+"-"+h(src)]=_libAp({t:n.t,f:n.f,e:n.e,g:tipo==="grupos"?id:null,p:tipo==="personas"?id:null,ts:_libTs(n.e||n.f)}); mig[src]=hoy; abiertas++; }));
  (d.archivo||[]).forEach(n=>{ if(!n||!n.t)return; const src="a:"+n.tipo+":"+n.id+":"+h(n.t+"|"+n.f+"|"+n.a);
    lib["ma-"+h(src)]=_libAp({t:n.t,f:n.f,e:n.e,ta:n.a||hoy,g:n.tipo==="grupos"?n.id:null,p:n.tipo==="personas"?n.id:null,ts:_libTs(n.e||n.f)}); mig[src]=hoy; tachadas++; });
  return {libreta:lib,mig,resumen:{fecha:hoy,n:abiertas+tachadas,abiertas,tachadas}};
}
async function _libMigrar(){
  if((NOTAS.libretaMig&&NOTAS.libretaMig._hecho)||!window._fbNotas||!window._fbNotas.migrarLib)return;
  const r=await window._fbNotas.migrarLib(_libConstruir); if(!r||!r.datos)return;
  NOTAS.libreta=r.datos.libreta||{}; NOTAS.libretaMig=r.datos.libretaMig||{}; _notasGuardaLS();
  if(r.hecho){ const x=r.resumen; console.info("[NH] Libreta: pasadas "+x.n+" notas ("+x.abiertas+" abiertas, "+x.tachadas+" tachadas)");
    if(x.n)toast("📒 Notas pasadas a la libreta: "+x.n+" ("+x.abiertas+" sin tachar, "+x.tachadas+" tachadas). No se ha perdido nada",6000); }
}
function _libQuien(a){
  if(a.g){ const g=(typeof gruposCierre==="function"?gruposCierre():[]).find(x=>x.id===a.g), p=g&&DATA.members.find(m=>m.id===g.principalId); return "👥 Grupo de "+(p?p.name.split(" ")[0]:"(ya no existe)"); }
  if(a.p){ const m=DATA.members.find(x=>String(x.id)===String(a.p)); return "👤 "+(m?m.name:"(ya no está)"); }
  return ""; }
function _libOpciones(sel){
  const gs=(typeof gruposCierre==="function"?gruposCierre():[]).map(g=>({g,p:DATA.members.find(m=>m.id===g.principalId)})).filter(x=>x.p).sort((a,b)=>a.p.name.localeCompare(b.p.name,"es"));
  const ms=DATA.members.filter(m=>!m.baja||"p:"+m.id===sel).slice().sort((a,b)=>a.name.localeCompare(b.name,"es"));
  const o=(v,t)=>`<option value="${escH(v)}"${v===sel?" selected":""}>${escH(t)}</option>`;
  return o("","— Ninguno —")+`<optgroup label="Grupos">${gs.map(x=>o("g:"+x.g.id,"👥 Grupo de "+x.p.name.split(" ")[0])).join("")}</optgroup><optgroup label="Personas">${ms.map(m=>o("p:"+m.id,"👤 "+m.name)).join("")}</optgroup>`;
}
function libNuevo(donde,g,p){ LIB_ED={id:null,donde,g:g||null,p:p||null}; render(); setTimeout(()=>{ const t=document.getElementById("lib-t"); if(t)t.focus(); },60); }
function libEditar(id,donde){ const a=_libAll()[id]; if(!a)return; LIB_ED={id,donde,g:a.g,p:a.p}; render(); setTimeout(()=>{ const t=document.getElementById("lib-t"); if(t)t.focus(); },60); }
function libGuardar(){
  if(!LIB_ED)return; const t=String((document.getElementById("lib-t")||{}).value||"").trim().slice(0,1000);
  if(!t){ toast("Escribe el apunte o toca Cancelar"); return; }
  const sel=String((document.getElementById("lib-sel")||{}).value||""), eur=parseFloat(String((document.getElementById("lib-eur")||{}).value||"").replace(",","."));
  const g=sel.indexOf("g:")===0?sel.slice(2):null, p=sel.indexOf("p:")===0?sel.slice(2):null, ant=LIB_ED.id?_libAll()[LIB_ED.id]:null;
  const id=LIB_ED.id||("l"+Date.now().toString(36)), ap=_libAp(ant?Object.assign({},ant,{t,g,p,eur,e:_notaHoy()}):{t,g,p,eur});
  _libAplicar(id,ap); LIB_ED=null; render(); toast("Apunte guardado · no cuenta en las cuentas");
}
function libTachar(id){ const a=_libAll()[id]; if(!a)return; _libAplicar(id,_libAp(Object.assign({},a,{ta:a.ta?null:_notaHoy()}))); render(); toast(a.ta?"Apunte destachado":"Apunte tachado"); }
function libBorrar(id){ delete DESP["libdel-"+id]; _libAplicar(id,null); render(); toast("Apunte borrado"); }
function _libFormHTML(){
  const a=LIB_ED.id?_libAll()[LIB_ED.id]:null, sel=LIB_ED.g?"g:"+LIB_ED.g:LIB_ED.p?"p:"+LIB_ED.p:"";
  return `<div class="lib-card lib-form"><div class="lib-cab"><b>📒 ${a?"Cambiar el apunte":"Nuevo apunte"}</b><span class="lib-nc">No cuenta en las cuentas</span></div>
    <label for="lib-t">Qué quieres apuntar</label><textarea id="lib-t" rows="3" maxlength="1000" placeholder="Escribe lo que quieras recordar…">${escH(a?a.t:"")}</textarea>
    <label for="lib-sel">Grupo o persona <span>(opcional)</span></label><select id="lib-sel">${_libOpciones(sel)}</select>
    <label for="lib-eur">Cifra en € <span>(opcional, solo para recordar)</span></label><div class="lib-fila"><input id="lib-eur" type="number" inputmode="decimal" min="0" step="0.01" value="${a&&a.eur>0?escH(String(a.eur)):""}"><b>no cuenta</b></div>
    <div class="lib-bts"><button onclick="LIB_ED=null;render()">Cancelar</button><button class="pri" onclick="libGuardar()">Guardar apunte</button></div></div>`;
}
function _libApHTML(a,donde){
  if(LIB_ED&&LIB_ED.id===a.id&&LIB_ED.donde===donde)return _libFormHTML();
  const q=_libQuien(a), kd="libdel-"+a.id, arm=!!DESP[kd], k=esc(a.id), d=esc(donde);
  return `<div class="lib-ap${a.ta?" tachado":""}"><div class="lib-ap-t">${escH(a.t).replace(/\n/g,"<br>")}</div>
    ${q||a.eur>0?`<div class="lib-ap-m">${q?`<span class="lib-tag">${escH(q)}</span>`:""}${a.eur>0?`<span class="lib-eur">${fmtEur(a.eur)} € <span>· no cuenta</span></span>`:""}</div>`:""}
    <div class="lib-f">${escH(a.f)}${a.e?" · cambiado el "+escH(a.e):""}${a.ta?" · tachado el "+escH(a.ta):""}</div>
    <div class="lib-bts"><button onclick="libEditar('${k}','${d}')">✏️ Editar</button><button onclick="libTachar('${k}')">${a.ta?"↩️ Destachar":"✔️ Tachar"}</button><button class="${arm?"arm":""}" onclick="${arm?`libBorrar('${k}')`:`DESP['${esc(kd)}']=true;render()`}">${arm?"¿Borrar? Toca otra vez":"🗑 Borrar"}</button></div></div>`;
}
// Botón arriba en Cobros y la libreta entera (sin tachar primero, los más nuevos arriba; los tachados, plegados)
function libBotonHTML(){
  const n=_libLista(a=>!a.ta).length, ab=!!DESP.libreta;
  let h=`<button class="lib-btn" onclick="DESP.libreta=!DESP.libreta;LIB_ED=null;render()" aria-expanded="${ab}">📒 Libreta <small>${n?n+" sin tachar":"vacía"} ${ab?"⌃":"›"}</small></button>`;
  if(!ab)return h;
  const vivos=_libLista(a=>!a.ta), tach=_libLista(a=>!!a.ta), at=!!DESP["libtach"];
  h+=`<div class="lib-card"><div class="lib-cab"><b>📒 Mi libreta</b><span class="lib-nc">No cuenta en las cuentas</span></div>`;
  h+=LIB_ED&&!LIB_ED.id&&LIB_ED.donde==="lib"?_libFormHTML():`<button class="lib-mas" onclick="libNuevo('lib')">＋ Apunte</button>`;
  if(!vivos.length&&!tach.length)h+=`<div class="lib-vacia">Aún no hay apuntes.</div>`;
  vivos.forEach(a=>{ h+=_libApHTML(a,"lib"); });
  if(tach.length){ h+=`<button class="lib-plg" onclick="DESP.libtach=!DESP.libtach;render()" aria-expanded="${at}">Tachados (${tach.length}) <span>${at?"⌃":"⌄"}</span></button>`;
    if(at)tach.forEach(a=>{ h+=_libApHTML(a,"lib"); }); }
  return h+`</div>`;
}
// Dentro de cada grupo: solo sus apuntes sin tachar y «＋ Apunte» con el grupo ya elegido
function libGrupoHTML(g){
  const ls=_libLista(a=>!a.ta&&a.g===g.id), d="g:"+g.id, nuevo=LIB_ED&&!LIB_ED.id&&LIB_ED.donde===d;
  if(!ls.length&&!nuevo)return `<button class="lib-nueva" onclick="libNuevo('${esc(d)}','${esc(g.id)}')">📒 ＋ Apunte del grupo <small>· no cuenta en las cuentas</small></button>`;
  let h=`<div class="lib-grp"><div class="lib-grp-cab"><span>📒 Apuntes del grupo${ls.length?" ("+ls.length+")":""}</span>${nuevo?"":`<button onclick="libNuevo('${esc(d)}','${esc(g.id)}')">＋ Apunte</button>`}</div>`;
  if(nuevo)h+=_libFormHTML();
  ls.forEach(a=>{ h+=_libApHTML(a,d); });
  return h+`</div>`;
}
// Debajo de una persona (en su grupo): sus apuntes sin tachar
function libPersonaHTML(mid){
  const ls=_libLista(a=>!a.ta&&String(a.p)===String(mid)), d="p:"+mid;
  return ls.length?`<div class="lib-per">${ls.map(a=>_libApHTML(a,d)).join("")}</div>`:"";
}
