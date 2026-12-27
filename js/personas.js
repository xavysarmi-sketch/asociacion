// Nuevos Horizontes · personas.js
// Personas: ficha, altas, permanencia, referidos, retiradas, salida, pausa, teléfonos y bienvenida
// Parte de la app (versión en APP_VERSION, js/utilidades… se cargan en el orden de index.html).
// Solo declaraciones: no ejecuta nada al cargarse (el arranque está en js/arranque.js).
function memberHistoryCount(m){return (m.history||[]).length;}
function memberHistoryTotal(m){return (m.history||[]).reduce((s,h)=>s+h.capital,0);}
function openHistory(mid){const m=DATA.members.find(x=>x.id===mid);if(!m)return;MODAL={type:"history",member:m};render();}
function historyModalHTML(){
  const m=MODAL.member;
  const hist=(m.history||[]).slice().sort((a,b)=>{
    if(a.gYear!==b.gYear)return b.gYear-a.gYear;
    return MONTHS.indexOf(b.gMonth)-MONTHS.indexOf(a.gMonth);
  });
  const total=hist.reduce((s,h)=>s+h.capital,0);
  const months=memberMonths(m);
  const cuotasPagadas=aportesPagadosCount(m);
  const totalAp=memberTotalAportes(m);
  const isTerc=m.type==="tercero";
  let h=`<div class="modal-title">📋 Historial — ${escH(m.name)}</div>`;

  // Bloque superior: información del socio
  h+=`<div style="background:linear-gradient(135deg,#1B4332,#2D6A4F);border-radius:14px;padding:16px;margin-bottom:14px;color:#fff">`;
  if(isTerc){
    h+=`<div style="font-size:12px;color:rgba(255,255,255,.7);font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px">🤝 Tercero</div>`;
    h+=`<div style="font-size:14px">Avalado por <b>${escH(avalistaNombre(m)||"—")}</b></div>`;
  }else{
    h+=`<div style="font-size:12px;color:rgba(255,255,255,.7);font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">🏠 Asociado</div>`;
    if(m.joinMonth){
      h+=`<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:4px">`;
      h+=`<div><div style="font-size:11px;color:rgba(255,255,255,.65);text-transform:uppercase;letter-spacing:.5px">Miembro desde</div><div style="font-size:15px;font-weight:700;margin-top:2px">${MONTHS_FULL[MONTHS.indexOf(m.joinMonth)]} ${m.joinYear}</div></div>`;
      h+=`<div><div style="font-size:11px;color:rgba(255,255,255,.65);text-transform:uppercase;letter-spacing:.5px">Meses activo</div><div style="font-size:15px;font-weight:700;margin-top:2px">${months} ${months===1?"mes":"meses"}</div></div>`;
      h+=`</div>`;
      h+=`<div style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,.2);display:flex;justify-content:space-between;align-items:center">`;
      h+=`<div><div style="font-size:11px;color:rgba(255,255,255,.65);text-transform:uppercase;letter-spacing:.5px">Total de aportes acumulados</div><div style="font-size:11px;color:rgba(255,255,255,.5);margin-top:2px">${cuotasPagadas} ${cuotasPagadas===1?"mes pagado":"meses pagados"}</div></div>`;
      h+=`<div style="font-size:22px;font-weight:800">${fmtEur(totalAp)} €</div>`;
      h+=`</div>`;
    }
  }
  h+=`</div>`;

  // Resumen de ayudas
  h+=`<div style="background:#fff;border:2px solid var(--border);border-radius:14px;padding:14px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center">`;
  h+=`<div><div style="font-size:13px;color:var(--muted);font-weight:600">Ayudas recibidas</div><div style="font-size:11px;color:var(--muted);margin-top:2px">Total a lo largo del tiempo</div></div>`;
  h+=`<div style="text-align:right"><div style="font-size:30px;font-weight:900;color:var(--accent);line-height:1">${hist.length}</div></div>`;
  h+=`</div>`;

  // Lista de ayudas (más reciente arriba)
  if(!hist.length){
    h+=`<div style="text-align:center;padding:24px 12px;color:var(--muted);background:#F9F9F7;border-radius:12px;font-size:14px">Sin ayudas recibidas hasta la fecha</div>`;
  }else{
    h+=`<div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;padding:0 4px">📅 Detalle de ayudas (más reciente primero)</div>`;
    h+=`<div style="background:#fff;border:1px solid var(--border);border-radius:14px;overflow:hidden">`;
    hist.forEach((a,i)=>{
      h+=`<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 16px${i<hist.length-1?";border-bottom:1px solid var(--border)":""}">`;
      h+=`<div><div style="font-size:15px;font-weight:700;color:var(--dark)">${MONTHS_FULL[MONTHS.indexOf(a.gMonth)]} ${a.gYear}</div></div>`;
      h+=`<div style="font-size:18px;font-weight:800;color:var(--accent)">${fmtEur(a.capital)} €</div>`;
      h+=`</div>`;
    });
    h+=`</div>`;
    // Total al final
    h+=`<div style="background:var(--bg);border:2px dashed var(--accent);border-radius:12px;padding:14px;margin-top:12px;display:flex;justify-content:space-between;align-items:center">`;
    h+=`<div style="font-size:14px;font-weight:700;color:var(--dark)">💰 Total recibido</div>`;
    h+=`<div style="font-size:22px;font-weight:900;color:var(--dark)">${fmtEur(total)} €</div>`;
    h+=`</div>`;
  }
  return h;
}
// v45.23: eliminar desde la ficha (mismo doble toque); al borrarla se vuelve a la lista
function eliminarDesdeFicha(mid){ delMember(mid); if(!DATA.members.some(x=>x.id===mid)){ FICHA_ID=null; render(); } }
function delMember(mid){
  if(_delMemberArmed!==mid){
    _delMemberArmed=mid;
    render();
    toast(esPrincipalDeGrupo(mid)?"⚠️ Su enlace de grupo dejará de funcionar. Toca de nuevo 🗑️ para confirmar":"Toca de nuevo 🗑️ para confirmar",4000);
    setTimeout(()=>{if(_delMemberArmed===mid){_delMemberArmed=null;render();}},4000);
    return;
  }
  _delMemberArmed=null;
  // v44.19: su bono por referido sale de la ficha de quien lo trajo (solo meses aún sin cobrar)
  const borrado=DATA.members.find(m=>m.id===mid);
  let extra="";
  if(borrado&&borrado.referidoPor){
    const q=quitarBonoReferido(borrado.referidoPor,borrado.name);
    const ref=DATA.members.find(m=>m.id===borrado.referidoPor), nom=ref?ref.name.split(" ")[0]:"quien lo trajo";
    if(q.quitados.length)extra+=` · bono de ${nom} retirado`;
    if(q.cobrados.length)extra+=` · ojo: el bono de ${nom} en ${q.cobrados.join(", ")} ya se cobró y se deja`;
  }
  DATA.members=DATA.members.filter(m=>m.id!==mid);
  save();toast("Eliminado ✓"+extra,extra?6000:undefined);render();
}

// v45.42 · GRUPO EN EL ALTA: hay que elegir (un grupo, uno nuevo o «Sin grupo»), para que nadie quede
// suelto en Cobros. Se propone el grupo de quien lo avala o lo trajo (o el de su solicitud).
function _altaGrupoSugerido(tipo,refId){
  const so=MODAL&&MODAL.sol?(DATA.solicitudes||[]).find(x=>x.id===MODAL.sol):null;
  if(so&&so.grupoGid&&gruposCierre().some(g=>g.id===so.grupoGid))return so.grupoGid;
  return refId?_grupoDe(refId):"";
}
function altaGrupoOpcionesHTML(tipo,sel){
  const grs=gruposCierre().map(g=>({g,p:DATA.members.find(m=>m.id===g.principalId)})).filter(x=>x.p).sort((a,b)=>a.p.name.localeCompare(b.p.name));
  return `<option value="">— Elegir grupo —</option>${grs.map(({g,p})=>`<option value="${esc(g.id)}"${sel===g.id?" selected":""}>Grupo de ${escH(p.name)}</option>`).join("")}`
    +(tipo==="asociado"?`<option value="__nuevo"${sel==="__nuevo"?" selected":""}>＋ Grupo nuevo (será el responsable)</option>`:"")
    +`<option value="__ninguno"${sel==="__ninguno"?" selected":""}>Sin grupo (me paga a mí)</option>`;
}
function altaGrupoCambio(){
  const el=document.getElementById("m-grupo"); if(!el)return;
  const tipo=document.querySelector(".m-opt.active[data-type]")?.dataset.type||"asociado";
  const refId=(document.getElementById(tipo==="tercero"?"m-ref":"m-refdo")||{}).value||"";
  const mano=el.dataset.mano==="1", sug=_altaGrupoSugerido(tipo,refId);
  let sel=mano?el.value:sug; if(tipo!=="asociado"&&sel==="__nuevo")sel="";
  el.innerHTML=altaGrupoOpcionesHTML(tipo,sel);
  const hint=document.getElementById("m-grupo-hint");
  if(hint)hint.textContent=(!mano&&sel&&sel===sug)?(tipo==="tercero"?"Propuesto: el grupo de su avalista. Puedes cambiarlo.":"Propuesto: el grupo de quien lo trajo. Puedes cambiarlo."):"";
}
function _altaAplicarGrupo(m,gSel){
  if(!m||!gSel||gSel==="__ninguno"||_grupoDe(m.id))return "";
  if(gSel==="__nuevo"){ if(m.type!=="asociado")return ""; gruposCierre().push({id:"G"+Date.now(),principalId:m.id,miembros:[]}); return " · grupo nuevo"; }
  const g=gruposCierre().find(x=>x.id===gSel); if(!g||g.principalId===m.id)return "";
  if(!g.miembros)g.miembros=[]; g.miembros.push(m.id);
  const p=DATA.members.find(x=>x.id===g.principalId); return ` · en el grupo de ${p?p.name.split(" ")[0]:""}`;
}
function addMemberSubmit(convertir,vuelve){ // v46.57: vuelve = dar de alta de nuevo a quien salió (SA-8)
  const name=nombreBonito(document.getElementById("m-name").value);if(!name)return; // v45.47: mayúsculas bien puestas
  const gSel=(document.getElementById("m-grupo")||{}).value||""; // v45.42
  if(!gSel){toast("⛔ Elige su grupo (o «Sin grupo»)",3500);const gEl=document.getElementById("m-grupo");if(gEl)gEl.scrollIntoView({block:"center"});return;}
  const telAlta=_telLimpio(document.getElementById("m-phone")?.value); // v45.21: opcional
  const type=document.querySelector(".m-opt.active[data-type]")?.dataset.type||"asociado";
  // v45 (PE-1): un asociado no se da de alta sin permanencia
  const cicloEl=document.querySelector(".l-ci-opt.active"), apEl=document.querySelector(".l-ap-opt.active");
  if(type==="asociado"&&!cicloEl){toast("⛔ Elige su permanencia (12, 24, 36 meses o indefinida)",3500);return;}
  const cicloAlta=cicloEl?parseInt(cicloEl.dataset.ciclo):null, aporteAlta=apEl?parseInt(apEl.dataset.ap):50;
  const ref=type==="tercero"?(document.getElementById("m-ref")?.value||null):null; // ref = avalistaId (select), no texto libre
  // v44.12: referido (solo asociados) → bono de 10 € automático para quien lo trajo
  const refdoId=type==="asociado"?(document.getElementById("m-refdo")?.value||null):null;
  const bonoMes=refdoId?(document.getElementById("m-bono-mes")?.value||mesBonoPorDefecto(refdoId)):null;
  const msgBono=k=>{
    if(!k)return "";
    const r=DATA.members.find(x=>x.id===refdoId);const[yy,mm]=k.split("-").map(Number);
    if(aplicarReferidoAlta.yaExistia)return ` · ${r?r.name.split(" ")[0]:"El asociado"} ya tenía este bono en ${MONTHS_FULL[mm-1]} ${yy}: no se duplica (para cambiar el mes: Ficha → 🎁 Referido)`;
    return ` · bono de 10 € para ${r?r.name.split(" ")[0]:"el asociado"} en ${MONTHS_FULL[mm-1]} ${yy}`+(k!==bonoMes?" (ese mes ya tenía 3 bonos)":"");
  };
  // Si se añade un ASOCIADO y existe un TERCERO con el mismo nombre, fusionar
  if(type==="asociado"){
    const key=_normNombre(name); // mismo criterio que la auditoría (control 7): ignora tildes/mayúsculas/espacios
    const tercExist=DATA.members.find(x=>x.type==="tercero"&&_normNombre(x.name)===key);
    if(tercExist){
      // v45.21: sin confirm() (regla 5). Se avisa en el propio formulario y se convierte con su botón.
      if(!convertir){ altaNombreCambio(); toast("⚠️ Ya existe un tercero con ese nombre: toca «🔄 Convertir en asociado» o cambia el nombre",4500); return; }
      if(!refdoId){ _altaPideAval(false); return; } // v46.73 (GE-1): como asociado nuevo, necesita quien lo recomiende
      const ok=mergeTerceroIntoAsociado(name,DATA.reportMonth,DATA.reportYear);
      if(ok){
        const conv=DATA.members.find(x=>x.type==="asociado"&&_normNombre(x.name)===key);
        if(conv){conv.ciclo=cicloAlta;conv.aporte=aporteAlta;if(telAlta&&!conv.phone)conv.phone=telAlta;}
        const k=refdoId?aplicarReferidoAlta(conv,refdoId,bonoMes):null;
        const gTxt=_altaAplicarGrupo(conv,gSel); // v45.42 (si ya estaba en un grupo, se queda en el suyo)
        const solC=MODAL&&MODAL.sol;
        closeModal();save();toast("✓ Tercero convertido a asociado"+gTxt+msgBono(k));
        if(solC&&conv)_solTrasAlta(solC,conv); else if(conv)abrirBienvenida(conv.id,true);
        return;
      }
      return;
    }
  }
  // v46.57 (ficha «aviso-nombre-repetido-asociado», opción C): no se crea a nadie con el nombre de otra persona (mismo
  // criterio que la auditoría, control 7, y que al renombrar). Quien salió y vuelve empieza de cero (SA-8): ficha nueva,
  // y la antigua, con su historial (SA-6), pasa a llamarse «Nombre (salió mmm. aaaa)».
  // v46.73 (SA-8, decisiones de Ángel 28/11/2026): vuelve desde 3 meses después de cobrar su salida; sin incidencias, sin aval;
  // con incidencias, decide el coordinador (con aval, sin aval o no entra). Las personas nuevas siempre con aval (GE-1).
  const co=_altaCoincide(name,type);
  if(co){
    if(co.caso!=="vuelve"||!vuelve){ ALTA_VUELVE_ARM=null; altaNombreCambio(); toast("⚠️ "+_altaCoincideCorto(co),4500); return; }
    if(co.inc.length&&!(ALTA_VUELVE_DEC&&ALTA_VUELVE_DEC.mid===co.m.id)){ ALTA_VUELVE_ARM=null; altaNombreCambio(); toast("⚠️ Salió con incidencias: decide el coordinador",4500); return; }
  }
  const decV=co&&co.inc.length?ALTA_VUELVE_DEC.dec:null;
  if(type==="asociado"&&!refdoId&&(!co||decV==="conAval")){ _altaPideAval(!!co); return; }
  const telVuelta=co?telAlta||co.m.phone||"":telAlta; // SA-8: de la ficha anterior solo se reutilizan sus datos personales (teléfono)
  const bonoYa=co&&refdoId?mesBonoDe(refdoId,co.m.name):null; // SA-8: quien lo recomienda ya cobró el bono por esta persona → no se paga otra vez
  if(co)_renombrar(co.m,_nombreSalio(co.m));
  const nuevo={id:"m"+Date.now(),name,type,ref,joinMonth:type==="asociado"?DATA.reportMonth:null,joinYear:type==="asociado"?DATA.reportYear:null,history:[],loans:[],phone:telVuelta,origen:"app"};
  if(type==="asociado"){nuevo.ciclo=cicloAlta;nuevo.aporte=aporteAlta;} // v45 (PE-1, AP-4)
  if(co)nuevo.vuelta={de:co.m.id,incidencias:co.inc.length>0,decision:decV||(co.inc.length?null:"sinIncidencias")}; // v46.73: de qué ficha viene (solo informativo)
  if(co&&co.antes!=null)nuevo.vuelta.antes={aprobada:_hoyDMA(),por:"coordinador",podiaDesde:_txtIdx(co.antes)}; // v46.84 (SA-8): vuelta antes de los 3 meses, aprobada por el coordinador
  DATA.members.push(nuevo);
  let k=null;
  if(refdoId&&bonoYa){ nuevo.referidoPor=refdoId; aplicarReferidoAlta.yaExistia=true; k=bonoYa; }
  else if(refdoId)k=aplicarReferidoAlta(nuevo,refdoId,bonoMes);
  const gTxt=_altaAplicarGrupo(nuevo,gSel); // v45.42
  const solN=MODAL&&MODAL.sol; // v45.14
  ALTA_VUELVE_ARM=null; ALTA_VUELVE_DEC=null; ALTA_VUELTA_ANTES=null; ALTA_ANTES_ARM=null;
  closeModal();save();toast((co?`✓ ${name} vuelve a estar dado de alta (su ficha anterior: «${co.m.name}»)`:"Miembro añadido ✓")+gTxt+msgBono(k),co?6000:3000);
  if(solN)_solTrasAlta(solN,nuevo); else abrirBienvenida(nuevo.id,true); // v45.21
}
// v45.21: aviso en el alta cuando ya hay un TERCERO con ese nombre (mismo criterio que la auditoría)
// v46.57: y cuando el nombre es el de cualquier otra persona (asociado o tercero, activo o que salió). Nunca confirm():
// todo en el formulario. Casos: "conv" (asociado ↔ tercero: convertir, como siempre) · "asociado" · "tercero" ·
// "asociadoTer" (alta de tercero con el nombre de un asociado) · "vuelve" (salió y cobró: alta de nuevo, SA-8) ·
// "salidaPend" (salió y aún no ha cobrado su salida: no se crea nada).
function _bajaPagada(b){ return !!b&&(!b.v18||b.pagada===true); } // las bajas anteriores a la v18 ya estaban liquidadas
function _altaCoincide(nombre,tipo){
  const key=_normNombre(nombre); if(!key)return null;
  const igual=DATA.members.filter(x=>_normNombre(x.name)===key); if(!igual.length)return null;
  const act=igual.find(x=>!x.baja);
  if(act){
    if(act.type==="tercero")return {caso:tipo==="asociado"?"conv":"tercero",m:act};
    return {caso:tipo==="tercero"?"asociadoTer":"asociado",m:act};
  }
  const b=igual[0]; if(!_bajaPagada(b.baja))return {caso:"salidaPend",m:b};
  const desde=_mesCobroSalida(b)+REGLAS.VUELTA_MESES; // v46.73 (SA-8): pasados al menos 3 meses desde el mes en que cobró su salida
  if(_idxMes(DATA.reportMonth,DATA.reportYear)<desde){
    // v46.84 (Maestro v19.11 · SA-8): antes de los 3 meses, solo si el coordinador lo aprueba («Aprobar la vuelta ahora», dos toques)
    if(ALTA_VUELTA_ANTES===b.id)return {caso:"vuelve",m:b,inc:_incidenciasSalida(b),antes:desde};
    return {caso:"vuelvePronto",m:b,desde};
  }
  return {caso:"vuelve",m:b,inc:_incidenciasSalida(b)};
}
// v46.73 (SA-8): mes en que cobró su salida: el de la fecha en que se marcó pagada; si no la hay (salidas antiguas), el mes de pago
function _mesCobroSalida(m){
  const b=m.baja||{}, f=String(b.fechaPagada||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if(f)return (+f[3])*12+(+f[2]-1);
  const p=mesPagoBaja(b); return _idxMes(p.mes,p.anio);
}
// v46.73 (SA-8): incidencias de su salida (decisión de Ángel 28/11/2026): su aval o el fondo pagaron parte de su ayuda (SA-10),
// o dejó algún pago sin hacer (cuotas de sus ayudas sin pagar). Devuelve la lista en palabras; vacía = salió sin incidencias.
function _incidenciasSalida(m){
  const r=[], d=datosBaja(m)||{};
  if((d.total||0)<0)r.push(`Al salir, ${esFundador(m)?"el fondo pagó":"su aval o el fondo pagaron"} ${fmtEur(-d.total)} € de su ayuda (SA-10)`);
  let n=0, imp=0; [...(m.loans||[]),...(m.closedLoans||[])].forEach(l=>(l.pays||[]).forEach((p,i)=>{ if(!p.paid){ n++; imp+=cuotaDe(l,i)||0; } }));
  if(n)r.push(`Dejó ${n===1?"1 cuota":n+" cuotas"} sin pagar (${fmtEur(_r2(imp))} €)`);
  return r;
}
function _altaPideAval(vuelta){ // v46.73 (GE-1): el aval es quien lo recomienda (desplegable «¿Quién lo trajo?»)
  ALTA_VUELVE_ARM=null; altaNombreCambio();
  toast(vuelta?"⛔ Entra con aval: elige quién lo recomienda (es su aval)":"⛔ Elige quién lo recomienda: es su aval (GE-1)",4500);
  const el=document.getElementById("m-refdo"); if(el)el.scrollIntoView({block:"center"});
}
function _mesSalida(m){ const b=m.baja||{}; return b.v18&&b.ultimoMes?{mes:b.ultimoMes,anio:b.ultimoAnio}:{mes:b.month,anio:b.year}; }
function _nombreSalio(m){ const s=_mesSalida(m); return `${m.name} (salió ${String(s.mes||"").toLowerCase()}. ${s.anio||""})`; }
function _txtSalida(m){ const s=_mesSalida(m), i=MONTHS.indexOf(s.mes); return (i>=0?MONTHS_FULL[i].toLowerCase():s.mes)+" de "+s.anio; }
function _altaCoincideCorto(co){
  const n=co.m.name;
  return {conv:`Ya existe el tercero ${n}: toca «🔄 Convertir en asociado» o cambia el nombre`,
    asociado:`Ya hay un asociado que se llama ${n}`, tercero:`${n} ya está como tercero`, asociadoTer:`${n} ya es asociado`,
    vuelve:`${n} salió en ${_txtSalida(co.m)}: toca «Darle de alta de nuevo» o cambia el nombre`,
    vuelvePronto:`${n} podrá volver desde ${co.desde!=null?_txtIdx(co.desde):""} (SA-8)`,
    salidaPend:`${n} tiene su salida pendiente de pagar`}[co.caso];
}
function _altaCaja(html){ return `<div style="background:#FFF4E5;border:1.5px solid #E0A040;border-radius:12px;padding:11px 12px;margin:-4px 0 12px;font-size:13px;color:#6B4210;line-height:1.45">${html}</div>`; }
function _altaConvHTML(nombre,tipo){
  const co=_altaCoincide(nombre,tipo); if(!co)return "";
  const t=co.m, n=`<b>${escH(t.name)}</b>`, otra=`<div style="margin-top:6px;font-size:12px;opacity:.85">Si es otra persona, cambia el nombre (por ejemplo, añade el segundo apellido).</div>`;
  if(co.caso==="conv"){
    const nAy=(t.loans||[]).length;
    return _altaCaja(`⚠️ Ya existe el tercero ${n}${t.ref?` (avalado por ${escH(avalistaNombre(t)||"—")})`:""}${nAy?` con ${nAy} ${nAy===1?"ayuda":"ayudas"}`:""}.
    <div style="margin-top:4px">Si es la misma persona, conviértela en asociado: conserva su historial y sus ayudas. Elige abajo su permanencia, su aporte y quién lo trajo (su aval).</div>
    <button onclick="addMemberSubmit(true)" style="width:100%;margin-top:8px;padding:11px;border:none;border-radius:10px;background:#A64B19;color:#fff;font-size:14px;font-weight:800;cursor:pointer">🔄 Convertir en asociado</button>${otra}`);
  }
  if(co.caso==="asociado")return _altaCaja(`⚠️ Ya hay un asociado que se llama ${n}.<div style="margin-top:4px">Si es la misma persona, no hace falta darla de alta otra vez.</div>${otra}`);
  if(co.caso==="tercero")return _altaCaja(`⚠️ ${n} ya está como tercero.<div style="margin-top:4px">Para una ayuda nueva, ábrelo en Personas.</div>${otra}`);
  if(co.caso==="asociadoTer")return _altaCaja(`⚠️ ${n} ya es asociado.<div style="margin-top:4px">Su ayuda se pide como asociado, desde su ficha.</div>${otra}`);
  if(co.caso==="salidaPend")return _altaCaja(`⚠️ ${n} tiene su salida anotada (último aporte en ${_txtSalida(t)}) y aún no la ha cobrado.<div style="margin-top:4px">Mientras su salida no esté pagada no se le puede dar de alta otra vez.</div>${otra}`);
  // v46.73 (SA-8): aún no han pasado 3 meses desde que cobró su salida
  // v46.84 (Maestro v19.11 · SA-8): antes, solo con la aprobación del coordinador, mirando la caja del mes (dos toques)
  if(co.caso==="vuelvePronto"){
    const armA=ALTA_ANTES_ARM===t.id;
    return _altaCaja(`⏳ ${n} salió en ${_txtSalida(t)} y cobró su salida en ${_txtIdx(_mesCobroSalida(t))}.
    <div style="margin-top:4px">Sin más, puede volver pasados al menos ${REGLAS.VUELTA_MESES} meses desde que cobró: <b>desde ${_txtIdx(co.desde)}</b>. Antes, solo si tú lo apruebas (SA-8).</div>
    ${_altaCajaMesHTML()}
    <button onclick="altaAntesToque('${esc(t.id)}')" style="width:100%;margin-top:8px;padding:11px;border:none;border-radius:10px;background:${armA?"#1B4332":"#2D6A4F"};color:#fff;font-size:14px;font-weight:800;cursor:pointer">${armA?"Toca otra vez para aprobar la vuelta":"Aprobar la vuelta ahora"}</button>${otra}`);
  }
  const arm=ALTA_VUELVE_ARM===t.id, dec=ALTA_VUELVE_DEC&&ALTA_VUELVE_DEC.mid===t.id?ALTA_VUELVE_DEC.dec:null;
  const btnAlta=`<button onclick="altaVuelveToque('${esc(t.id)}')" style="width:100%;margin-top:8px;padding:11px;border:none;border-radius:10px;background:${arm?"#1B4332":"#2D6A4F"};color:#fff;font-size:14px;font-weight:800;cursor:pointer">${arm?"Toca otra vez para darle de alta":"Darle de alta de nuevo"}</button>`;
  const intro=`<div style="margin-top:4px">Si vuelve, empieza de cero, como alguien nuevo: sin su permanencia, su antigüedad ni nada de antes${esFundador(t)?" (tampoco como fundador)":""}. De su ficha anterior solo se usa su teléfono. Esa ficha se guarda con su historial y pasa a llamarse «${escH(_nombreSalio(t))}».</div>`+
    (co.antes!=null?`<div style="margin-top:6px;padding:7px 9px;border-radius:9px;background:#E3F1E7;color:#1B4332"><b>✅ Vuelta aprobada por ti</b> antes de ${_txtIdx(co.antes)} (SA-8). Se anota con la fecha de hoy.</div>`:""); // v46.84
  if(!co.inc.length)return _altaCaja(`👋 ${n} salió en ${_txtSalida(t)} sin incidencias y ya cobró su salida.${intro}
    <div style="margin-top:4px">Salió sin incidencias: no necesita aval (SA-8).</div>${btnAlta}${otra}`);
  // Con incidencias: no hay alta directa, decide el coordinador (con aval, sin aval o no entra)
  const lista=`<ul style="margin:4px 0 0 18px;padding:0">${co.inc.map(x=>`<li>${escH(x)}</li>`).join("")}</ul>`;
  const bDec=(v,txt)=>`<button onclick="altaVuelveDecidir('${esc(t.id)}','${v}')" style="flex:1 1 7rem;min-width:0;padding:10px 8px;border-radius:10px;border:1.5px solid ${dec===v?"#1B4332":"#C9A36A"};background:${dec===v?"#1B4332":"#fff"};color:${dec===v?"#fff":"#6B4210"};font-size:13.5px;font-weight:800;cursor:pointer">${txt}</button>`;
  const elegida=dec==="conAval"?`<div style="margin-top:8px"><b>Decisión: entra con aval.</b> Elige abajo, en «¿Quién lo trajo?», quién lo recomienda: será su aval.</div>${btnAlta}`
    :dec==="sinAval"?`<div style="margin-top:8px"><b>Decisión: entra sin aval.</b></div>${btnAlta}`:"";
  return _altaCaja(`⚠️ <b>Salió con incidencias: decide el coordinador.</b>
    <div style="margin-top:4px">${n} salió en ${_txtSalida(t)} y ya cobró su salida, pero:</div>${lista}${intro}
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${bDec("conAval","Entra con aval")}${bDec("sinAval","Entra sin aval")}<button onclick="altaVuelveNoEntra('${esc(t.id)}')" style="flex:1 1 7rem;min-width:0;padding:10px 8px;border-radius:10px;border:1.5px solid #A63A20;background:#fff;color:#A63A20;font-size:13.5px;font-weight:800;cursor:pointer">No entra</button></div>${elegida}${otra}`);
}
// v46.73 (SA-8): decisión del coordinador cuando salió con incidencias
function altaVuelveDecidir(mid,dec){ ALTA_VUELVE_DEC={mid,dec}; ALTA_VUELVE_ARM=null; altaNombreCambio(); }
function altaVuelveNoEntra(mid){
  const m=DATA.members.find(x=>x.id===mid); ALTA_VUELVE_DEC=null; ALTA_VUELVE_ARM=null;
  closeModal(); toast(`No se da de alta${m?" a "+m.name.split(" ")[0]:""}: no se ha creado nada`,4000);
}
// v46.84 (Maestro v19.11 · SA-8): la caja del mes a la vista para decidir una vuelta antes de los 3 meses (solo lectura)
function _altaCajaMesHTML(){
  let d=null; try{ d=dineroAyudasMes(); }catch(e){ return ""; }
  if(!d||typeof d.disponible!=="number")return "";
  const mes=MONTHS_FULL[MONTHS.indexOf(DATA.reportMonth)].toLowerCase();
  const pend=_r2((DATA.solicitudes||[]).filter(x=>x.estado==="pendiente"&&_solEsAhora(x)).reduce((a,x)=>a+(x.capital||0),0));
  return `<div style="margin-top:6px;padding:7px 9px;border-radius:9px;background:#fff;border:1px solid #E6D3B0">💰 Caja de ${mes}: <b>${fmtEur(d.disponible)} €</b> para ayudas${pend?` · ayudas pedidas: <b>${fmtEur(pend)} €</b>`:""}.</div>`;
}
function altaAntesToque(mid){ // v46.84 (SA-8): «Aprobar la vuelta ahora», dos toques (regla 5: sin confirm())
  if(ALTA_ANTES_ARM!==mid){ ALTA_ANTES_ARM=mid; altaNombreCambio(); clearTimeout(_altaVuelveT);
    _altaVuelveT=setTimeout(()=>{ if(ALTA_ANTES_ARM===mid){ ALTA_ANTES_ARM=null; altaNombreCambio(); } },5000); return; }
  clearTimeout(_altaVuelveT); ALTA_ANTES_ARM=null; ALTA_VUELTA_ANTES=mid; altaNombreCambio();
  toast("✅ Vuelta aprobada: ahora toca «Darle de alta de nuevo»",4000);
}
function altaVuelveToque(mid){ // dos toques (regla 5: sin confirm())
  if(ALTA_VUELVE_ARM!==mid){ ALTA_VUELVE_ARM=mid; altaNombreCambio(); clearTimeout(_altaVuelveT);
    _altaVuelveT=setTimeout(()=>{ if(ALTA_VUELVE_ARM===mid){ ALTA_VUELVE_ARM=null; altaNombreCambio(); } },5000); return; }
  clearTimeout(_altaVuelveT); addMemberSubmit(false,true);
}
function altaNombreCambio(){
  tildeSugerir("m-name","m-tilde"); // v45.51
  const el=document.getElementById("m-conv"); if(!el)return;
  const tipo=document.querySelector(".m-opt.active[data-type]")?.dataset.type||"asociado";
  el.innerHTML=_altaConvHTML(document.getElementById("m-name")?.value||"",tipo);
}

// ══ v45.31 · RESUMEN DE LA SALIDA PARA EL ASOCIADO (imagen por WhatsApp y su enlace personal) ═══
// Lenguaje sencillo, sin referencias internas. Usa las mismas cifras que Histórico › Salidas (datosBaja).
function salidaResumenDatos(m){
  const b=datosBaja(m); if(!b||!b.v18)return null;
  const ult=_idxMes(b.ultimoMes,b.ultimoAnio), nAp=aportesConBeneficio(m,ult).length, p=mesPagoBaja(b);
  return {b,ult,nAp,pagoTxt:MONTHS_FULL[MONTHS.indexOf(p.mes)].toLowerCase()+" "+p.anio,
    ini:m.joinMonth?_idxMes(m.joinMonth,m.joinYear):null, ben:_r2(b.beneficioConservado||0), aportes:_r2(b.capitalDevuelto||0),
    ayuda:_r2(b.ayudaDescontada||0), total:_r2(b.total||0), perdido:_r2(b.beneficioPerdido||0), generado:_r2(b.beneficioGenerado||0)};
}
function salidaResumenHTML(m,ancho,sinNombre){
  const d=salidaResumenDatos(m); if(!d)return "";
  const b=d.b, nom=escH(m.name.split(" ")[0]), e=v=>_eurM(Math.abs(v))+" €";
  const sec="padding:12px 14px;border-bottom:1px solid #EEE9DF", tit="font-size:13px;font-weight:800;color:#1B4332;margin-bottom:7px";
  const fila=(ic,l,v,st)=>`<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:6px 0;border-bottom:1px dashed #E6E1D6;font-size:14px;${st||""}"><span>${ic} ${l}</span><b style="white-space:nowrap">${v}</b></div>`;
  const perm=m.ciclo===0?"indefinida":(m.ciclo||12)+" meses";
  const tipoTxt=b.tipo==="fin"?`Has completado tu permanencia de ${perm}.`
    :b.tipo==="indefinida"?`Tenías permanencia indefinida.`
    :`Tu permanencia era de ${perm} y sales antes de terminarla.`;
  let porQue="";
  if(b.tipo==="fin")porQue=`Como has completado tu permanencia, <b>cobras todo el beneficio</b> que han ganado tus aportes.`;
  else if(d.ben>0){ const an=b.beneficioAnios||0, k=Math.max(0,d.nAp-an*12), ord=["primer","segundo","tercer","cuarto","quinto"][an]||((an+1)+".º");
    porQue=`Cobras el beneficio de ${an===1?"tu <b>primer año completo</b>":`tus <b>${an} años completos</b>`} (12 meses${an===1?"":" cada uno"}): <b>${e(d.ben)}</b>.`+
      (d.perdido>0&&k>0?` El beneficio se cobra por cada permanencia completa de 12 meses, y de tu ${ord} año tienes ${k} ${k===1?"mes":"meses"}: por eso esos ${e(d.perdido)} no se cobran. Tus aportes se te devuelven completos (son tus ahorros).`:""); }
  else if(d.generado>0)porQue=`Tus aportes han ganado <b>${e(d.generado)}</b> de beneficio. El beneficio se cobra por permanencia completa de 12 meses, y tú tienes ${d.nAp} ${d.nAp===1?"mes":"meses"}: por eso <b>este beneficio no se cobra</b>. Tus aportes se te devuelven completos (son tus ahorros).`;
  const ayudaTxt=d.ayuda>0?(d.total>=0
      ?`Te quedaba${b.ayudaCuotas===1?" 1 cuota":"n "+b.ayudaCuotas+" cuotas"} de tu ayuda (${e(d.ayuda)}). Se descuenta${b.ayudaCuotas===1?"":"n"} de lo que recibes, así que <b>tu ayuda queda pagada</b> y no tienes que pagar nada más.`
      :`Te quedaba${b.ayudaCuotas===1?" 1 cuota":"n "+b.ayudaCuotas+" cuotas"} de tu ayuda (${e(d.ayuda)}). Lo que tienes en el fondo no llega para pagarla entera: faltan <b>${e(d.total)}</b>.`):"";
  return `<div style="${ancho?"width:"+ancho+"px;":""}background:#fff;border-radius:14px;overflow:hidden;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1f2a24;border:1px solid #E3DED3">
    <div style="background:#1B4332;color:#fff;padding:14px 15px"><div style="font-size:18px;font-weight:800">🚪 Resumen de tu salida</div>
      ${sinNombre?"":`<div style="font-size:12.5px;opacity:.85;margin-top:2px">${escH(nombreCorto(m))} · Nuevos Horizontes</div>`}</div>
    <div style="${sec}"><div style="${tit}">Tu permanencia</div>
      ${d.ini!=null?fila("📅","Entraste en",_txtIdx(d.ini)):""}
      ${fila("⏳","Permanencia",perm+(b.tipo==="fin"?" · completada ✓":""))}
      ${fila("🚪","Último aporte",_txtIdx(d.ult),"border-bottom:none")}</div>
    <div style="${sec}"><div style="${tit}">Tus cuentas</div>
      ${fila("💶",`Tus aportes (${d.nAp})`,e(d.aportes))}
      ${fila("📈","Beneficio que cobras",e(d.ben))}
      ${d.ayuda>0?fila("🤝",`Lo que quedaba de tu ayuda (${b.ayudaCuotas} ${b.ayudaCuotas===1?"cuota":"cuotas"})`,"− "+e(d.ayuda),"color:#B04A2C"):""}
      <div style="display:flex;justify-content:space-between;align-items:baseline;padding:9px 0 2px;font-size:16px"><b>${d.total>=0?"✅ Recibes":"⚠️ Falta por pagar"}</b><b style="font-size:21px;color:${d.total>=0?"#1B4332":"#B04A2C"}">${e(d.total)}</b></div></div>
    ${porQue||ayudaTxt?`<div style="${sec};background:#F7F5EF"><div style="${tit}">💡 Cómo se calcula</div>
      ${porQue?`<div style="font-size:13px;line-height:1.55;margin-bottom:${ayudaTxt?6:0}px">📈 ${porQue}</div>`:""}
      ${ayudaTxt?`<div style="font-size:13px;line-height:1.55">🤝 ${ayudaTxt}</div>`:""}</div>`:""}
    <div style="${sec};border-bottom:none"><div style="${tit}">Cuándo se te paga</div>
      <div style="font-size:14px;line-height:1.5">📅 ${d.total>0?`Entre el <b>5 y el 10 de ${d.pagoTxt}</b>.`:`No hay nada que pagarte.`}${b.pagada?` <span style="color:#1B7A3D;font-weight:700">✓ Ya pagado${b.fechaPagada?" el "+escH(b.fechaPagada):""}</span>`:""}</div>
      <div style="font-size:12.5px;color:#58605b;margin-top:8px">Gracias por formar parte de Nuevos Horizontes, ${nom}.</div></div>
  </div>`;
}

// v45.49: nombres ya registrados con las mayúsculas mal puestas (una sola vez; después ya se escriben bien al apuntarlos)
function _nombresMal(){ return DATA.members.filter(m=>m.name&&nombreBonito(m.name)!==m.name); }
function nombresPorCorregirHTML(){
  const l=_nombresMal(); if(!l.length)return "";
  return `<div class="mes-card" style="border:1.5px solid #B7D9C3;background:#F4F9F6"><div class="mes-title" style="margin-bottom:6px">✏️ Nombres por corregir · ${l.length}</div>
    ${l.map(m=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #DCEBE1;font-size:14.5px"><span style="color:var(--muted)">${escH(m.name)}</span><b>→ ${escH(nombreBonito(m.name))}</b></div>`).join("")}
    <button class="cgt-b pri" style="width:100%;margin-top:10px;min-height:48px" onclick="corregirNombres()">✓ Corregir ${l.length===1?"el nombre":"los "+l.length+" nombres"}</button>
    <div class="ini-sin" style="margin-top:6px">Sus enlaces no cambian (van por número, no por nombre).</div></div>`;
}
// v45.50: cambiar el nombre de una persona (también en sus solicitudes y en los bonos por referido que la nombran)
function _renombrar(m,n){
  const viejo=_normNombre(m.name);
  (DATA.solicitudes||[]).forEach(so=>{ if(so.mid===m.id)so.nombre=n; });
  Object.values(DATA.referidos||{}).forEach(r=>Object.values(r||{}).forEach(v=>{ if(v&&v.nombres)v.nombres=String(v.nombres).split(",").map(x=>_normNombre(x)===viejo?n:x.trim()).join(", "); }));
  m.name=n;
}
function nombreModalHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid); if(!m)return "";
  return `<div class="modal-title">✏️ Nombre de ${escH(m.name.split(" ")[0])}</div>
<input id="nm-in" class="m-input" type="text" value="${escH(m.name)}" autocomplete="off" style="font-size:17px" oninput="tildeSugerir('nm-in','nm-tilde');ncAuto()">
<div id="nm-tilde">${(()=>{const s=sugerenciaTildes(m.name);return s?`<div class="tilde-sug"><span>¿Quieres decir <b>${escH(s)}</b>?</span><button type="button" onclick="tildeAplicar('nm-in','nm-tilde')">Sí, corregir</button></div>`:"";})()}</div>
<div style="font-size:13px;color:var(--muted);margin:-4px 0 14px;line-height:1.4">Las mayúsculas se ponen solas; las tildes, escríbelas tú. Su enlace no cambia (va por número, no por nombre).</div>
<div class="m-label" style="margin-bottom:4px">Nombre corto (para las tarjetas)</div>
<input id="nc-in" class="m-input" type="text" value="${escH(nombreCorto(m))}" data-manual="${m.nombreCorto?"1":""}" autocomplete="off" style="font-size:17px" oninput="this.dataset.manual='1'">
<div style="font-size:13px;color:var(--muted);margin:-4px 0 14px;line-height:1.4">Nombre de pila + primer apellido. La app lo pone sola; si no acierta, corrígelo aquí. Sale en la tarjeta de bienvenida y en las demás tarjetas para compartir.</div>
<button class="m-primary" onclick="guardarNombre('${esc(m.id)}')">Guardar</button>`;
}
// v46.85: mientras se escribe el nombre, el nombre corto se recalcula solo (salvo que se haya corregido a mano)
function ncAuto(){ const c=document.getElementById("nc-in"), n=document.getElementById("nm-in"); if(c&&n&&c.dataset.manual!=="1")c.value=nombreCortoAuto(nombreBonito(n.value)); }
function guardarNombre(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m)return;
  const n=nombreBonito((document.getElementById("nm-in")||{}).value); if(!n){toast("Escribe el nombre");return;}
  // v46.85: nombre corto: solo se guarda si es distinto del que pone la app sola
  const ncIn=nombreBonito((document.getElementById("nc-in")||{}).value), nc=ncIn&&ncIn!==nombreCortoAuto(n)?ncIn:"";
  if(n===m.name&&nc===(m.nombreCorto||"")){closeModal();return;}
  const otro=DATA.members.find(x=>x.id!==mid&&_normNombre(x.name)===_normNombre(n)); if(otro){toast("⚠️ Ya hay otra persona con ese nombre: "+otro.name,4000);return;}
  UNDO_SNAPSHOT=JSON.stringify(DATA); const cambia=n!==m.name; if(cambia)_renombrar(m,n);
  if(nc)m.nombreCorto=nc; else delete m.nombreCorto;
  MODAL=null; save(); render(); _avisoDeshacer(cambia?"Nombre cambiado: "+n:"Nombre corto: "+nombreCorto(m));
}
function corregirNombres(){
  const l=_nombresMal(); if(!l.length)return;
  UNDO_SNAPSHOT=JSON.stringify(DATA);
  l.forEach(m=>_renombrar(m,nombreBonito(m.name)));
  (DATA.solicitudes||[]).forEach(so=>{ if(!so.mid&&so.nombre)so.nombre=nombreBonito(so.nombre); });
  save(); render(); _avisoDeshacer(l.length===1?"Nombre corregido ✓":l.length+" nombres corregidos ✓");
}
// v45.47: la salida, arriba en la ficha del administrador (desde que la pide hasta que se le paga, y después)
function salidaAdminFichaHTML(m){
  const b=datosBaja(m); if(!b)return "";
  const rm=DATA.reportMonth, ry=DATA.reportYear, activo=cuentaComoActivo(m,getMesKey(rm,ry));
  const mesB=MONTHS_FULL[MONTHS.indexOf(b.month)]||b.month, ult=b.ultimoMes?(MONTHS_FULL[MONTHS.indexOf(b.ultimoMes)]+" "+b.ultimoAnio).toLowerCase():"";
  const pago=b.fechaPago||(()=>{const p=mesPagoBaja(b);return "del 5 al 10 de "+MONTHS_FULL[MONTHS.indexOf(p.mes)].toLowerCase()+" "+p.anio;})();
  const tit=b.pagada?"🚪 Salió del fondo · ya está pagada":activo?"🚪 Ha pedido la salida":"🚪 Ya ha salido del fondo";
  let t=[];
  if(ult)t.push(`Último aporte: <b>${escH(ult)}</b>${activo?"":` · desde ${escH(mesB.toLowerCase())} ya no aporta ni paga cuotas`}`);
  t.push(b.pagada?`Se le pagó ${b.fechaPagada?"el "+escH(b.fechaPagada):""}: <b>${fmtEur(Math.abs(b.total||0))} €</b>`:`${(b.total||0)>=0?"Se le paga":"Falta por cubrir"} ${(b.total||0)>=0?escH(pago)+": ":""}<b>${fmtEur(Math.abs(b.total||0))} €</b>`);
  if(b.ayudaDescontada>0)t.push(`Lo que quedaba de su ayuda (${fmtEur(b.ayudaDescontada)} €) se descuenta de lo que recibe`);
  return `<div style="margin:10px 0 4px;border:1.5px solid #E0A040;background:#FFF8EC;border-radius:14px;padding:12px 14px">
    <div style="font-size:16px;font-weight:800;color:#7A4A10;margin-bottom:4px">${tit}</div>
    <div style="font-size:14px;color:#4A3A20;line-height:1.5">${t.join("<br>")}</div>
    <div style="display:flex;gap:6px;margin-top:10px">
      <button class="cgt-b sec" style="border-color:#B06A1E;color:#8A4F12" onclick="FICHA_ID=null;_Y_MAS=0;TAB='historico';render();window.scrollTo(0,0)">📜 Ver en Histórico</button>
      ${b.v18&&!b.pagada?`<button class="cgt-b sec" style="border-color:#B06A1E;color:#8A4F12" onclick="salidaEnviarWA('${esc(m.id)}')">💬 Enviarle el resumen</button>`:""}</div></div>`;
}
// v45.32: aviso en su ficha (enlace personal) mientras la salida está pendiente de pago
function salidaAvisoFichaHTML(m){
  const d=salidaResumenDatos(m); if(!d)return "";
  const k="salida-det-"+m.id, ab=!!DESP[k];
  return `<div style="margin:12px 0 4px;border:1.5px solid #E0A040;background:#FFF8EC;border-radius:14px;padding:12px 14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div style="font-size:16px;font-weight:800;color:#7A4A10">🚪 Salida</div>
      <button onclick="DESP['${k}']=!DESP['${k}'];render()" style="padding:8px 12px;border-radius:9px;border:1.5px solid #B06A1E;background:#fff;color:#8A4F12;font-size:13px;font-weight:800;cursor:pointer">${ab?"Ocultar el detalle ▲":"Ver el detalle ▼"}</button></div>
    ${ab?`<div style="margin-top:10px">${salidaResumenHTML(m,0,true)}</div>`:""}
    ${ab?"":`<div style="font-size:13.5px;color:#4A3A20;line-height:1.5;margin-top:6px">${d.total>0?`Recibes <b>${_eurM(d.total)} €</b>, que se te pagan entre el <b>5 y el 10 de ${d.pagoTxt}</b>.`:`Tu salida está anotada.`}</div>`}
  </div>`;
}
function _salidaTextoWA(m){
  const d=salidaResumenDatos(m); if(!d)return "";
  const nom=m.name.split(" ")[0];
  return `Hola ${nom} 👋\nTe envío el resumen de tu salida de Nuevos Horizontes.`+
    (d.total>0?` Recibes *${_eurM(d.total)} €*, que se te pagan entre el 5 y el 10 de ${d.pagoTxt}.`:"")+
    `\nEn la imagen tienes el detalle. Si tienes cualquier duda, pregúntame.`;
}
function salidaEnviarWA(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m||!salidaResumenDatos(m))return;
  _compartirImagenWA(m,salidaResumenHTML(m,380),_salidaTextoWA(m),`Salida_${m.name.split(" ")[0]}.png`);
}
function salidaOkModalHTML(){
  const m=DATA.members.find(x=>x.id===(MODAL&&MODAL.mid)); if(!m)return "";
  const nom=escH(m.name.split(" ")[0]);
  return `<div class="modal-title">✅ Salida anotada — ${escH(m.name)}</div>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:10px;line-height:1.45">Esto es lo que verá ${nom}: se lo puedes enviar ahora. En su enlace sigue viendo su ficha, con un aviso de su salida arriba, hasta que marques la salida como pagada.</div>
    ${salidaResumenHTML(m)}
    <button onclick="salidaEnviarWA('${esc(m.id)}')" style="width:100%;margin-top:12px;padding:12px;border-radius:12px;border:none;background:#25D366;color:#fff;font-size:15px;font-weight:800;cursor:pointer">💬 Enviar resumen a ${nom}</button>
    <button onclick="closeModal()" style="width:100%;padding:10px;margin-top:8px;border:none;background:transparent;color:var(--muted);font-size:13px;cursor:pointer">Cerrar</button>`;
}
function opcionesSalidaDatos(m){
  const rep=_idxMes(DATA.reportMonth,DATA.reportYear), desde=rep+1, meses=3;
  const s=salidaV18(m,rep), ay=ayudaPendienteDe(m), pp=pausaPosible(m,desde);
  let pausa=null;
  if(pp.ok){ const mN=Object.assign({},m,{pausas:[...(m.pausas||[]),{id:"sim",desde,meses}]});
    const fin=m.ciclo>0?finPermanenciaIdx(mN):null, tot=fin!=null?totalPrevistoPerm(mN,fin):null;
    const nv=salidaV18(Object.assign({},m,{loans:[]}),desde-1); // si no vuelve: su ayuda ya está pagada
    pausa={desde,meses,vuelve:desde+meses,fin,total:tot?tot.total:null,cap:tot?tot.capital:null,ben:tot?tot.beneficio:null,noVuelve:_r2(nv.capital+nv.aPagar)}; }
  return {rep,s,ay,pausa,pp};
}
function opcionesSalidaHTML(m,ancho){
  const o=opcionesSalidaDatos(m), s=o.s, p=o.pausa, nom=escH(m.name.split(" ")[0]), e=v=>_eurM(Math.abs(v))+" €";
  const sec="padding:12px 14px;border-bottom:1px solid #EEE9DF", tit="font-size:15px;font-weight:800;margin-bottom:6px";
  const li=(ic,t)=>`<div style="display:flex;gap:7px;font-size:13.5px;line-height:1.5;margin:4px 0"><span>${ic}</span><span>${t}</span></div>`;
  const suma=(ic,l,v,st)=>`<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:5px 0;border-bottom:1px dashed #E6E1D6;font-size:13.5px;${st||""}"><span>${ic} ${l}</span><b style="white-space:nowrap">${v}</b></div>`;
  const recibe=`Recibes <b>${e(s.total)}</b>: tus ${e(s.capital)} de aportes${s.aPagar>0?` + ${e(s.aPagar)} de beneficio`:""}${s.ayuda.importe>0?` menos ${e(s.ayuda.importe)} de ${s.ayuda.n===1?"la última cuota":"lo que te queda"} de tu ayuda, que así queda pagada`:""}.`;
  let h=`<div style="${ancho?"width:"+ancho+"px;":""}background:#fff;border-radius:14px;overflow:hidden;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1f2a24;border:1px solid #E3DED3">
    <div style="background:#1B4332;color:#fff;padding:14px 15px"><div style="font-size:18px;font-weight:800">${nom}, tienes dos opciones</div><div style="font-size:12.5px;opacity:.85;margin-top:2px">Elige la que mejor te venga</div></div>
    <div style="${sec}"><div style="${tit};color:#7A4A10">🚪 Opción 1 · Salir ahora</div>
      ${suma("💶",`Tus aportes (${s.nPagados} ${s.nPagados===1?"mes":"meses"})`,e(s.capital))}
      ${s.aPagar>0?suma("📈","Beneficio que cobras",e(s.aPagar)):""}
      ${s.ayuda.importe>0?suma("🤝",s.ayuda.n===1?"Queda pagada tu última cuota":`Quedan pagadas tus últimas ${s.ayuda.n} cuotas`,"− "+e(s.ayuda.importe),"color:#B04A2C"):""}
      <div style="display:flex;justify-content:space-between;align-items:baseline;padding:7px 0 4px;font-size:15px"><b>✅ Recibes</b><b style="font-size:19px">${e(s.total)}</b></div>
      ${li("📅",`Se te paga en <b>${_txtIdx(o.rep+1)}</b>.`)}
      ${s.perdido>0?li("📈",`${e(s.perdido)} de beneficio no se cobran, porque el beneficio se cobra por cada 12 meses completos.`):""}</div>`;
  if(p){ h+=`<div style="${sec};background:#F4F9F6"><div style="${tit};color:#1B4332">⏸ Opción 2 · Pausa de ${p.meses} meses</div>
      ${o.ay.n>0?li("🤝",`En <b>${_mesSolo(p.desde)}</b> pagas ${o.ay.n===1?"tu última cuota":`lo que te queda de tu ayuda (${o.ay.n} cuotas)`} (${e(o.ay.cuotas)}) y tu ayuda queda pagada.`):""}
      ${li("⏸",`<b>${_listaMeses(p.desde,p.meses).replace(/^./,c=>c.toUpperCase())}</b> no aportas. No pierdes ${s.generado>0?`tus <b>${e(_r2(s.generado-s.retirado))}</b> de beneficios ganados`:"tus beneficios ganados"}.`)}
      ${li("📅",`En <b>${_txtIdx(p.vuelve)}</b> vuelves a aportar ${aporteBaseDe(m)} € al mes.${p.fin!=null?` Tu permanencia termina en <b>${_txtIdx(p.fin)}</b>${p.total!=null?` y en ${_txtIdx(p.fin+1)} recibes <b>${e(p.total)}</b> (${e(p.cap)} de aportes + ${e(p.ben)} de beneficio)`:""}.`:" Sigues con tu permanencia indefinida."}`)}
      ${li("🔄",`Si al final de la pausa no puedes volver, recibes tus <b>${e(p.noVuelve)}</b> en ${_txtIdx(p.vuelve)}.`)}</div>
    <div style="padding:12px 14px"><div style="font-size:13px;font-weight:800;color:#1B4332;margin-bottom:6px">Lo que recibes en cada caso</div>
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <tr><td style="padding:6px 0;border-bottom:1px dashed #E6E1D6">Salir ahora</td><td style="text-align:right;border-bottom:1px dashed #E6E1D6"><b>${e(s.total)}</b> · ${_txtIdx(o.rep+1).replace(/^(\S{3})\S*/,"$1")}</td></tr>
        ${p.total!=null?`<tr><td style="padding:6px 0;border-bottom:1px dashed #E6E1D6">Pausa y vuelves</td><td style="text-align:right;border-bottom:1px dashed #E6E1D6"><b style="color:#1B4332;font-size:15px">${e(p.total)}</b> · ${_txtIdx(p.fin+1).replace(/^(\S{3})\S*/,"$1")}</td></tr>`:""}
        <tr><td style="padding:6px 0">Pausa y no vuelves</td><td style="text-align:right"><b>${e(p.noVuelve)}</b> · ${_txtIdx(p.vuelve).replace(/^(\S{3})\S*/,"$1")}</td></tr></table></div>`; }
  return h+`</div>`;
}
function _opcionesTextoWA(m){ const o=opcionesSalidaDatos(m), nom=m.name.split(" ")[0];
  return `Hola ${nom} 👋\nTe envío tus dos opciones para que elijas la que mejor te venga: salir ahora o hacer una pausa de ${o.pausa?o.pausa.meses:3} meses y seguir después. En la imagen tienes lo que recibirías en cada caso. Dime cuál prefieres y lo dejo preparado.`; }
function opcionesEnviarWA(mid){ const m=DATA.members.find(x=>x.id===mid); if(!m)return; _compartirImagenWA(m,opcionesSalidaHTML(m,380),_opcionesTextoWA(m),`Opciones_${m.name.split(" ")[0]}.png`); }
// «🚪 Salida del fondo»: si puede hacer pausa, primero las dos opciones
function openSalida(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m)return;
  const rep=_idxMes(DATA.reportMonth,DATA.reportYear), fin=finPermanenciaIdx(m);
  const alFinal=fin!=null&&rep>=fin-1; // al final de la permanencia no tiene sentido la pausa
  if(m.type==="asociado"&&!alFinal&&!pausaVigente(m)&&pausaPosible(m,rep+1).ok)openModal('salida_opciones',{mid});
  else openModal('baja',{mid});
}
function salidaOpcionesModalHTML(){
  const m=DATA.members.find(x=>x.id===(MODAL&&MODAL.mid)); if(!m)return ""; const nom=escH(m.name.split(" ")[0]);
  const st="flex:1;padding:11px 6px;border-radius:11px;font-size:14px;font-weight:800;cursor:pointer;";
  return `<div class="modal-title">🚪 Salida o pausa — ${escH(m.name)}</div>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:10px;line-height:1.45">Antes de anotar la salida, ${nom} puede elegir una pausa de 1 a 3 meses (Maestro PE-8). Envíale sus dos opciones y, cuando decida, sigue por la que elija.</div>
    ${opcionesSalidaHTML(m)}
    <button onclick="opcionesEnviarWA('${esc(m.id)}')" style="width:100%;margin-top:12px;padding:12px;border-radius:12px;border:none;background:#25D366;color:#fff;font-size:15px;font-weight:800;cursor:pointer">💬 Enviar opciones a ${nom}</button>
    <div style="display:flex;gap:8px;margin-top:8px">
      <button onclick="openModal('pausa',{mid:'${esc(m.id)}'})" style="${st}border:1.5px solid #2D6A4F;background:#2D6A4F;color:#fff">⏸ Pausa</button>
      <button onclick="openModal('baja',{mid:'${esc(m.id)}'})" style="${st}border:1.5px solid #C0492C;background:#fff;color:#A63A20">🚪 Salida</button></div>
    <button onclick="closeModal()" style="width:100%;padding:10px;margin-top:8px;border:none;background:transparent;color:var(--muted);font-size:13px;cursor:pointer">Cancelar</button>`;
}
// Ventana para anotar la pausa
function pausaFormHTML(){
  const m=DATA.members.find(x=>x.id===(MODAL&&MODAL.mid)); if(!m)return "";
  const rep=_idxMes(DATA.reportMonth,DATA.reportYear);
  if(MODAL.pDesde==null)MODAL.pDesde=rep+1; if(MODAL.pMeses==null)MODAL.pMeses=Math.max(...REGLAS.PAUSA_MESES); // v45.38: PE-8 desde js/maestro.js
  const desde=MODAL.pDesde, meses=MODAL.pMeses, pp=pausaPosible(m,desde), ay=ayudaPendienteDe(m);
  const finAhora=finPermanenciaIdx(m), finNuevo=finAhora!=null?finAhora+meses:null, armed=!!MODAL.pArmed;
  const chip=(v,on,fn)=>`<button onclick="${fn}" style="flex:1;padding:10px 4px;border-radius:10px;border:1.5px solid ${on?"#1B4332":"#E3DDD2"};background:${on?"#1B4332":"#fff"};color:${on?"#fff":"#3B3B3B"};font-size:14px;font-weight:700;cursor:pointer">${v}</button>`;
  const fila=(l,v)=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px dashed #E6E1D6;font-size:13.5px"><span>${l}</span><b style="text-align:right">${v}</b></div>`;
  return `<div class="modal-title">⏸ Pausa de aportes — ${escH(m.name)}</div>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:10px;line-height:1.45">La apruebas tú. Una por permanencia (indefinida: una cada 12 meses). Durante la pausa no aporta ni gana beneficio, no pierde lo que tiene y su permanencia se alarga lo mismo (Maestro PE-8).</div>
    <label class="m-label">Empieza en</label>
    <div style="display:flex;gap:6px;margin-bottom:10px">${[rep,rep+1].map(i=>chip(_txtIdx(i),desde===i,`MODAL.pDesde=${i};MODAL.pArmed=false;render()`)).join("")}</div>
    <label class="m-label">Meses de pausa</label>
    <div style="display:flex;gap:6px;margin-bottom:12px">${REGLAS.PAUSA_MESES.map(n=>chip(n+(n===1?" mes":" meses"),meses===n,`MODAL.pMeses=${n};MODAL.pArmed=false;render()`)).join("")}</div>
    ${pp.ok?`<div style="background:#F4F9F6;border:1px solid #C9DCCF;border-radius:12px;padding:10px 12px;margin-bottom:12px">
      ${fila("Sin aportar",meses===1?_txtIdx(desde):`${_txtIdx(desde)} – ${_txtIdx(desde+meses-1)}`)}
      ${ay.n>0?fila("Su ayuda",`${_eurM(ay.cuotas)} € en ${_txtIdx(desde)}`):""}
      ${fila("Vuelve a aportar",_txtIdx(desde+meses))}
      ${fila("Su permanencia termina",finAhora!=null?`${_txtIdx(finAhora)} → <span style="color:#1B4332">${_txtIdx(finNuevo)}</span>`:"indefinida")}</div>
      <button class="m-primary" style="${armed?"background:#C0492C":""}" onclick="${armed?`anotarPausa('${esc(m.id)}')`:"MODAL.pArmed=true;render()"}">${armed?"⚠️ Pulsa de nuevo para CONFIRMAR la pausa":"⏸ Anotar la pausa"}</button>`
    :`<div style="background:#FDF0EE;border:1.5px solid #C0492C;border-radius:12px;padding:10px 12px;font-size:13px;color:#7A2418;margin-bottom:12px;line-height:1.45">⛔ ${pp.motivo}</div>`}
    <button onclick="closeModal()" style="width:100%;padding:10px;margin-top:8px;border:none;background:transparent;color:var(--muted);font-size:13px;cursor:pointer">Cancelar</button>`;
}
function anotarPausa(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m||!MODAL)return;
  const desde=MODAL.pDesde, meses=MODAL.pMeses, pp=pausaPosible(m,desde); if(!pp.ok){ toast("⛔ "+pp.motivo,4000); return; }
  const ay=ayudaPendienteDe(m);
  if(!Array.isArray(m.pausas))m.pausas=[];
  m.pausas.push({id:"p"+Date.now(),desde,meses,creada:_hoyDMA(),ayudaN:ay.n,ayudaImp:ay.cuotas});
  save(); toast("⏸ Pausa anotada ✓"); openModal('pausa_ok',{mid});
}
function pausaResumenHTML(m,ancho,sinNombre){
  const p=pausaVigente(m); if(!p)return "";
  const nom=escH(m.name.split(" ")[0]), fin=finPermanenciaIdx(m), e=v=>_eurM(v)+" €";
  const nv=salidaV18(Object.assign({},m,{loans:[]}),p.desde-1), noV=_r2(nv.capital+nv.aPagar), benG=_r2(nv.generado-nv.retirado);
  const fila=(ic,l,v)=>`<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:6px 0;border-bottom:1px dashed #E6E1D6;font-size:14px"><span>${ic} ${l}</span><b style="white-space:nowrap">${v}</b></div>`;
  return `<div style="${ancho?"width:"+ancho+"px;":""}background:#fff;border-radius:14px;overflow:hidden;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1f2a24;border:1px solid #E3DED3">
    <div style="background:#1B4332;color:#fff;padding:14px 15px"><div style="font-size:18px;font-weight:800">⏸ Tu pausa de aportes</div>
      ${sinNombre?"":`<div style="font-size:12.5px;opacity:.85;margin-top:2px">${escH(nombreCorto(m))} · Nuevos Horizontes</div>`}</div>
    <div style="padding:12px 14px;border-bottom:1px solid #EEE9DF">
      ${fila("⏸","Sin aportar",p.meses===1?_txtIdx(p.desde):`${_mesSolo(p.desde).slice(0,3)} ${Math.floor(p.desde/12)} – ${_mesSolo(p.desde+p.meses-1).slice(0,3)} ${Math.floor((p.desde+p.meses-1)/12)}`)}
      ${p.ayudaImp>0?fila("🤝","Tu ayuda",`pagas ${e(p.ayudaImp)} en ${_txtIdx(p.desde)}`):""}
      ${fila("🔄","Vuelves a aportar",_txtIdx(p.desde+p.meses))}
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:6px 0 0;font-size:14px"><span>⏳ Tu permanencia termina</span><b style="white-space:nowrap">${fin!=null?_txtIdx(fin):"indefinida"}</b></div></div>
    <div style="padding:12px 14px;background:#F7F5EF"><div style="font-size:13px;font-weight:800;color:#1B4332;margin-bottom:6px">💡 Cómo funciona</div>
      <div style="font-size:13px;line-height:1.55">No pierdes ${benG>0?`tus <b>${e(benG)}</b> de beneficios ganados`:"tus beneficios ganados"}: siguen a tu nombre, igual que tus aportes. Esos meses no aportas ni generan beneficio, y tu permanencia se alarga lo mismo que dura la pausa.${p.ayudaImp>0?` Al pagar ${e(p.ayudaImp)} en ${_mesSolo(p.desde)}, tu ayuda queda pagada.`:""}</div>
      <div style="font-size:13px;line-height:1.55;margin-top:6px">🔄 Si al final de la pausa no puedes volver, recibes tus <b>${e(noV)}</b> en ${_txtIdx(p.desde+p.meses)}.</div>
      <div style="font-size:12.5px;color:#58605b;margin-top:8px">Te esperamos en ${_mesSolo(p.desde+p.meses)}, ${nom}.</div></div>
  </div>`;
}
function _pausaTextoWA(m){ const p=pausaVigente(m), nom=m.name.split(" ")[0]; if(!p)return "";
  return `Hola ${nom} 👋\nTu pausa está anotada: ${p.meses===1?`en ${_mesSolo(p.desde)} no aportas`:`de ${_mesSolo(p.desde)} a ${_mesSolo(p.desde+p.meses-1)} no aportas`} y en ${_txtIdx(p.desde+p.meses)} vuelves a aportar. En la imagen tienes el detalle. Si tienes cualquier duda, pregúntame.`; }
function pausaEnviarWA(mid){ const m=DATA.members.find(x=>x.id===mid); if(!m||!pausaVigente(m))return; _compartirImagenWA(m,pausaResumenHTML(m,380),_pausaTextoWA(m),`Pausa_${m.name.split(" ")[0]}.png`); }
function pausaOkModalHTML(){
  const m=DATA.members.find(x=>x.id===(MODAL&&MODAL.mid)); if(!m)return ""; const nom=escH(m.name.split(" ")[0]);
  return `<div class="modal-title">✅ Pausa anotada — ${escH(m.name)}</div>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:10px;line-height:1.45">Esto es lo que verá ${nom}: se lo puedes enviar ahora. En su enlace verá su ficha con un aviso de la pausa.</div>
    ${pausaResumenHTML(m)}
    <button onclick="pausaEnviarWA('${esc(m.id)}')" style="width:100%;margin-top:12px;padding:12px;border-radius:12px;border:none;background:#25D366;color:#fff;font-size:15px;font-weight:800;cursor:pointer">💬 Enviar aviso a ${nom}</button>
    <button onclick="closeModal()" style="width:100%;padding:10px;margin-top:8px;border:none;background:transparent;color:var(--muted);font-size:13px;cursor:pointer">Cerrar</button>`;
}
// Aviso en su ficha (enlace personal) mientras la pausa está en curso o por empezar
function pausaAvisoFichaHTML(m){
  const p=pausaVigente(m); if(!p)return ""; const k="pausa-det-"+m.id, ab=!!DESP[k];
  return `<div style="margin:12px 0 4px;border:1.5px solid #8CC5A0;background:#F4F9F6;border-radius:14px;padding:12px 14px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div style="font-size:16px;font-weight:800;color:#1B4332">⏸ Pausa</div>
      <button onclick="DESP['${k}']=!DESP['${k}'];render()" style="padding:8px 12px;border-radius:9px;border:1.5px solid #2D6A4F;background:#fff;color:#1B4332;font-size:13px;font-weight:800;cursor:pointer">${ab?"Ocultar el detalle ▲":"Ver el detalle ▼"}</button></div>
    ${ab?`<div style="margin-top:10px">${pausaResumenHTML(m,0,true)}</div>`:`<div style="font-size:13.5px;color:#1f2a24;line-height:1.5;margin-top:6px">${p.meses===1?`En ${_txtIdx(p.desde)} no aportas`:`De ${_txtIdx(p.desde)} a ${_txtIdx(p.desde+p.meses-1)} no aportas`}. Vuelves a aportar en <b>${_txtIdx(p.desde+p.meses)}</b>.</div>`}
  </div>`;
}
// Administrador: recuadro en la ficha (Gestión) con la pausa
function pausaGestionHTML(m){
  const p=pausaVigente(m); if(!p)return ""; const rep=_idxMes(DATA.reportMonth,DATA.reportYear), empezada=p.desde<=rep;
  const st="flex:1;padding:9px 6px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;";
  const kA="pausa-anular-"+m.id, armA=!!DESP[kA];
  return `<div style="border:1.5px solid #8CC5A0;background:#F4F9F6;border-radius:12px;padding:10px 12px;margin-bottom:10px">
    <div style="font-size:14px;font-weight:800;color:#1B4332">⏸ ${empezada?"En pausa":"Pausa anotada"}: ${p.meses===1?_txtIdx(p.desde):`${_txtIdx(p.desde)} – ${_txtIdx(p.desde+p.meses-1)}`}</div>
    <div style="font-size:12.5px;color:var(--muted);margin-top:2px">Vuelve a aportar en ${_txtIdx(p.desde+p.meses)} · permanencia hasta ${finPermanenciaIdx(m)!=null?_txtIdx(finPermanenciaIdx(m)):"indefinida"}</div>
    <div style="display:flex;gap:6px;margin-top:8px">
      <button onclick="pausaEnviarWA('${esc(m.id)}')" style="${st}border:none;background:#25D366;color:#fff">💬 Enviar aviso</button>
      ${empezada?`<button onclick="salidaDesdePausa('${esc(m.id)}')" style="${st}border:1.5px solid #C0492C;background:#fff;color:#A63A20">🏁 No vuelve</button>`
        :`<button onclick="${armA?`anularPausa('${esc(m.id)}')`:`DESP['${kA}']=true;render()`}" style="${st}border:1.5px solid #C0492C;background:${armA?"#C0492C":"#fff"};color:${armA?"#fff":"#A63A20"}">${armA?"¿Seguro?":"Anular pausa"}</button>`}</div></div>`;
}
function anularPausa(mid){ const m=DATA.members.find(x=>x.id===mid); const p=m&&pausaVigente(m); if(!p)return; p.anulada=true; p.fechaAnulada=_hoyDMA(); delete DESP["pausa-anular-"+mid]; save(); render(); toast("Pausa anulada"); }
function pausaVuelve(mid){ const m=DATA.members.find(x=>x.id===mid); const p=m&&pausaVigente(m); if(!p)return; p.vuelveOk=true; save(); render(); toast("✓ Anotado: vuelve a aportar en "+_txtIdx(p.desde+p.meses)); }
// No vuelve: salida con su último aporte antes de la pausa; se paga el mes siguiente al último de pausa (PE-8)
function salidaDesdePausa(mid){
  const m=DATA.members.find(x=>x.id===mid); const p=m&&pausaVigente(m); if(!p)return;
  const ult=p.desde-1, d=salidaV18(m,ult);
  openModal('baja',{mid,bajaUltimoIdx:ult,bajaAvisoIdx:ult-d.avisoMeses+1,bajaStep:2,desdePausa:p.id});
}
function telefonosGestionHTML(asoc,terc){
  asoc=asoc.filter(tieneFichaApp); terc=terc.filter(tieneFichaApp); // v46.6: las mismas personas que la App de asociados
  const todos=[...asoc,...terc], con=todos.filter(m=>m.phone).length, ab=MAS_SUB==="tel"; // v47.13: pantalla propia
  let h=`<div class="mg-acc-head" onclick="nhMasIr('tel')">
      <span>📞 Teléfonos <span class="mg-acc-num">${con}/${todos.length}</span></span>
      <span class="mg-acc-fl ir" aria-hidden="true"></span></div>`;
  if(!ab)return h;
  const fila=m=>`<div class="mg-card" data-nombre="${escH(m.name.toLowerCase())}" style="display:flex;align-items:center;gap:10px;padding:10px 12px;margin-bottom:8px">
      <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:700;color:var(--dark);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escH(m.name)}</div>
      <div style="font-size:11.5px;color:${m.type==="tercero"?"#A64B19":"var(--muted)"}">${m.type==="tercero"?"Tercero":"Asociado"}</div></div>
      <input type="tel" inputmode="tel" placeholder="Sin teléfono" value="${escH(m.phone||"")}" onchange="guardarTelefono('${esc(m.id)}',this.value,this)" style="width:150px;padding:9px 10px;border:1.5px solid ${m.phone?"#8CC5A0":"var(--border)"};border-radius:10px;font-size:15px">
    </div>`;
  const lista=l=>(TEL_SOLO_SIN?l.filter(m=>!m.phone):l);
  h+=`<div style="margin:8px 0 14px">
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px;line-height:1.4">Escribe el número y pasa a la siguiente casilla: se guarda solo. No se envía ningún mensaje.</div>
    <div style="display:flex;gap:6px;margin-bottom:10px">${[[false,"Todos"],[true,"Solo sin teléfono"]].map(([v,t])=>`<button onclick="TEL_SOLO_SIN=${v};render()" style="flex:1;padding:9px 4px;border-radius:10px;border:1.5px solid ${TEL_SOLO_SIN===v?"#1B4332":"#E3DDD2"};background:${TEL_SOLO_SIN===v?"#1B4332":"#fff"};color:${TEL_SOLO_SIN===v?"#fff":"#3B3B3B"};font-size:13px;font-weight:700;cursor:pointer">${t}</button>`).join("")}</div>
    <input id="tel-search" type="search" placeholder="Buscar por nombre…" value="${escH(_BUSCA.tel||"")}" oninput="_BUSCA.tel=this.value;filtrarEnVivo(this.value,'#mg-tel-lista')" class="mas-sub-busca">
    <div id="mg-tel-lista">${lista(asoc).map(fila).join("")}${lista(terc).map(fila).join("")}</div>
    ${!lista(asoc).length&&!lista(terc).length?`<div style="text-align:center;color:var(--muted);font-size:13px;padding:10px">✓ Todos tienen teléfono</div>`:""}
  </div>`;
  return h;
}
function guardarTelefono(mid,v,el){
  const m=DATA.members.find(x=>x.id===mid); if(!m)return;
  const t=_telLimpio(v); if(t===(m.phone||""))return;
  if(t&&t.replace(/\D/g,"").length<9){ toast("⚠️ Ese número parece incompleto: revisa que tenga 9 cifras (o el prefijo del país)",4000); }
  if(!t&&m.phone){ (window._telsBorrar=window._telsBorrar||new Set()).add(m.id); } // v45.73: borrado a propósito
  m.phone=t; save();
  if(el){ el.value=t; el.style.borderColor=t?"#8CC5A0":"var(--border)"; }
  toast(t?`📞 Teléfono de ${m.name.split(" ")[0]} guardado`:`Teléfono de ${m.name.split(" ")[0]} borrado`);
}
function telefonoModalHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid); if(!m)return "";
  return `<div class="modal-title">📞 Teléfono de ${escH(m.name.split(" ")[0])}</div>
<div style="font-size:12.5px;color:var(--muted);margin-bottom:10px">Solo se guarda. No se envía ningún mensaje.</div>
<input id="tel-in" class="m-input" type="tel" inputmode="tel" placeholder="Ej.: 612 345 678" value="${escH(m.phone||"")}">
<button class="m-primary" onclick="guardarTelefono('${esc(m.id)}',document.getElementById('tel-in').value);closeModal()">Guardar</button>`;
}

// ══ v45.21 · BIENVENIDA POR WHATSAPP ══════════════════════════════════════════════════════
function _textoBienvenida(m){
  const nom=m.name.split(" ")[0], url=buildMemberUrl(m.id);
  if(m.type==="tercero")return `¡Hola ${nom}! 👋 Te escribo de Nuevos Horizontes.\n\nEn tu app NH puedes ver siempre tu ficha: lo que te toca pagar cada mes y tu calendario de cuotas:\n${url}\n\nÁbrelo y sigue los pasos para ponerla en tu móvil 📲. Cualquier duda, escríbeme.`;
  const fin=finPermanenciaIdx(m);
  const perm=m.ciclo===0?"indefinida":m.ciclo!=null?`${m.ciclo} meses${fin!=null?` (hasta ${_txtIdx(fin)})`:""}`:"—";
  const ini=m.joinMonth?MONTHS_FULL[MONTHS.indexOf(m.joinMonth)].toLowerCase()+" "+m.joinYear:"";
  return `¡Hola ${nom}! 👋 Te damos la bienvenida a Nuevos Horizontes 🌱\n\nYa formas parte del fondo. Tus datos:\n• Aporte mensual: ${m.aporte||50} € (cada mes puedes elegir 50, 100, 150 o 200 €)\n• Permanencia: ${perm}${ini?`\n• Primer aporte: ${ini}`:""}\n\nEn tu app NH puedes ver siempre tu ficha: lo que te toca cada mes, tus aportes y tu beneficio. También tienes simuladores para ver cuánto podrías pedir y cuánto puedes ganar:\n${url}\n\nÁbrelo y sigue los pasos para ponerla en tu móvil 📲. Cualquier duda, escríbeme.`;
}
function abrirBienvenida(mid,trasAlta){ const m=DATA.members.find(x=>x.id===mid); if(!m)return; setTimeout(()=>openModal('bienvenida',{mid,trasAlta:!!trasAlta}),trasAlta?60:0); }
// v46.18: mensaje a quien trajo al nuevo asociado (su bono y que será su avalista). En su app sale además solo, como aviso.
function avisarReferidor(mid){
  const m=DATA.members.find(x=>x.id===mid), r=m&&DATA.members.find(x=>x.id===m.referidoPor), k=r&&mesBonoDe(r.id,m.name); if(!k)return;
  const mes=MONTHS_FULL[parseInt(k.slice(5))-1].toLowerCase()+" "+k.slice(0,4);
  const t=`Hola ${r.name.split(" ")[0]} 👋 ¡*${m.name}* ya es asociado de Nuevos Horizontes gracias a ti! 🎉\nRecibirás tu *bono de ${REGLAS.BONO_REFERIDO} €* en el aporte de ${mes}.\nRecuerda que serás su avalista para las ayudas que pida. ¡Gracias por confiar en nosotros!`;
  const tel=_telWA(r.phone); window.open(tel?`https://wa.me/${tel}?text=${encodeURIComponent(t)}`:`https://wa.me/?text=${encodeURIComponent(t)}`,"_blank");
}
function bienvenidaModalHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid); if(!m)return "";
  const txt=_textoBienvenida(m);
  return `<div class="modal-title">📲 Bienvenida para ${escH(m.name.split(" ")[0])}</div>
${MODAL.trasAlta?(()=>{ const gid=_grupoDe(m.id), g=gid&&gruposCierre().find(x=>x.id===gid), gp=g&&DATA.members.find(x=>x.id===g.principalId); // v45.42: resumen del alta
  const perm=m.type==="asociado"?(m.ciclo===0?"indefinida":m.ciclo?m.ciclo+" meses":""):"";
  const datos=[gp?(gp.id===m.id?"responsable de su grupo":"grupo de "+escH(gp.name.split(" ")[0])):"sin grupo", m.type==="asociado"?"aporte "+(m.aporte||50)+" €":"", perm?"permanencia "+perm:"", m.type==="tercero"&&avalistaNombre(m)?"aval "+escH(avalistaNombre(m).split(" ")[0]):""].filter(Boolean).join(" · ");
  return `<div style="font-size:13px;color:#1B4332;background:#EEF7F1;border-radius:9px;padding:9px 11px;margin-bottom:10px;line-height:1.45"><b>✅ ${m.type==="tercero"?"Tercero":"Asociado"} dado de alta</b><br>${datos}<br>Envíale ahora su bienvenida con su enlace.</div>`; })():""}
<label class="m-label">Teléfono (WhatsApp) · opcional</label>
<input id="bv-tel" class="m-input" type="tel" inputmode="tel" placeholder="Ej.: 612 345 678" value="${escH(m.phone||"")}">
<label class="m-label">Mensaje (puedes cambiarlo)</label>
<textarea id="bv-txt" class="m-input" style="height:230px;font-size:13.5px;line-height:1.4;resize:vertical">${escH(txt)}</textarea>
<div style="font-size:12px;color:var(--muted);margin:-4px 0 12px">Con teléfono se abre directamente su chat; sin teléfono, WhatsApp te deja elegir a quién.</div>
<button style="width:100%;padding:13px;border-radius:14px;background:#25D366;color:#fff;font-size:15px;font-weight:800;border:none;cursor:pointer;margin-bottom:8px" onclick="enviarBienvenida()">💬 Enviar por WhatsApp</button>
${(()=>{ const r=m.referidoPor&&DATA.members.find(x=>x.id===m.referidoPor), k=r&&mesBonoDe(r.id,m.name); if(!r||!k)return ""; // v46.18: avisar a quien lo trajo de su bono
  return `<button style="width:100%;padding:12px;border-radius:14px;background:#fff;color:#1B4332;font-size:14.5px;font-weight:800;border:1.5px solid #1B4332;cursor:pointer;margin-bottom:8px" onclick="avisarReferidor('${esc(m.id)}')">🎁 Avisar a ${escH(r.name.split(" ")[0])} de su bono</button>`; })()}
<div style="display:flex;gap:8px">
  <button class="link-copy-btn" style="flex:1;margin:0" onclick="_copyFallback(document.getElementById('bv-txt').value)">📋 Copiar mensaje</button>
  <button class="link-copy-btn" style="flex:1;margin:0" onclick="verAppDe('${esc(m.id)}')">👁️ Ver su app</button>
</div>
${tarjetaBienvenidaHTML(m)}
<button style="width:100%;margin-top:10px;padding:10px;border:none;background:transparent;color:var(--muted);font-size:13px;text-decoration:underline;cursor:pointer" onclick="closeModal()">Ahora no</button>`;
}
// ══ v45.71 · TARJETA DE BIENVENIDA PARA EL GRUPO DE WHATSAPP (diseño «gala con marco dorado», elegido por Ángel 31/10/2026)
// Se dibuja en el móvil (canvas) con los datos de la app y se comparte como imagen. No se guarda nada.
function _tbSexoInicial(m){ const n=_normNom(String(m.name||"").split(" ")[0]); return /a$/.test(n)?"f":"m"; }
function _tbDatos(m,sexo){
  const ref=m.referidoPor?DATA.members.find(x=>x.id===m.referidoPor):null;
  // v45.86: «Ya somos N miembros»: asociados sin salida + terceros con alguna ayuda activa (los que tienen app)
  const n=DATA.members.filter(x=>x.type==="asociado"&&!x.baja).length+DATA.members.filter(x=>x.type==="tercero"&&(x.loans||[]).length&&!(x.baja&&x.baja.pagada)).length;
  return {f:sexo==="f",nombre:nombreCorto(m),ref:ref?nombreCorto(ref):"", // v46.85: nombre corto (nombre + primer apellido)
   bono:ref?REGLAS.BONO_REFERIDO:0,
    desde:m.joinMonth?MONTHS_FULL[MONTHS.indexOf(m.joinMonth)]+" "+m.joinYear:"",n};
}
function _tbLineas(ctx,txt,max){ const ws=String(txt).split(/\s+/), out=[]; let l="";
  ws.forEach(w=>{ const t=l?l+" "+w:w; if(ctx.measureText(t).width>max&&l){ out.push(l); l=w; } else l=t; }); if(l)out.push(l); return out; }
function tarjetaBienvenidaCanvas(m,sexo){
  const d=_tbDatos(m,sexo), W=1080, H=1350, c=document.createElement("canvas"); c.width=W; c.height=H;
  const x=c.getContext("2d"), SANS='-apple-system,"SF Pro Display","Segoe UI",Roboto,Inter,Arial,sans-serif', SERIF='Georgia,"Times New Roman",serif';
  const ls=v=>{ try{ x.letterSpacing=v+"px"; }catch(e){} };
  const rr=(X,Y,w,h,r)=>{ x.beginPath(); x.moveTo(X+r,Y); x.arcTo(X+w,Y,X+w,Y+h,r); x.arcTo(X+w,Y+h,X,Y+h,r); x.arcTo(X,Y+h,X,Y,r); x.arcTo(X,Y,X+w,Y,r); x.closePath(); };
  const txt=(t,y,font,col,sp)=>{ x.font=font; x.fillStyle=col; x.textAlign="center"; ls(sp||0); x.fillText(t,W/2,y); ls(0); };
  x.fillStyle="#1B4332"; x.fillRect(0,0,W,H);
  let sd=7; const rnd=()=>{ sd=(sd*9301+49297)%233280; return sd/233280; }, cols=["#E9C46A","#C9A227","#FFFFFF","#74C69D","#F4A261"];
  for(let i=0;i<30;i++){ const X=i%2?20+rnd()*90:970+rnd()*80, Y=70+rnd()*1220; x.save(); x.translate(X,Y); x.rotate((rnd()-.5)*2); x.globalAlpha=.85; x.fillStyle=cols[Math.floor(rnd()*cols.length)]; x.fillRect(0,0,[10,14,18][Math.floor(rnd()*3)],[24,30,12][Math.floor(rnd()*3)]); x.restore(); }
  x.lineWidth=5; x.strokeStyle="#C9A227"; rr(34,34,W-68,H-68,44); x.stroke();
  x.lineWidth=2; x.strokeStyle="rgba(201,162,39,.5)"; rr(50,50,W-100,H-100,34); x.stroke();
  rr(W/2-60,96,120,120,32); x.fillStyle="#F5F0EB"; x.fill();
  x.font="bold 54px "+SERIF; x.fillStyle="#1B4332"; x.textAlign="center"; x.textBaseline="middle"; x.fillText("NH",W/2,158); x.textBaseline="alphabetic";
  txt("Asociación Nuevos Horizontes",286,"bold 52px "+SERIF,"#E9C46A"); // v45.86: más grande (antes 40px)
  txt("★   ★   ★",368,"60px "+SANS,"#E9C46A");
  txt(d.f?"¡BIENVENIDA!":"¡BIENVENIDO!",446,"900 58px "+SANS,"#FFFFFF",2);
  const ps=d.nombre.toUpperCase().split(/\s+/), lin=[ps[0],ps.slice(1).join(" ")].filter(Boolean); let tam=150;
  // v46.85: la letra baja solo si no cabe, sin tope abajo, para que el nombre nunca se salga del marco (antes paraba en 70 px)
  const cabe=t=>{ x.font="900 "+t+"px "+SANS; ls(-1); const ok=lin.every(l=>x.measureText(l).width<=860); ls(0); return ok; };
  while(tam>20&&!cabe(tam))tam-=2;
  let y=486+tam*0.85; lin.forEach((l,i)=>{ txt(l,y,"900 "+tam+"px "+SANS,"#E9C46A",-1); if(i<lin.length-1)y+=tam*0.95; });
  y+=80;
  const et=d.f?"NUEVA ASOCIADA":"NUEVO ASOCIADO"; x.font="900 38px "+SANS; ls(4); const we=x.measureText(et).width; ls(0);
  x.fillStyle="#C9A227"; x.fillRect(W/2-we/2-150,y-14,120,4); x.fillRect(W/2+we/2+30,y-14,120,4); txt(et,y,"900 38px "+SANS,"#FFFFFF",4);
  y+=40;
  // v45.71: cuadros en dos filas; el bono dice para quién y por qué
  const caja=(bx,by,bw,bh,l,v,sub)=>{ rr(bx,by,bw,bh,26); x.fillStyle="rgba(255,255,255,.1)"; x.fill(); x.lineWidth=2; x.strokeStyle="rgba(233,196,106,.45)"; x.stroke();
    x.textAlign="center"; let fl=34; x.font="800 "+fl+"px "+SANS; while(fl>28&&x.measureText(l).width>bw-24){ fl-=1; x.font="800 "+fl+"px "+SANS; } // v45.86: etiquetas más grandes (antes 26) y en blanco
    x.fillStyle="#FFFFFF"; x.fillText(l,bx+bw/2,by+46);
    // v46.85: el dato (p. ej. el nombre de quien invitó) baja de tamaño si no cabe en 2 líneas dentro del cuadro
    // (primero en 1 línea, de 44 a 34 px; si no, en 2 líneas centradas dentro del cuadro, de 34 px hacia abajo)
    let fv=44, vl; const ajusta=n=>{ x.font="900 "+fv+"px "+SANS; vl=_tbLineas(x,v,bw-30); return vl.length<=n&&vl.every(t=>x.measureText(t).width<=bw-30); };
    while(fv>34&&!ajusta(1))fv-=2; if(!ajusta(1)){ fv=34; while(fv>20&&!ajusta(2))fv-=2; } vl=vl.slice(0,2); const lh=Math.round(fv*1.05); x.fillStyle="#FFFFFF";
    const y0=sub?by+92:vl.length===1?by+108:by+58+Math.round((bh-68-2*lh)/2+fv*0.85); vl.forEach((t,k)=>x.fillText(t,bx+bw/2,y0+k*lh));
    if(sub){ x.font="700 28px "+SANS; x.fillStyle="#E9C46A"; x.fillText(sub,bx+bw/2,y0+(vl.length-1)*lh+40); } };
  const g=18, X0=W/2-440, bh=140, refN=d.ref?d.ref.split(" ")[0]:"";
  if(d.ref){ const w2=(880-g)/2;
    caja(X0,y,w2,bh,"🤝 "+(d.f?"LA HA INVITADO":"LO HA INVITADO"),d.ref);
    caja(X0+w2+g,y,w2,bh,"🎁 BONO POR "+(d.f?"INVITARLA":"INVITARLO"),d.bono+" € para "+refN);
    y+=bh+g; }
  { const w2=(880-g)/2;
    caja(X0,y,w2,bh,"📅 "+(d.f?"ASOCIADA DESDE":"ASOCIADO DESDE"),d.desde||"—");
    caja(X0+w2+g,y,w2,bh,"👥 YA SOMOS",d.n+" miembros");
    y+=bh; }
  y-=8;
  txt("«Solos avanzamos, juntos construimos.»",y+88,"italic bold 48px "+SERIF,"#F5F0EB"); // v45.86: más grande (antes 40px)
  return c;
}
function tbPintar(){ const m=DATA.members.find(x=>x.id===(MODAL&&MODAL.mid)), im=document.getElementById("tb-img"); if(!m||!im)return;
  try{ im.src=tarjetaBienvenidaCanvas(m,MODAL.tbSexo||_tbSexoInicial(m)).toDataURL("image/png"); }catch(e){} }
function tbCompartir(){
  const m=DATA.members.find(x=>x.id===(MODAL&&MODAL.mid)); if(!m)return;
  const c=tarjetaBienvenidaCanvas(m,MODAL.tbSexo||_tbSexoInicial(m)), nom="Bienvenida_"+_normNom(m.name.split(" ")[0])+".png";
  c.toBlob(b=>{ if(!b)return; const f=new File([b],nom,{type:"image/png"});
    if(navigator.canShare&&navigator.canShare({files:[f]})){ navigator.share({files:[f]}).catch(()=>{}); return; }
    const a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download=nom; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1500);
    toast("🖼️ Tarjeta descargada: mándala al grupo desde WhatsApp"); },"image/png");
}
function tarjetaBienvenidaHTML(m){
  if(m.type!=="asociado")return "";
  const sx=MODAL.tbSexo||_tbSexoInicial(m), b=(v,t)=>`<button onclick="MODAL.tbSexo='${v}';render()" class="cgt-b ${sx===v?"pri":""}" style="min-height:48px;flex:1">${t}</button>`;
  setTimeout(tbPintar,0);
  return `<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border)"><div class="m-label" style="margin-bottom:6px">🎉 Tarjeta para el grupo de asociados</div>
    <div style="display:flex;gap:8px;margin-bottom:8px">${b("f","Bienvenida (ella)")}${b("m","Bienvenido (él)")}</div>
    <img id="tb-img" alt="Tarjeta de bienvenida" style="width:100%;border-radius:12px;display:block;background:#1B4332;aspect-ratio:1080/1350">
    <button style="width:100%;margin-top:8px;padding:13px;border-radius:14px;background:#1B4332;color:#fff;font-size:15px;font-weight:800;border:none;cursor:pointer" onclick="tbCompartir()">🎉 Compartir tarjeta (WhatsApp)</button></div>`;
}
function enviarBienvenida(){
  const m=DATA.members.find(x=>x.id===(MODAL&&MODAL.mid)); if(!m)return;
  const tel=_telLimpio(document.getElementById("bv-tel")?.value), txt=document.getElementById("bv-txt")?.value||_textoBienvenida(m);
  if(tel!==(m.phone||"")){ m.phone=tel; save(); }
  const d=_telWA(tel);
  window.open("https://wa.me/"+(d||"")+"?text="+encodeURIComponent(txt),"_blank");
  closeModal(); toast("📲 Bienvenida abierta en WhatsApp");
}



// v45.42 · LISTA COMPACTA DE PERSONAS: una línea por persona, ordenadas por grupo (el responsable
// primero), con lo que le queda por pagar este mes. La ficha completa se abre al tocar.
function listaPersonasHTML(lista){
  const rm=DATA.reportMonth, ry=DATA.reportYear, pre=cuotasDelMes(rm,ry), usados=new Set(), secs=[];
  const alfa=(a,b)=>a.name.localeCompare(b.name);
  // v46.88 (Maestro v19.16 · GE-10): los terceros que ya terminaron sus ayudas (sin cuotas pendientes ni cuota este mes) no van en
  // su grupo ni en «Sin grupo»: van al final, en «Historial», con su ficha entera. Si reciben otra ayuda, vuelven solos (solo vista).
  const hist=lista.filter(m=>!enGrupoMes(m,rm,ry)).sort(alfa); lista=lista.filter(m=>enGrupoMes(m,rm,ry));
  gruposCierre().forEach(g=>{
    const p=DATA.members.find(m=>m.id===g.principalId); if(!p)return;
    const ids=[g.principalId,...(g.miembros||[])];
    const ms=lista.filter(m=>ids.includes(m.id)&&!usados.has(m.id));
    ms.forEach(m=>usados.add(m.id));
    ms.sort((a,b)=>a.id===g.principalId?-1:b.id===g.principalId?1:alfa(a,b));
    if(ms.length)secs.push({tit:`Grupo de ${p.name.split(" ")[0]}`,ms,ppal:g.principalId});
  });
  const sin=lista.filter(m=>!usados.has(m.id)).sort(alfa);
  if(sin.length)secs.push({tit:"Sin grupo",ms:sin,ppal:null});
  let h="";
  secs.forEach(s=>{
    h+=`<div class="pl-sec" data-nombre="${escH(s.ms.map(m=>m.name).join(" | "))}"><div class="pl-tit">${escH(s.tit)} <span>· ${s.ms.length}</span></div>`;
    s.ms.forEach(m=>{
      const isT=m.type==="tercero", its=itemsDeMiembro(m.id,rm,ry,pre);
      const tot=_r2(its.reduce((a,it)=>a+it.importe,0)), pend=_r2(its.filter(it=>!it.yaPagado).reduce((a,it)=>a+it.importe,0));
      const nAy=(m.loans||[]).filter(l=>(l.pays||[]).some(p=>!p.paid)).length;
      const pausa=!isT&&enPausaMes(m,rm,ry), aval=isT?avalistaNombre(m):"";
      const fund=(!isT&&m.joinMonth==="Ago"&&m.joinYear===2025);
      const sale=""; const saleTxt=m.baja&&!m.baja.pagada?`🚪 Sale en ${(MONTHS_FULL[MONTHS.indexOf(m.baja.month)]||"").toLowerCase()}`:""; // v45.47
      const est=!its.length?`<span class="pl-est">—</span>`:pend>0?`<span class="pl-est pend">Falta ${fmtEur(pend)} €</span>`:`<span class="pl-est ok">✓ Al día</span>`;
      const meta=(m.id===s.ppal?`<span class="pl-tag">responsable</span> `:"")+(isT?"Tercero":"Asociado")+(aval?` · aval ${escH(aval.split(" ")[0])}`:"")+(nAy?` · 🤝 ${nAy} ${nAy===1?"ayuda":"ayudas"}`:"")+(pausa?" · ⏸ en pausa":"")+sale+(tot>0&&pend>0&&pend<tot?` · pagado ${fmtEur(_r2(tot-pend))} €`:"");
      h+=`<button class="pl-fila${isT?" terc":""}${saleTxt?" sale":""}" data-nombre="${escH(m.name)}" onclick="openFicha('${esc(m.id)}')">
        <span class="pl-txt"><span class="pl-nom">${escH(m.name)}${fund?" ⭐":""}</span><span class="pl-meta">${meta}</span>${saleTxt?`<span class="pl-sale">${saleTxt}</span>`:""}</span>
        ${est}<span class="pl-fl">›</span></button>`;
    });
    h+=`</div>`;
  });
  if(hist.length)h+=historialTercerosHTML(hist);
  return h;
}
// v46.88 · GE-10: «🗂️ Historial · terminaron sus ayudas» (plegado). Cada fila abre su ficha, que sigue entera. Solo calcula.
function historialTercerosHTML(hist){
  const mesTxt=i=>{ const {mes,anio}=_mesDeIdx(i); return (MONTHS_FULL[MONTHS.indexOf(mes)]||"").toLowerCase()+" "+anio; };
  const filas=hist.map(m=>{
    const ls=(m.closedLoans||[]).concat(m.loans||[]), pays=ls.flatMap(l=>(l.pays||[]).filter(p=>p.paid).map(p=>_idxMes(p.m,p.y)));
    const ult=pays.length?Math.max(...pays):null, caps=ls.map(l=>fmtEur(l.capital)+" €");
    const capsTxt=caps.length>1?caps.slice(0,-1).join(", ")+" y "+caps[caps.length-1]:caps.join("");
    const g=gruposCierre().find(x=>(x.miembros||[]).includes(m.id)), p=g&&DATA.members.find(x=>x.id===g.principalId), aval=avalistaNombre(m);
    const l1=(ult!=null?"Última cuota: "+mesTxt(ult):"Sin cuotas")+(ls.length?` · ${ls.length} ${ls.length===1?"ayuda":"ayudas"} (${capsTxt}), todo pagado`:"");
    const l2=[p?"Grupo de "+p.name.split(" ")[0]:"",aval?"aval: "+aval:""].filter(Boolean).join(" · ");
    return `<button class="pl-fila terc pl-hist-f" data-nombre="${escH(m.name)}" onclick="openFicha('${esc(m.id)}')">
      <span class="pl-txt"><span class="pl-nom">${escH(m.name)}</span><span class="pl-meta">Tercero · ${escH(l1)}</span>${l2?`<span class="pl-meta">${escH(l2)}</span>`:""}</span><span class="pl-fl">›</span></button>`; }).join("");
  return `<details class="pl-sec pl-hist" data-nombre="${escH(hist.map(m=>m.name).join(" | "))}"><summary class="pl-tit">🗂️ Historial · terminaron sus ayudas <span>· ${hist.length}</span></summary>
    ${filas}<div class="pl-hist-nota">Su ficha sigue entera. Si vuelve y le das otra ayuda, vuelve sola a su grupo y a la lista.</div></details>`;
}
// ── FICHA COMPLETA ASOCIADO ─────────────────────────────────────────────────
let _Y_LISTA=0; // v46.5: dónde estaba la lista al abrir una ficha
let _TAB_LISTA=null; // v46.13: pestaña desde la que se abrió la ficha (Inicio, Cobros, Más…) para volver a ella
function openFicha(mid){ _nhApuntarReciente(mid); if(!FICHA_ID){_Y_LISTA=window.scrollY||0;_TAB_LISTA=TAB;} FICHA_ID=mid;FICHA_TAB="resumen";TAB="asociados";render(); window.scrollTo(0,0); } // v45.23: se abre en «Resumen» · v46.5: arriba
function closeFicha(){FICHA_ID=null; if(_TAB_LISTA)TAB=_TAB_LISTA; _TAB_LISTA=null; render(); window.scrollTo(0,_Y_LISTA||0);}
function _fichaResumenHTMLbase(m){
  const rm=DATA.reportMonth,ry=DATA.reportYear;
  const isTerc=m.type==="tercero";
  const months=memberMonths(m);
  const d=desgloseDelMes(m);
  const md=getMesData(rm,ry);
  const MS=["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
  const MF=["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
  const allLoans=[...(m.loans||[])]; // solo ayudas ACTIVAS en la vista grupal
  const totalLoans=allLoans.length;

  let h=`<div class="card ${isTerc?"terc":""}">`;

  // Cabecera — nombre más grande
  h+=`<div class="card-head">
    <div>
      <div class="card-name" style="font-size:21px">${escH(window.NH_ES_APP_ASOCIADOS?nombreCorto(m):m.name)}</div>
      ${m.joinMonth?`<div class="member-info" style="font-size:13.5px"><span>📅 Miembro desde ${MF[MS.indexOf(m.joinMonth)]} ${m.joinYear}</span></div>`:`<div style="font-size:13.5px;color:var(--muted);margin-top:2px">${isTerc?"🤝 Tercero · Ref: "+escH(avalistaNombre(m)||"—"):""}</div>`}
    </div>
  </div>`;

  // Aporte mensual: NO se muestra arriba, va en la barra naranja del total

  // Ayudas con timeline visual
  if(allLoans.length===0){
    h+=`<div style="padding:14px 16px;text-align:center;color:var(--muted);font-size:14px">Sin ayudas activas</div>`;
  }
  allLoans.forEach((loan,li)=>{
    const activeIdx=activePayIndex(loan,rm,ry);
    h+=`<div class="loan"${li>0?' style="border-top:1px dashed #E8E0D8"':""}>`;
    h+=`<div class="loan-row"><div><div class="loan-lbl">Ayuda ${escH(loan.gMonth)} ${loan.gYear}</div><div class="loan-amt">${fmtEur(loan.capital)} €</div></div></div>`;
    h+=`<div class="timeline">`;
    loan.pays.forEach((p,pi)=>{
      const isActive=(pi===activeIdx);
      const st=(p.aplazada&&!p.paid)?"aplazada":p.paid?"paid":isActive?"due":"future";
      // En readonly: div, no botón
      h+=`<div class="cuota cuota-${st}${esUltimaCuota(loan,pi)?" cuota-ultima":""}"><div class="cuota-month">${p.m}</div><div class="cuota-val" style="white-space:nowrap">${fmtEur(cuotaDe(loan,pi))} €</div><div class="cuota-status">${p.aplazada&&!p.paid?"⏸ APLAZ.":p.paid?"PAGADA":isActive?"POR PAGAR":"—"}</div></div>`;
    });
    h+=`</div></div>`;
  });

  // Barra: aporte + cuotas del mes objetivo con su estado (pagado/pendiente).
  // Cada cuota ya viene filtrada al mes objetivo exacto (sin adelantar la siguiente).
  const rmO=d.mesObj, ryO=d.anioObj;
  const tot=totalDelMes(m,rm,ry); // Opción 1: total del MES DE REPORTE (aporte+cuotas)
  const okColor="#8CE0B0", pendColor="#FFD9A3";
  // Opción 1: líneas de detalle del MES DE REPORTE (coherentes con el total).
  const _dr=descuentoReferidoMes(m.id,rm,ry);
  const _descRef=_dr.descuento;
  const _baseR=aporteBrutoMes(m,rm,ry); // v45: aporte elegido ese mes
  const lineaAporte=!isTerc?`<div style="display:flex;justify-content:space-between;font-size:12px;color:rgba(255,255,255,.9);padding:3px 0"><span>Aporte</span><span style="font-weight:700;color:${tot.aportePagado?okColor:"#fff"}">${filaAporteValorHTML(m,rm,ry,tot.aportePagado)}</span></div>${aporteMostradoMes(m,rm,ry).base?`<div style="font-size:11px;color:rgba(255,255,255,.7);padding:0 0 3px">${AYUDA_ELIGE_APORTE}</div>`:""}`:"";
  const lineaExtra="";
  const lineaDesc=(!isTerc&&_descRef>0)?(aporteMostradoMes(m,rm,ry).abierto
    ?`<div onclick="DESP['${esc(m.id)}-refdescG']=!DESP['${esc(m.id)}-refdescG'];render()" style="cursor:pointer;font-size:11.5px;color:#F1D58A;padding:0 0 3px">🎁 Por referir te descontamos ${_descRef} € del aporte que elijas <span style="opacity:.7">${DESP[m.id+"-refdescG"]?"▲":"▼"}</span></div>`
    :`<div onclick="DESP['${esc(m.id)}-refdescG']=!DESP['${esc(m.id)}-refdescG'];render()" style="cursor:pointer;display:flex;justify-content:space-between;font-size:12px;color:#F1D58A;padding:3px 0"><span>🎁 Descuento por referir (${_dr.nReferidos}) <span style="opacity:.7">${DESP[m.id+"-refdescG"]?"▲":"▼"}</span></span><span style="font-weight:700">− ${_descRef} €</span></div>`)+referidosDesplegableHTML(m.id,rm,ry,m.id+"-refdescG"):"";
  const lineasCuotas=tot.cuotas.map(c=>{return `<div style="display:flex;justify-content:space-between;font-size:12px;color:rgba(255,255,255,.9);padding:3px 0"><span>${etiquetaCuotaHTML(c.idx+1,c.loan.n,rm,ry)}${c.aplazada?` <span style="color:#E8A04B">· aplazada</span>`:""}</span><span style="font-weight:700;color:${c.paid?okColor:"#fff"}">${fmtEur(c.inst)} € ${c.aplazada?"⏸️":c.paid?"✅":"⏳"}</span></div>`;}).join("");
  const hayLineas=lineaAporte||lineaExtra||lineaDesc||lineasCuotas;
  const _tbG=totalMesBloqueHTML(m,rm,ry,tot,isTerc,MF,MS);
  h+=`<div class="total-ban" style="flex-direction:column;align-items:stretch;gap:0">
    ${hayLineas?`<div style="${_tbG?"padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,.25);margin-bottom:8px":""}">${lineaAporte}${lineaExtra}${lineaDesc}${lineasCuotas}</div>`:""}
    ${_tbG}
  </div>`;

  h+=`</div>`;
  return h;
}

// Genera un desplegable claro. mid+key identifican el estado en DESP.
// titulo: texto principal; resumen: lo que se ve cerrado (ej. "3 ayudas · 3000€");
// contenido: HTML interno; abierto: bool
function dropFicha(mid,key,titulo,resumen,contenido,abierto){
  const tg=`DESP['${mid}-${key}']=!DESP['${mid}-${key}'];render()`;
  let h=`<button class="ft-drop ${abierto?"abierto":""}" onclick="${tg}">
    <span class="ft-drop-info">
      <span class="ft-drop-titulo">${titulo}</span>
    </span>
    <span class="ft-drop-chevron">›</span>
  </button>`;
  if(abierto) h+=`<div class="ft-drop-body">${contenido}</div>`;
  return h;
}
// Etiqueta con sello dorado para las listas del mes (ficha, reporte grupal, cierre).
function etiquetaCuotaHTML(num,total,rm,ry){
  if(total>1&&num>=total)return `<span class="ult-chip">🏁 Última cuota</span> ${escH(rm)} ${ry}`;
  if(total<=1)return `Cuota única · ${escH(rm)} ${ry}`;
  return `Cuota ${escH(rm)} ${ry} · ${num}/${total}`;
}
function etiquetaCuota(num,total){
  if(total<=1)return "Cuota única";
  if(num>=total)return "Última cuota";
  return `Cuota ${num}/${total}`;
}
function _salidaDetalle(x){ return x.clase==="pos"?(x.tipo==="fin"?`sin decidir: si termina, ${fmtEur(x.importe)} €; si amplía y retira, ${fmtEur(x.retira)} €`:"sin decidir"):""; }
// v46.94 (FO-4, SA-5, AT-4): «Pagos previstos» en dos partes; las salidas del fondo se pagan del 5 al 10 y cada aporte temporal en su mes de devolución
function _pagosPartes(S){ return [["Salidas del fondo",S.lista.filter(x=>x.tipo!=="temporal")],["Devoluciones de aportes temporales",S.lista.filter(x=>x.tipo==="temporal")]].filter(p=>p[1].length); }
function _pagoCuando(x){ return x.tipo==="temporal"?`en ${_txtIdx(x.pagoIdx)}`:`del 5 al 10 de ${_txtIdx(x.pagoIdx)}`; }
function salidasPrevistasDocHTML(rm,ry){
  const S=salidasPrevistas(rm,ry); if(!S.lista.length)return "";
  return `<h4 style="margin:8px 0 3px">💸 Pagos previstos (${MONTHS_FULL[MONTHS.indexOf(rm)].toLowerCase()} y el mes siguiente)</h4>
  <table class="doc-t doc-mini"><tbody>${_pagosPartes(S).map(([tit,arr])=>`<tr class="doc-subt"><td colspan="4">${tit}</td></tr>`+arr.map(x=>`<tr><td>${escH(x.m.name)} — ${x.txt}${x.clase==="pos"?` <span class="doc-sub">(${_salidaDetalle(x)})</span>`:""}</td><td>${_pagoCuando(x)}</td><td class="n">${x.clase==="pos"?"posible ":""}${_eur(x.importe)}</td><td class="c"><span class="doc-check"></span></td></tr>`).join("")).join("")}
  <tr class="doc-subt"><td colspan="2">Total comprometido${S.posible?` <span class="doc-sub">(posible además: ${_eur(S.posible)})</span>`:""}</td><td class="n">${_eur(S.comprometido)}</td><td></td></tr></tbody></table>`;
}
function salidasPrevistasHTML(rm,ry){
  const S=salidasPrevistas(rm,ry); if(!S.lista.length)return "";
  const k="salidas-prev", ab=!!DESP[k];
  let h=`<div class="mes-card ini-plegable" style="border:1px solid #E7B9A8;background:#FFF6F2">
    <button onclick="DESP['${k}']=!DESP['${k}'];render()" aria-expanded="${ab?"true":"false"}" style="width:100%;background:none;border:none;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;padding:0;text-align:left">
      <span class="mes-title" style="margin:0;color:#7A2E18">💸 Pagos previstos — ${fmtEur(S.comprometido)} €${S.posible?` <span style="font-weight:600;font-size:13px;color:#9A5A44">(+ ${fmtEur(S.posible)} € posibles)</span>`:""}</span>
      <span class="mg-acc-fl${ab?" ab":""}" aria-hidden="true"></span>
    </button>`;
  if(ab){
    h+=`<div style="margin-top:10px">`+_pagosPartes(S).map(([tit,arr],i)=>`<div style="font-size:12.5px;font-weight:800;color:#7A2E18;text-transform:uppercase;letter-spacing:.03em;padding:${i?14:4}px 0 6px">${tit}</div>`+arr.map(x=>`<div style="padding:9px 0;border-top:1px solid #F3D9CE;font-size:13.5px;line-height:1.45;color:#3B2A22;display:flex;justify-content:space-between;gap:10px">
      <span><b style="cursor:pointer;color:var(--dark)" onclick="openFicha('${esc(x.m.id)}')">${escH(x.m.name)}</b><br>${x.tipo==="temporal"?`Se devuelve ${_pagoCuando(x)}`:`${x.txt} · ${_pagoCuando(x)}`}${x.clase==="pos"?`<br><span style="color:#9A5A44">${_salidaDetalle(x)}</span>`:""}</span>
      <b style="white-space:nowrap;color:${x.clase==="pos"?"#9A5A44":"#A63A20"}">${x.clase==="pos"?"¿":""}${fmtEur(x.importe)} €${x.clase==="pos"?"?":""}</b></div>`).join("")).join("")+
      `<div style="padding:9px 0;border-top:1.5px solid #E7B9A8;font-size:14px;font-weight:800;color:#7A2E18;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>Total comprometido</span><b style="white-space:nowrap;margin-left:auto">${fmtEur(S.comprometido)} €</b></div>`+
      `<div style="font-size:12px;color:#7A5A4A;margin-top:8px;line-height:1.4">Antes de aprobar ayudas nuevas, lo que entra estos dos meses debe cubrir lo comprometido (Maestro FO-4). La reserva es solo un dato informativo.</div></div>`;
  }
  return h+`</div>`;
}
function avisosPermanenciaHTML(rm,ry){
  const av=avisosPermanencia(rm,ry); if(!av.length)return "";
  const k="avisos-perm", ab=!!DESP[k];
  let h=`<div class="mes-card ini-plegable" style="border:1px solid #E3C766;background:#FFFBEF">
    <button onclick="DESP['${k}']=!DESP['${k}'];render()" aria-expanded="${ab?"true":"false"}" style="width:100%;background:none;border:none;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;padding:0;text-align:left">
      <span class="mes-title" style="margin:0;color:#6B5310">⏰ Permanencias — ${av.length} aviso${av.length>1?"s":""} este mes</span>
      <span class="mg-acc-fl${ab?" ab":""}" aria-hidden="true"></span>
    </button>`;
  if(ab){
    const nFin=av.filter(a=>a.tipo==="fin").length; // v46.6: la explicación una vez; por persona, solo sus datos
    const txtAv=a=>a.tipo==="fin"&&nFin>1?`Termina en ${_txtIdx(a.fin)} · beneficio acumulado hoy ${fmtEur(beneficioGuardado(a.m))} € · si termina, cobra en ${_txtIdx(a.fin+1)}.`:a.txt;
    h+=`<div style="margin-top:10px">`+(nFin>1?`<div style="font-size:12.5px;color:#6B5310;margin-bottom:6px;line-height:1.4">Acordad con cada uno si amplía (puede retirar su beneficio acumulado) o termina.</div>`:"")+av.map(a=>`<div style="padding:9px 0;border-top:1px solid #F0E3B8;font-size:13.5px;line-height:1.45;color:#3B3320">
      <b style="cursor:pointer;color:var(--dark)" onclick="openFicha('${esc(a.m.id)}')">${escH(a.m.name)}</b>${a.tipo==="pasada"?' <span style="color:#A63A20;font-weight:700">· pendiente</span>':""}<br>${txtAv(a)}${avisoBotonesHTML(a)}</div>`).join("")+`<div style="text-align:right;margin-top:8px"><button onclick="irPermanencias()" style="background:none;border:none;color:#2D6A4F;font-size:13px;font-weight:700;text-decoration:underline;cursor:pointer;padding:4px 0">Ver todas las permanencias →</button></div></div>`;
  }
  return h+`</div>`;
}
// v46.37 (Maestro v18.62 · PE-5): aviso por WhatsApp a quien termina, ampliación sola con dos toques y mes de vuelta atrás.
function avisarFinPermanencia(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m)return; const de=m.ciclo, a=permSiguiente(de); if(!a)return;
  const fin=_finCon(m,de), mes=i=>MONTHS_FULL[((i%12)+12)%12].toLowerCase(), nom=String(m.name||"").trim().split(/\s+/)[0]||"";
  const antes=de===12?REGLAS.BENEFICIO_ANIO1:REGLAS.BENEFICIO_ANIO2, ahora=de===12?REGLAS.BENEFICIO_ANIO2:REGLAS.BENEFICIO_ANIO3;
  const txt=`Hola ${nom} 👋 En ${mes(fin)} terminas tus ${de} meses en Nuevos Horizontes. Tienes dos opciones:\n\n1. Seguir: pasas a ${a} meses. Desde ${mes(fin+1)}, cada 50 € que aportes ganan ${ahora} € en vez de ${antes} €. ${de===12?"Tu beneficio de este año":"Tu beneficio acumulado"} lo puedes cobrar o dejarlo guardado.\n\n2. Terminar: recibes tus aportes y tu beneficio entre el 5 y el 10 de ${mes(fin+1)}.\n\nSi no me dices nada antes de que acabe ${mes(fin)}, sigues automáticamente a ${a} meses. Y si en ${mes(fin+1)} cambias de idea, me avisas ese mismo mes y terminas sin perder nada.`;
  window.open("https://wa.me/"+(_telWA(m.phone||"")||"")+"?text="+encodeURIComponent(txt),"_blank");
}
function ampliarSola(mid){
  const m=DATA.members.find(x=>x.id===mid); if(!m)return; const de=m.ciclo, a=permSiguiente(de); if(!a)return;
  const k="amp-"+mid;
  if(!DESP[k]){ DESP[k]=true; render(); setTimeout(()=>{ if(DESP[k]){ delete DESP[k]; render(); } },4000); return; } // dos toques (sin confirm nativo)
  delete DESP[k];
  m.ampliaSola={de,a,finIdx:_finCon(m,de),fecha:new Date().toISOString().slice(0,10)};
  m.ciclo=a;
  save(); toast("Permanencia ampliada a "+a+" meses ✓ (PE-5)"); render();
}
// Mes de vuelta atrás: se deshace la ampliación y se abre la salida como al final de su permanencia (conserva todo el beneficio).
function terminarVueltaAtras(mid){
  const m=DATA.members.find(x=>x.id===mid), s=m&&m.ampliaSola; if(!s)return;
  const sig=_mesDeIdx(s.finIdx+1), key=sig.anio+"-"+String(MONTHS.indexOf(sig.mes)+1).padStart(2,"0"), md=DATA.monthlyData&&DATA.monthlyData[key];
  const ult=(md&&md.aportes&&md.aportes[m.id]===true)?s.finIdx+1:s.finIdx; // si ya aportó el mes ampliado, ese aporte también se le devuelve
  m.ciclo=s.de; delete m.ampliaSola; save(); render();
  openModal('baja',{mid:m.id,bajaUltimoIdx:ult});
}
// v45.1: decisión directa desde el aviso (ampliar, terminar o retirar el beneficio)
function avisoBotonesHTML(a){
  const st="flex:1;padding:9px 6px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;";
  // v46.37 (PE-5)
  if(a.tipo==="vuelta")return `<div style="display:flex;gap:6px;margin-top:7px"><button onclick="terminarVueltaAtras('${esc(a.m.id)}')" style="${st}border:1.5px solid #C0492C;background:#fff;color:#A63A20">↩ Dice que termina</button></div>`;
  if(a.tipo==="pasada"&&permSiguiente(a.m.ciclo))return `<div style="display:flex;gap:6px;margin-top:7px">
    <button onclick="ampliarSola('${esc(a.m.id)}')" style="${st}border:1.5px solid #1B4332;background:${DESP["amp-"+a.m.id]?"#1B4332":"#2D6A4F"};color:#fff">${DESP["amp-"+a.m.id]?"¿Seguro? Toca otra vez":"✓ Ampliar a "+permSiguiente(a.m.ciclo)+" meses"}</button>
    <button onclick="openModal('baja',{mid:'${esc(a.m.id)}',bajaUltimoIdx:${a.fin}})" style="${st}border:1.5px solid #C0492C;background:#fff;color:#A63A20">🏁 Termina</button></div>`;
  const avisar=a.tipo==="fin"&&permSiguiente(a.m.ciclo)?`<button onclick="avisarFinPermanencia('${esc(a.m.id)}')" style="${st}border:1.5px solid #15803D;background:#15803D;color:#fff">💬 Avisar</button>`:"";
  if(a.tipo==="pausa")return `<div style="display:flex;gap:6px;margin-top:7px">
    <button onclick="pausaVuelve('${esc(a.m.id)}')" style="${st}border:1.5px solid #2D6A4F;background:#fff;color:#1B4332">✓ Vuelve</button>
    <button onclick="salidaDesdePausa('${esc(a.m.id)}')" style="${st}border:1.5px solid #C0492C;background:#fff;color:#A63A20">🏁 No vuelve</button></div>`; // v45.33
  if(a.tipo==="aniv"){
    const r=retiradasDe(a.m).find(x=>x.finIdx===a.fin);
    if(r)return `<div style="margin-top:6px;font-size:12.5px;color:#1B7A3D;font-weight:700">✓ Retirada anotada: ${fmtEur(importeRetirada(a.m,r))} € · se paga en ${_txtIdx(a.fin+1)}</div>`;
    return `<div style="display:flex;gap:6px;margin-top:7px"><button onclick="openModal('retirada',{mid:'${esc(a.m.id)}',finIdx:${a.fin}})" style="${st}border:1.5px solid #2D6A4F;background:#2D6A4F;color:#fff">💶 Retira su beneficio</button></div>`;
  }
  return `<div style="display:flex;gap:6px;margin-top:7px">
    ${avisar}<button onclick="openModal('ciclo',{mid:'${esc(a.m.id)}'})" style="${st}border:1.5px solid #2D6A4F;background:#fff;color:#1B4332">🔁 Amplía</button>
    <button onclick="openModal('baja',{mid:'${esc(a.m.id)}',bajaUltimoIdx:${a.fin}})" style="${st}border:1.5px solid #C0492C;background:#fff;color:#A63A20">🏁 Termina</button></div>`;
}
function avisoSubidaNivelHTML(m,rm,ry){
  const s=subidaNivelReciente(m,rm,ry);
  if(!s)return "";
  const clave=m.id+"-nivelaviso";
  const abierto=!!DESP[clave];
  const nombre=escH((m.name||"").trim().split(/\s+/)[0]||"");
  let h=`<button onclick="DESP['${esc(clave)}']=!DESP['${esc(clave)}'];render()" style="width:100%;display:flex;align-items:center;gap:12px;text-align:left;cursor:pointer;margin:0 0 12px;padding:13px 15px;border-radius:16px;border:1.5px solid #E3C766;background:linear-gradient(135deg,#FFF8E1,#FBEFC7);box-shadow:0 2px 8px rgba(201,162,39,.18)">
    <span class="ic-badge">📈</span>
    <span style="flex:1;min-width:0">
      <span style="display:block;font-size:15px;font-weight:800;color:#6B5310">¡Empiezas tu ${s.nivel===3?"3.er":"2.º"} año de permanencia!</span>
      <span style="display:block;font-size:12.5px;color:#8A6D1C;margin-top:2px">Cada 50 € ganan ${s.ahora} € en lugar de ${s.antes} € · ${abierto?"toca para cerrar":"toca para leer"}</span>
    </span>
    <span style="font-size:20px;color:#B08A1E;transform:rotate(${abierto?90:0}deg)">›</span>
  </button>`;
  if(abierto){
    h+=`<div style="margin:-4px 0 14px;padding:16px 18px;border-radius:16px;background:#fff;border:1px solid #EAD9A0;box-shadow:0 2px 10px rgba(0,0,0,.05);font-size:14px;line-height:1.55;color:#2E3B33">
      <div style="font-size:16px;font-weight:800;color:#1B4332;margin-bottom:8px">Enhorabuena, ${nombre} 👏</div>
      <p style="margin:0 0 10px">Has cumplido <b>${s.meses} meses de permanencia</b> en Nuevos Horizontes y empiezas tu <b>${s.nivel===3?"tercer":"segundo"} año</b>.</p>
      <p style="margin:0 0 10px">Desde <b>${s.mesNombre} de ${s.anio}</b>, por cada 50 € que aportes ganas <b>${s.ahora} €</b> en lugar de <b>${s.antes} €</b>. Se suma cada mes a tu beneficio acumulado, que puedes consultar en la pestaña <b>Beneficios</b>.</p>
      <p style="margin:0 0 12px">Gracias por tu constancia y tu confianza: cada aportación hace más fuerte el apoyo entre todos los asociados.</p>
      <div style="font-size:12.5px;color:#6B7A70;font-weight:700">— Coordinación de Nuevos Horizontes</div>
    </div>`;
  }
  return h;
}

// v45.2 (Maestro v18.4 · GE-1, SA-6, SA-10): en la ficha (y en el enlace del asociado) se ve quién
// es su aval y de quién es aval él. Sin importes: solo si esa persona tiene una ayuda en curso.
function avalFichaHTML(m){
  if(!m||m.type!=="asociado"||!m.joinMonth)return "";
  const vp=vistaPersonal(); let h="";
  const a=avalDe(m);
  if(a&&!a.fundador)h+=`<div class="ft-row"><span class="ft-lbl">${vp?"Tu aval":"Aval"}</span><span class="ft-val">${escH(a.m?a.m.name:a.nombre)}</span></div>`;
  const activa=o=>(o.loans||[]).some(l=>(l.pays||[]).some(p=>!p.paid));
  const avalados=DATA.members.filter(o=>o.type==="asociado"&&!o.baja&&o.id!==m.id&&((avalDe(o)||{}).m===m))
    .sort((x,y)=>x.name.localeCompare(y.name));
  if(avalados.length){
    h+=`<div class="ft-row" style="border-bottom:none"><span class="ft-lbl"><b>${vp?"Eres aval de":"Es aval de"}</b></span><span class="ft-val">${avalados.length}</span></div>`;
    avalados.forEach(o=>{ h+=`<div class="ft-row"><span class="ft-lbl">${escH(o.name)}</span><span class="ft-val" style="font-size:12.5px;color:#94571A">${activa(o)?"ayuda en curso":""}</span></div>`; });
  }
  return h;
}
function fichaHTML(m,readonly=false){ return readonly?_fichaHTMLpersonal(m,true):_fichaHTMLbase(m,false); }
function _fichaHTMLbase(m,readonly=false){
  const rm=DATA.reportMonth,ry=DATA.reportYear;
  const months=memberMonths(m);
  const lv=memberLevel(m);
  const benAcum=memberBenefitAccum(m);
  const d=desgloseDelMes(m); // d.apNeto se usa más abajo en "Estado del aporte"
  // Mes de referencia de TODA la ficha: el mes DEL SISTEMA (rm/ry), no el objetivo.
  // Es deliberado: fichaHTML es lo que ven los asociados (enlace ?socio=, ?yo=, y
  // "Mi reporte" en ?grupo=), y debe coincidir SIEMPRE con fichaResumenHTML (el
  // reporte grupal que reciben por WhatsApp) — que también usa el mes del sistema para
  // que el total del grupo sea "el mismo mes para todos". Si aquí usáramos el mes
  // objetivo, un asociado podría leer "Agosto" en su enlace y "Julio" en el reporte
  // grupal del mismo día. Solo cardHTML (la tarjeta de la lista de Asociados, vista
  // interna de Ángel) usa el mes objetivo — y ahí no hay riesgo porque nadie más la ve.
  const tot=totalDelMes(m,rm,ry);
  const isTerc=m.type==="tercero";
  const md=getMesData(rm,ry);
  const MS=["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
  const MF=["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
  const mid=m.id;
  const isOpen=(k)=>!!(DESP[mid+"-"+k]);
  const tog=(k)=>`DESP['${mid}-${k}']=!DESP['${mid}-${k}'];render()`;

  // v47.04 · NH 48 bloque 1: «← Personas · nombre» en una barra fija arriba (se ve aunque bajes); «Ver como lo ve», debajo
  let h=readonly?"":barraVolverHTML("nhVolver()",escH(nhVolverTxt()),escH(nombreCorto(m)))+`<div class="nh-bv-extra"><button class="btn-back" style="width:auto;min-width:0;min-height:48px;color:#3D4080" onclick="verAppDe('${esc(m.id)}')">👁️ Ver como lo ve</button></div>`;

  /* ────────────────────────────────────────────────
     1. TARJETA DE IDENTIDAD
  ──────────────────────────────────────────────── */
  const initials=m.name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase();
  const esFundadorF=(!isTerc&&m.joinMonth==="Ago"&&m.joinYear===2025);
  h+=`<div class="fid-card"${esFundadorF?' style="border-left:3px solid #C9A227"':""}>
    <div class="fid-top">
      <div class="fid-avatar">${initials}</div>
      <div>
        <div class="fid-name">${escH(m.name)}</div>
        ${esFundadorF?`<span style="display:inline-block;margin:3px 0 1px;font-size:11px;font-weight:700;color:#9A7B1A;background:#FBF3DC;border:1px solid #EAD9A0;border-radius:20px;padding:2px 10px;letter-spacing:.3px">⭐ Fundador</span>`:""}
        <div class="fid-since">${isTerc?"Persona avalada · Ref: "+escH(avalistaNombre(m)||"—"):"Asociado desde "+escH(MF[MS.indexOf(m.joinMonth)]||m.joinMonth||"")+" "+(m.joinYear||"")}</div>
      </div>
    </div>`;
  if(isTerc){
    h+=`<div class="fid-pills"><span class="fpill fpill-b">Tercero avalado</span></div>`;
  }
  h+=`</div>`;
  h+=avisoSubidaNivelHTML(m,rm,ry); // v44.17: aviso de subida de nivel (mes de la subida y el siguiente)
  if(!readonly&&m.baja)h+=salidaAdminFichaHTML(m); // v45.47: la salida pedida se ve arriba en su ficha
  const _salido=!readonly&&!!m.baja&&!cuentaComoActivo(m,getMesKey(rm,ry)); // v45.47: ya no aporta ni paga cuotas
  if(!_salido){

  /* ────────────────────────────────────────────────
     2. LO QUE DEBES PAGAR ESTE MES
     Mes de referencia: rm/ry (el del sistema) — el mismo que usa el bloque 3
     "Estado del aporte" y fichaResumenHTML (reporte grupal). Deliberado, ver
     comentario junto a "const tot=" más arriba.
  ──────────────────────────────────────────────── */
  const mesLabel=MF[MS.indexOf(rm)]+" "+ry;
  const _dr2=descuentoReferidoMes(m.id,rm,ry);
  const _base2=aporteBrutoMes(m,rm,ry); // v45: aporte elegido ese mes
  h+=`<div class="desg-card">
    <div class="desg-titulo">📋 Corresponde este mes</div><div class="desg-mes">${mesLabel}</div>`;

  if(!isTerc&&enPausaMes(m,rm,ry)){ // v45.33
    h+=`<div class="desg-fila"><span class="desg-lbl">Aporte</span><span class="desg-val ok">⏸ En pausa</span></div>`;
  } else if(!isTerc){
    h+=`<div class="desg-fila">
      <span class="desg-lbl">${vistaPersonal()?"Aporte":`Aporte de ${escH(MF[MS.indexOf(rm)].toLowerCase())}`}</span>
      <span class="desg-val ${tot.aportePagado?"ok":"pend"}">${filaAporteValorHTML(m,rm,ry,tot.aportePagado)}</span>
    </div>`;
    if(aporteMostradoMes(m,rm,ry).base)h+=`<div style="font-size:12.5px;color:rgba(255,255,255,.75);margin:-2px 0 6px">${AYUDA_ELIGE_APORTE}</div>`;
    if(_dr2.descuento>0){
      const _kRef=mid+"-refdesc"; // v44.17: toca la línea para ver a quién refirió
      h+=aporteMostradoMes(m,rm,ry).abierto
        ?`<div onclick="DESP['${esc(_kRef)}']=!DESP['${esc(_kRef)}'];render()" style="cursor:pointer;font-size:12.5px;color:#F1D58A;margin:0 0 8px">🎁 Por referir te descontamos ${_dr2.descuento} € del aporte que elijas <span style="font-size:11px;opacity:.75">${DESP[_kRef]?"▲ ocultar":"▼ ver quién"}</span></div>`
        :`<div class="desg-fila" onclick="DESP['${esc(_kRef)}']=!DESP['${esc(_kRef)}'];render()" style="cursor:pointer">
      <span class="desg-lbl">− Descuento por referidos (${_dr2.nReferidos} × 10 €) <span style="font-size:11px;opacity:.7">${DESP[_kRef]?"▲ ocultar":"▼ ver quién"}</span></span>
      <span class="desg-val desc">−${_dr2.descuento} €</span>
    </div>`;
      h+=referidosDesplegableHTML(m.id,rm,ry,_kRef);
    }
  }
  tot.cuotas.forEach(c=>{
    h+=`<div class="desg-fila">
      <span class="desg-lbl">${etiquetaCuotaHTML(c.idx+1,c.loan.n,rm,ry)}${c.aplazada?` · aplazada`:""}</span>
      <span class="desg-val ${c.paid?"ok":"pend"}">${fmtEur(c.inst)} € ${c.aplazada?"⏸️":c.paid?"✅":"⏳"}</span>
    </div>`;
  });
  if(isTerc&&tot.cuotas.length===0){
    h+=`<div style="color:rgba(255,255,255,.55);font-size:13px;padding:8px 0">Sin cuotas este mes</div>`;
  }
  { const _tb=totalMesBloqueHTML(m,rm,ry,tot,isTerc,MF,MS);
    h+=(_tb?`<div class="desg-separador"></div>${_tb}`:"")+`</div>`; }
  } // v45.47: fin de «Corresponde este mes» (no se muestra a quien ya ha salido)

  /* 3. (v44.16) Aquí estaba el bloque "Estado del aporte" con un botón para marcar el
     aporte. Se quitó entero: el aporte se marca en el Cierre mensual y el estado ya se ve
     arriba, en "Lo que corresponde pagar" (Total del mes: Al día / Falta …). */

  /* ════════════════════════════════════════════════
     DETALLE DEL ASOCIADO — PESTAÑAS
     Resumen · Beneficios · Ayudas · Aportes
     ("Lo que corresponde pagar" ya se mostró arriba, fuera de pestañas)
  ════════════════════════════════════════════════ */
  const totalExtras=0; // v45: el aporte de cada mes ya incluye lo que puso de más o de menos
  const hist=[...(m.history||[])].sort((a,b)=>b.gYear-a.gYear||(MS.indexOf(b.gMonth)-MS.indexOf(a.gMonth)));
  const totalAyudasRec=hist.reduce((s,x)=>s+x.capital,0);
  const aporteBase=aporteBaseDe(m);                  // v45: aporte habitual
  const cuotasPagadas=aportesPagadosCount(m);
  const totalMensuales=totalAportadoMiembro(m);      // suma del aporte de cada mes pagado
  const totalAportado=totalMensuales;                // se devuelve todo (AP-5)
  const puntuales=(DATA.aportesPuntuales&&DATA.aportesPuntuales[m.id])||[];

  // Beneficios por permanencia (cálculo mes a mes)
  let acumBen=0; const benRows=[];
  if(!isTerc&&m.joinMonth){
    const ji=MS.indexOf(m.joinMonth),jy=m.joinYear;
    const ri2=MS.indexOf(rm),ry2=ry;
    let cm=(ji+1)%12, cy=jy+(ji+1>=12?1:0);
    while(cy<ry2||(cy===ry2&&cm<=ri2)){
      const key=cy+"-"+String(cm+1).padStart(2,"0");
      const dg=beneficioMiembroDesglose(m,key);
      const bn=dg.total;
      acumBen=Math.round((acumBen+bn)*100)/100;
      benRows.push({mes:MS[cm],anio:cy,bn,acum:acumBen,base:dg.base,extra:dg.extra,tieneExtra:dg.tieneExtra,bloques:dg.bloques,v18:dg.keyAporte>=V18_APORTES_DESDE,aportado:aporteBrutoKey(m,dg.keyAporte)});
      cm++; if(cm>=12){cm=0;cy++;}
    }
  }
  // v45.1: beneficio ya retirado sin salir (PE-5, PE-7)
  const retiradoF=isTerc?0:beneficioRetirado(m);
  const _rPend=isTerc?[]:retiradasDe(m).filter(r=>!r.pagada);
  const retPendF=_rPend.length?"se paga del 5 al 10 de "+_txtIdx(pagoRetiradaIdx(_rPend[0])):"";
  const mesKeyBen=ry+"-"+String(MS.indexOf(rm)+1).padStart(2,"0");
  const benMes=(!isTerc&&m.joinMonth)?beneficioMiembroMes(m,mesKeyBen):0;

  // Barra de pestañas (terceros no tienen Beneficios ni Aportes)
  const tabs=isTerc
    ? [["resumen","Resumen"],["ayudas","Ayudas"]]
    : [["resumen","Resumen"],["aportes","Aportes"],["ayudas","Ayudas"],["beneficios","Beneficios"]].concat(avalFichaHTML(m)?[["aval","Aval"]]:[]); // v45.2 · v45.23: Resumen primero
  // Si la pestaña activa no aplica a este miembro, ir a la primera disponible
  if(!tabs.some(t=>t[0]===FICHA_TAB))FICHA_TAB=tabs[0][0];
  h+=`<div class="ft-tabs${tabs.length>=5?" t5":""}">`;
  tabs.forEach(([id,lbl])=>{
    h+=`<button class="ft-tab ${FICHA_TAB===id?"active":""}" onclick="FICHA_TAB='${id}';render()">${lbl}</button>`;
  });
  h+=`</div>`;

  /* ── PESTAÑA RESUMEN ── */
  if(FICHA_TAB==="resumen"){
    h+=`<div class="ft-card">
      <div class="ft-card-title">📊 Resumen general</div>`;
    if(!isTerc){
      // Bloque 1: información del asociado (fondo gris muy sutil)
      h+=`<div style="background:#F7F5F0;border-radius:10px;padding:2px 12px;margin-bottom:10px">
        ${vistaPersonal()?`<div class="ft-row"><span class="ft-lbl">Mes de ingreso</span><span class="ft-val">${escH(MF[MS.indexOf(m.joinMonth)]||"")} ${m.joinYear||""}</span></div>`:""}
        <div class="ft-row"><span class="ft-lbl">Meses activo</span><span class="ft-val">${months} ${months===1?"mes":"meses"}</span></div>
        <div class="ft-row"><span class="ft-lbl">Permanencia</span><span class="ft-val">${m.ciclo===0?"Indefinida":m.ciclo!=null?m.ciclo+" meses":"⛔ sin guardar"}${finPermanenciaIdx(m)!=null?`<span style="display:block;font-size:11.5px;font-weight:600;color:var(--muted)">hasta ${_txtIdx(finPermanenciaIdx(m))}</span>`:""}</span></div>
        <div class="ft-row" style="border-bottom:none"><span class="ft-lbl">${vistaPersonal()?"Aporte mínimo al mes":"Aporte habitual"}</span><span class="ft-val">${vistaPersonal()?APORTE_MINIMO:aporteBase} €</span></div>
      </div>`;
      // Bloque 2: lo que se lleva (datos económicos, sin fondo)
      // v46.93: con salida v18 sin pagar, lo que recibe por su salida (cifras guardadas en la baja, salidaResumenDatos)
      const _sal=(m.baja&&m.baja.v18&&!m.baja.pagada)?salidaResumenDatos(m):null;
      if(_sal){ const _vp=vistaPersonal(), _e=v=>fmtEur(Math.abs(v))+" €", _dim=t=>` <span style="font-size:11.5px;color:var(--muted)">(${t})</span>`;
      h+=`<div class="ft-row"><span class="ft-lbl">${_vp?"Aportes que se te devuelven":"Aportes que se le devuelven"}</span><span class="ft-val">${_e(_sal.aportes)}</span></div>
      <div class="ft-row"><span class="ft-lbl">${_vp?"Beneficio que conservas":"Beneficio que conserva"}</span><span class="ft-val" style="color:#2D6A4F">+ ${_e(_sal.ben)}</span></div>
      ${_sal.ayuda>0?`<div class="ft-row"><span class="ft-lbl">Ayuda pendiente descontada</span><span class="ft-val" style="color:#B04A2C">− ${_e(_sal.ayuda)}</span></div>`:""}
      ${_sal.total>=0?`<div class="ft-row ft-total"><span class="ft-lbl">${_vp?"Recibes por tu salida":"Recibe por su salida"}${_sal.total>0?_dim("del 5 al 10 de "+_sal.pagoTxt):""}</span><span class="ft-val" style="color:#1B4332">${_e(_sal.total)}</span></div>`
        :`<div class="ft-row ft-total"><span class="ft-lbl">${_vp?"Lo que tienes en el fondo no llega para pagar tu ayuda entera":"Lo que tiene en el fondo no llega para pagar su ayuda entera"}</span><span class="ft-val" style="color:#B04A2C">faltan ${_e(_sal.total)}</span></div>`}`;
      } else
      h+=`<div class="ft-row"><span class="ft-lbl">Total aportado al fondo</span><span class="ft-val">${fmtEur(totalAportado)} €</span></div>
      <div class="ft-row"><span class="ft-lbl">${(typeof NHA==="undefined"&&retiradoF>0)?"Beneficio generado":"Beneficios acumulados"}</span><span class="ft-val" style="color:#2D6A4F">+ ${fmtEur(acumBen)} €</span></div>
      ${retiradoF>0?`<div class="ft-row"><span class="ft-lbl">Beneficio ya retirado${retPendF?` <span style="font-size:11.5px;color:var(--muted)">(${retPendF})</span>`:""}</span><span class="ft-val" style="color:#B08D3E">− ${fmtEur(retiradoF)} €</span></div>`:""}
      <div class="ft-row ft-total"><span class="ft-lbl">Llevas acumulado hasta ahora</span><span class="ft-val" style="color:#1B4332">${fmtEur(_r2(totalAportado+Math.max(0,acumBen-retiradoF)))} €</span></div>`;
    } else {
      h+=`<div class="ft-row"><span class="ft-lbl">Tipo</span><span class="ft-val">Tercero avalado</span></div>
      <div class="ft-row"><span class="ft-lbl">Avalista</span><span class="ft-val">${escH(avalistaNombre(m)||"—")}</span></div>`;
      const activasN=(m.loans||[]).length, cerradasN=(m.closedLoans||[]).length;
      h+=`<div class="ft-row"><span class="ft-lbl">Ayudas</span><span class="ft-val">${activasN} activa${activasN!==1?"s":""} · ${cerradasN} cerrada${cerradasN!==1?"s":""}</span></div>`;
    }
    h+=`</div>`;
  }

  /* ── PESTAÑA AVAL (v45.2 · Maestro GE-1) ── */
  if(FICHA_TAB==="aval"&&!isTerc){
    h+=`<div class="ft-card"><div class="ft-card-title">🤝 Aval</div>${avalFichaHTML(m)}</div>`;
  }

  /* ── PESTAÑA BENEFICIOS ── */
  if(FICHA_TAB==="beneficios" && !isTerc && m.joinMonth){
    const cicloTxt=m.ciclo===0?"indefinida":m.ciclo!=null?`de ${m.ciclo} meses`:"(sin guardar)";
    h+=`<div class="ft-card">
      <div class="ft-card-title">${(typeof NHA!=="undefined")?"🎁 Tu beneficio · permanencia":"🎁 Permanencia"} ${cicloTxt}</div>
      <div class="ft-hero">
        <div class="ft-hero-lbl">${(typeof NHA!=="undefined"||retiradoF>0)?"Beneficio acumulado":"Total acumulado"}</div>
        <div class="ft-hero-val">${retiradoF>0?fmtEur(Math.max(0,_r2(acumBen-retiradoF))):fmtEur(acumBen)} €</div>
        ${retiradoF>0?`<div style="font-size:12.5px;opacity:.85;margin-top:4px">Generado ${fmtEur(acumBen)} € · retirado ${fmtEur(retiradoF)} €${retPendF?" ("+retPendF+")":""}</div>`:""}
      </div>
    </div>`;
    // Historial mes a mes (desplegable)
    if(benRows.length>0){
      let cont="";
      benRows.slice().reverse().forEach(r=>{
        const etqExtra = (r.v18&&r.bloques===0)
          ? ((typeof NHA!=="undefined")?`<div style="font-size:12px;color:#5A5550;margin-top:2px">sin aporte el mes anterior</div>`:`<div style="font-size:12px;color:#A63A20;margin-top:2px">el mes anterior no hubo aporte pagado</div>`) // v47.23: en la app de asociados, en gris
          : r.tieneExtra
          ? `<div style="font-size:12px;color:#B08D3E;margin-top:2px">${r.v18?((typeof NHA!=="undefined")?`por tu aporte de ${r.aportado} € del mes anterior`:`por ${r.aportado} € aportados (${r.bloques} × 50 €)`):`incluye + ${r.extra} € por aporte de 100 €`}</div>`
          : "";
        cont+=`<div class="ft-row"><span class="ft-lbl">${r.mes} ${r.anio}${etqExtra}</span><span class="ft-val"><span style="color:#2D6A4F;font-weight:700">+ ${fmtEur(r.bn)} €</span></span></div>`;
      });
      cont+=`<div class="ft-row ft-total"><span class="ft-lbl">${(typeof NHA!=="undefined")?"Beneficio acumulado":"Total acumulado"}</span><span class="ft-val" style="color:#1B4332;font-weight:700">${fmtEur(acumBen)} €</span></div>`;
      h+=dropFicha(mid,"benhist",(typeof NHA!=="undefined")?"📅 Tu beneficio, mes a mes":"📅 Historial beneficios por mes",benRows.length+" meses",cont,isOpen("benhist"));
    } else {
      h+=`<div class="ft-card"><div class="ft-empty">Aún no hay beneficios registrados.</div></div>`;
    }
    {
      const mesIng=MF[MS.indexOf(m.joinMonth)||0]||m.joinMonth;
      const mesSig=MF[(MS.indexOf(m.joinMonth)+1)%12];
      const notaCont=!vistaPersonal()?`Los beneficios se generan <b>a mes vencido</b>, igual que para todos los asociados. El mes de ingreso cuenta como su primer mes de permanencia, y su beneficio se refleja al mes siguiente.<br><br>
        <b>Ejemplo:</b> entró en <b>${mesIng}</b>: su permanencia empieza a contar ese mes y su primer beneficio aparece en <b>${mesSig}</b>.<br><br>
        El importe de cada mes sale del retorno de las ayudas cobrado por el fondo y se reparte entre los asociados con derecho. Por eso puede variar de un mes a otro y siempre depende del dinero real del fondo.`:`Los beneficios se generan <b>a mes vencido</b>, igual que para todos los asociados. El mes en que ingresaste cuenta como tu primer mes de permanencia, y su beneficio se refleja al mes siguiente.<br><br>
        <b>Ejemplo:</b> si ingresaste en <b>${mesIng}</b>, tu permanencia empieza a contar ese mes y tu primer beneficio aparece en <b>${mesSig}</b>.<br><br>
        El importe de cada mes sale del retorno de las ayudas cobrado por el fondo y se reparte entre los asociados con derecho. Por eso puede variar de un mes a otro y siempre está sujeto a la disponibilidad real del fondo.`;
      // v47.23: en la app de asociados, la regla de hoy (Maestro BE-1 a BE-5). El texto de arriba era el de antes de julio 2026 (BE-6).
      const R=REGLAS, Bn=[R.BENEFICIO_ANIO1,R.BENEFICIO_ANIO2,R.BENEFICIO_ANIO3];
      const notaAso=`Por cada <b>${R.BLOQUE_APORTE} €</b> que aportas en un mes ganas <b>${Bn[0]} €</b> (${Bn[1]} € del mes 13 al 24 y ${Bn[2]} € desde el mes 25, según tu permanencia). Se anota el mes siguiente y lo recibes al terminar tu permanencia.<br><br><b>Ejemplo:</b> si en enero pones ${2*R.BLOQUE_APORTE} €, en febrero se te anotan ${2*Bn[0]} €.`;
      h+=dropFicha(mid,"nota",vistaPersonal()?"ℹ️ ¿Cómo se calculan tus beneficios?":"ℹ️ ¿Cómo se calculan los beneficios?","",(typeof NHA!=="undefined")?notaAso:notaCont,isOpen("nota"));
    }
  }

  /* ── PESTAÑA AYUDAS ── */
  if(FICHA_TAB==="ayudas"){
    const activasL=(m.loans||[]);
    const pagadasL=(m.closedLoans||[]);
    if(activasL.length===0&&pagadasL.length===0){
      h+=`<div class="ft-card"><div class="ft-empty">Sin ayudas registradas.</div></div>`;
    } else {
      // Función para dibujar una tarjeta de ayuda
      const tarjetaAyuda=(loan,esCerrada)=>{
        const activeIdx=activePayIndex(loan,rm,ry);
        const pagadas=loan.pays.filter(p=>p.paid).length;
        let c=`<div class="ft-card ${esCerrada?"ayuda-pagada":""}">
          <div class="loan-row"><div><div class="loan-lbl">Ayuda ${escH(loan.gMonth)} ${loan.gYear}</div><div class="loan-amt">${fmtEur(loan.capital)} €</div></div>
            <div style="text-align:right"><div class="ayuda-progreso">${pagadas} de ${loan.n} pagadas</div>${esCerrada?`<div class="ayuda-rest">✅ Cerrada</div>`:""}</div>
          </div>
          <div class="timeline">`;
        loan.pays.forEach((p,pi)=>{
          const isActive=(pi===activeIdx)&&!esCerrada;
          const st=(p.aplazada&&!p.paid)?"aplazada":p.paid?"paid":isActive?"due":"future";
          if(readonly&&typeof NHA!=="undefined"&&!esCerrada){ // v47.20 · NH 49 bloque 3 (app de asociados): cada cuota con su estado
            const ixP=_idxMes(p.m,p.y), ixR=_idxMes(rm,ry), sa=(p.aplazada&&!p.paid)?"aplazada":p.paid?"paid":ixP<ixR?"atras":ixP===ixR?"due":"future";
            c+=`<div class="cuota cuota-${sa}${esUltimaCuota(loan,pi)?" cuota-ultima":""}" style="cursor:default"><div class="cuota-month">${p.m}</div><div class="cuota-val" style="white-space:nowrap">${fmtEur(cuotaDe(loan,pi))} €</div><div class="cuota-status">${{aplazada:"⏸ APLAZ.",paid:"PAGADA",atras:"SIN PAGAR",due:"ESTE MES",future:loan.pays.findIndex(q=>!q.paid&&!q.aplazada&&_idxMes(q.m,q.y)>ixR)===pi?"PRÓXIMA":"DESPUÉS"}[sa]}</div></div>`;
          } else if(readonly){
            c+=`<div class="cuota cuota-${st}${esUltimaCuota(loan,pi)?" cuota-ultima":""}" style="cursor:default"><div class="cuota-month">${p.m}</div><div class="cuota-val" style="white-space:nowrap">${fmtEur(cuotaDe(loan,pi))} €</div><div class="cuota-status">${p.aplazada&&!p.paid?"⏸ APLAZ.":p.paid?"PAGADA":isActive?"POR PAGAR":"—"}</div></div>`;
          } else {
            c+=`<button class="cuota cuota-${st}${esUltimaCuota(loan,pi)?" cuota-ultima":""}" onclick="togglePay('${esc(m.id)}','${esc(loan.id)}',${pi});render()"><div class="cuota-month">${p.m}</div><div class="cuota-val" style="white-space:nowrap">${fmtEur(cuotaDe(loan,pi))} €</div><div class="cuota-status">${p.aplazada&&!p.paid?"⏸ APLAZ.":p.paid?"PAGADA":isActive?"POR PAGAR":"—"}</div>${p.paid&&p.fecha?`<div class="cuota-fecha">${_fechaCorta(p.fecha)}</div>`:""}</button>`; // v45.39: día del cobro
          }
        });
        c+=`</div>`;
        if(!readonly){
          const aval=nombreAvalConcesion(loan);
          if(aval)c+= '<div class="ft-row"><span class="ft-lbl">Aval al conceder</span><span class="ft-val">'+escH(aval)+"</span></div>";
          c+=cambiosAyudaHTML(loan);
        }
        if(!readonly&&!esCerrada){ const armedL=(_delLoanArmed===(m.id+"|"+loan.id)); // v45.23: antes solo en Gestión → Personas y ayudas
          c+=`<div style="display:flex;gap:8px;margin-top:10px"><button class="edit-btn" style="flex:1;padding:8px;font-size:13px" onclick="openModal('editloan',{mid:'${esc(m.id)}',lid:'${esc(loan.id)}'})">✏️ Editar ayuda</button><button class="del-btn ${armedL?"armed":""}" style="flex:1;padding:8px;font-size:13px" onclick="delLoan('${esc(m.id)}','${esc(loan.id)}')">${armedL?"¿Seguro? Toca otra vez":"✕ Eliminar ayuda"}</button></div>`; }
        c+=`</div>`;
        return c;
      };

      // AYUDAS ACTIVAS
      h+=`<div class="ft-section-title">🟢 Ayudas activas (${activasL.length})</div>`;
      if(activasL.length>0){
        activasL.forEach(loan=>{ h+=tarjetaAyuda(loan,false); });
      } else {
        h+=`<div class="ft-card"><div class="ft-empty">${VISTA_ASOC||READONLY_ID?"No tienes ayudas activas.":"No tiene ayudas activas."}</div></div>`;
      }

      // AYUDAS PAGADAS (desplegable)
      if(pagadasL.length>0){
        let contP="";
        pagadasL.forEach(loan=>{ contP+=tarjetaAyuda(loan,true); });
        const totalPag=pagadasL.reduce((s,l)=>s+l.capital,0);
        h+=dropFicha(mid,"ayudaspag","✅ Ayudas pagadas ("+pagadasL.length+")",totalPag+" €",contP,isOpen("ayudaspag"));
      }

      // Total (v47.20: en la app de asociados se llama «Ayudas ya terminadas» y no sale si es 0: antes ponía 0 € con una ayuda activa)
      if(typeof NHA!=="undefined"){ if(totalAyudasRec>0)h+=`<div class="ft-card ft-card-soft"><div class="ft-row ft-total"><span class="ft-lbl">Ayudas ya terminadas</span><span class="ft-val" style="color:#1B4332">${fmtEur(totalAyudasRec)} €</span></div></div>`; }
      else h+=`<div class="ft-card ft-card-soft">
        <div class="ft-row ft-total"><span class="ft-lbl">Total de ayudas recibidas</span><span class="ft-val" style="color:#A64B19">${fmtEur(totalAyudasRec)} €</span></div>
      </div>`;
    }
  }

  /* ── PESTAÑA APORTES ── */
  if(FICHA_TAB==="aportes" && !isTerc){
    // Resumen de aportes (regulares + extra)
    const permTxt=m.ciclo===0?"Indefinida":m.ciclo!=null?`${m.ciclo} meses`:"⛔ sin guardar";
    h+=`<div class="ft-card">
      <div class="ft-card-title">💰 ${vistaPersonal()?"Tus aportes":"Aportes"}</div>
      <div class="ft-row"><span class="ft-lbl">${(typeof NHA!=="undefined")?"Meses que has aportado":"Meses aportados"}</span><span class="ft-val">${cuotasPagadas}</span></div>`; // v45.23: ingreso, permanencia y aporte están en «Resumen»
    h+=`<div class="ft-row ft-total"><span class="ft-lbl">${(typeof NHA!=="undefined")?"Has aportado en total":"Total aportado al fondo"}</span><span class="ft-val" style="color:#2D6A4F">${fmtEur(totalAportado)} €</span></div>
    </div>`;

    // Detalle de aportes extra (con su mes)
    const exMap=(DATA.extras&&DATA.extras[m.id])||{};
    const refMap=(DATA.referidos&&DATA.referidos[m.id])||{};
    const claves=Object.keys(refMap).filter(k=>refMap[k]&&refMap[k].n>0).sort(); // v45: los meses con otro aporte se ven en el historial
    if(claves.length>0){
      h+=`<div class="ft-card">
        <div class="ft-card-title">🎁 Bonos por referido</div>`;
      claves.forEach(k=>{
        const [yy,mm]=k.split("-"); const mesNom=MF[parseInt(mm)-1]+" "+yy;
        if(refMap[k]&&refMap[k].n>0)
          h+=`<div class="ft-row"><span class="ft-lbl">🎁 Bono referido · ${mesNom} (${refMap[k].n})${refMap[k].nombres?" — "+escH(window.NH_ES_APP_ASOCIADOS?nombresCortosTxt(refMap[k].nombres):refMap[k].nombres):""}</span><span class="ft-val" style="color:#A63A20">− ${refMap[k].n*10} €</span></div>`;
      });
      h+=`</div>`;
    }

    // Aportaciones puntuales al fondo (v46.81: plazo de 1 a 3 meses, Corregir y Anular · AT-4)
    const _pVer=puntuales.map((ap,api)=>({ap,api})).filter(x=>!x.ap.anulado||!vistaPersonal());
    if(_pVer.length>0){
      h+=`<div class="ft-card">
        <div class="ft-card-title">🏦 Aportes temporales</div>`;
      _pVer.forEach(({ap,api})=>{
        const pct=ap.capital?Math.round((ap.retorno!=null?ap.retorno:ap.total-ap.capital)/ap.capital*100):5;
        const mesTxt=(mm,yy)=>escH((MONTHS_FULL[MONTHS.indexOf(mm)]||mm).toLowerCase())+" "+yy;
        if(ap.anulado){
          h+=`<div class="ft-row" style="flex-wrap:wrap;opacity:.65"><span class="ft-lbl" style="flex:1 1 12rem;min-width:0;text-decoration:line-through">${fmtEur(ap.capital)} € · ${mesTxt(ap.mes,ap.anio)}</span>
            <span class="ft-val" style="margin-left:auto;color:#8A4F12">Anulado</span>
            <span style="flex-basis:100%;font-size:11px;color:var(--muted)">Registrado por error · anulado el ${escH(_puntFecha(ap.anuladoEl))}${ap.motivo?" · "+escH(ap.motivo):""}. No cuenta en la caja.</span></div>`;
          return;
        }
        const k="puanu-"+m.id+"-"+api;
        h+=`<div class="ft-row" style="align-items:flex-start;flex-wrap:wrap">
          <span class="ft-lbl" style="flex:1 1 12rem;min-width:0">${fmtEur(ap.capital)} € · ${mesTxt(ap.mes,ap.anio)} · ${ap.plazo} ${ap.plazo==1?"mes":"meses"}<br><span style="font-size:11px;color:var(--muted)">${vistaPersonal()?(ap.devuelto?"Te devolvimos":"Te devolvemos"):(ap.devuelto?"Se le devolvieron":"Se le devuelven")} ${fmtEur(ap.total)} € (${fmtEur(ap.capital)} € + ${pct} %) en ${mesTxt(ap.mesDev,ap.anioDev)}${!vistaPersonal()&&ap.cambios&&ap.cambios.length?` · corregido el ${escH(_puntFecha(ap.cambios[ap.cambios.length-1].fecha))}`:""}</span></span>
          <span style="text-align:right;margin-left:auto">
            <span class="ft-val" style="color:${ap.devuelto?'#2D6A4F':'#B08D3E'};display:block">${ap.devuelto?"Devuelto ✅":"Activo ⏳"}</span>
            ${readonly?"":`<button class="ap-toggle-btn" onclick="togglePuntualDevuelto('${esc(m.id)}',${api});render()">${ap.devuelto?"Marcar activo":"Marcar devuelto"}</button>`}
          </span>
          ${readonly||vistaPersonal()||ap.devuelto?"":(DESP[k]?`<div style="flex-basis:100%;background:#FDF0EE;border:1.5px solid #C0492C;border-radius:10px;padding:10px;margin-top:6px;font-size:13px;color:#7A2418;line-height:1.45">
              <b>¿Anular este aporte?</b> Úsalo solo si se registró por error. Deja de contar en la caja y en lo que se le debe. No se borra: queda marcado como anulado.
              <input id="puanu-mot-${esc(m.id)}-${api}" class="m-input" maxlength="200" placeholder="Motivo (opcional): p. ej. mes equivocado" style="margin:8px 0;font-size:14px">
              <div style="display:flex;flex-wrap:wrap;gap:6px"><button onclick="puntualAnular('${esc(m.id)}',${api})" style="flex:1 1 8rem;min-height:48px;border-radius:9px;border:none;background:#C0492C;color:#fff;font-weight:800;cursor:pointer;font-family:inherit">Sí, anular</button>
              <button onclick="DESP['${k}']=false;render()" style="flex:1 1 8rem;min-height:48px;border-radius:9px;border:1px solid #D9C9B0;background:#fff;color:#6E6048;font-weight:700;cursor:pointer;font-family:inherit">No, dejarlo</button></div></div>`
            :`<div style="flex-basis:100%;display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
              <button onclick="puntualCorregir('${esc(m.id)}',${api})" style="flex:1 1 7rem;min-height:48px;border-radius:9px;border:1.5px solid #2D6A4F;background:#fff;color:#1B4332;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit">✏️ Corregir</button>
              <button onclick="puntualAnularPedir('${esc(m.id)}',${api})" style="flex:1 1 7rem;min-height:48px;border-radius:9px;border:1.5px solid #D9C9B0;background:#fff;color:#8A4F12;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit">Anular (registrado por error)</button></div>`)}
        </div>`;
      });
      h+=`</div>`;
    }

    // Historial de aportes mensuales (qué meses ha aportado, desde su ingreso)
    if(m.joinMonth){
      const filas=[];
      const exMap2=(DATA.extras&&DATA.extras[m.id])||{};
      const ji=MS.indexOf(m.joinMonth), jy=m.joinYear;
      const ri=MS.indexOf(rm), ry3=ry;
      let cm=ji, cy=jy;
      while(cy<ry3||(cy===ry3&&cm<=ri)){
        const k=cy+"-"+String(cm+1).padStart(2,"0");
        const md2=(DATA.monthlyData&&DATA.monthlyData[k])||{};
        const pagado=!!(md2.aportes&&md2.aportes[m.id]);
        filas.push({mes:MS[cm],anio:cy,pagado,importe:aporteBrutoKey(m,k),key:k,fecha:(md2.aportesFecha&&md2.aportesFecha[m.id])||null}); // v45.39: día del cobro
        cm++; if(cm>=12){cm=0;cy++;}
      }
      if(filas.length>0){
        let contH="";
        const nPag=filas.filter(f=>f.pagado).length;
        filas.slice().reverse().forEach(f=>{
          contH+=`<div class="ft-row"><span class="ft-lbl">${escH(f.mes)} ${f.anio}</span><span class="ft-val" style="color:${f.pagado?'#1B4332':'#A63A20'}">${f.pagado?f.importe+" € ✅"+(f.fecha&&!vistaPersonal()?` <span class="ft-fecha">· ${_fechaCorta(f.fecha)}</span>`:""):vistaPersonal()?"Pendiente ⏳":f.importe+" € ⏳"}</span></div>`;
        });
        h+=dropFicha(mid,"apthist",(typeof NHA!=="undefined")?"📅 Tus aportes, mes a mes":"📅 Historial de aportes mensuales",nPag+" de "+filas.length+" pagados",contH,isOpen("apthist"));
      }
    }
  }


  /* ────────────────────────────────────────────────
     7. GESTIÓN RÁPIDA (solo admin)
  ──────────────────────────────────────────────── */
  if(!readonly){
    h+=`<div class="ficha-section" style="margin-top:4px">
      <div class="ficha-sec-title">⚙️ Gestión</div>
      ${pausaGestionHTML(m)}
      <!-- v45.39: acciones agrupadas por tema; salida y eliminar, aparte («Zona delicada») -->
      <div class="acc-grupo-tit">Cobros y aportes</div>
      <div class="mgmt-grid">
        ${isTerc?"":`<button class="mgmt-btn" onclick="openModal('extra',{mid:'${esc(m.id)}'})">💶 Aporte de un mes</button>`}
        <button class="mgmt-btn" onclick="openModal('puntual',{mid:'${esc(m.id)}'})">🏦 Aporte temporal</button>
      </div>
      <div class="acc-grupo-tit">Ayudas</div>
      <div class="mgmt-grid">
        <button class="mgmt-btn" onclick="solDesdeGestion('${esc(m.id)}')">＋ Nueva solicitud</button>
        <button class="mgmt-btn" onclick="abrirSimulador('${esc(m.id)}','ayuda')">🧮 ${isTerc?"Simular una ayuda":"Simuladores"}</button> <!-- v46.56: también terceros (AY-8) -->
      </div>
      <div class="acc-grupo-tit">${isTerc?"Aval":"Permanencia y referidos"}</div>
      <div class="mgmt-grid">
        ${isTerc?"":`<button class="mgmt-btn" onclick="openModal('ciclo',{mid:'${esc(m.id)}'})">⚙️ Permanencia y aporte</button>`}
        ${isTerc?"":`<button class="mgmt-btn" onclick="openModal('referido',{mid:'${esc(m.id)}'})">🎁 Referido</button>`}<!-- v45.43: el bono por referido es solo de asociados -->
        ${isTerc?"":`<button class="mgmt-btn" onclick="openModal('autorizado',{mid:'${esc(m.id)}'})">🤝 ${m.autorizado?"Autorizada: "+escH(m.autorizado.nombre.split(" ")[0]):"Persona autorizada"}${autorizadoPendienteDe(m)?" ·&nbsp;pedida":""}</button>`}<!-- v46.45 · SA-11 -->
        ${isTerc?`<button class="mgmt-btn" onclick="openModal('avalista',{mid:'${esc(m.id)}'})">🤝 Cambiar avalista</button>`:""}
      </div>
      <div class="acc-grupo-tit">Mensajes y enlace</div>
      <div class="mgmt-grid">
        <button class="mgmt-btn" onclick="abrirBienvenida('${esc(m.id)}')">📲 Bienvenida</button>
        <button class="mgmt-btn" onclick="openModal('telefono',{mid:'${esc(m.id)}'})">📞 ${m.phone?escH(m.phone):"Teléfono"}</button>
        <button class="mgmt-btn" onclick="openModal('nombre',{mid:'${esc(m.id)}'})">✏️ Nombre</button><!-- v45.50 -->

        <button class="mgmt-btn" onclick="copyLink('${esc(m.id)}')">🔗 Copiar su enlace</button>
      </div>
      <div class="zona-delicada"><div class="acc-grupo-tit" style="color:#B5422E;margin-top:0">⚠️ Zona delicada</div>
      <div class="mgmt-grid">
        ${isTerc?"":`<button class="mgmt-btn peligro" onclick="openSalida('${esc(m.id)}')">🚪 Salida o pausa</button>`}
        ${(m.history||[]).length?`<button class="mgmt-btn" onclick="openModal('histloan',{mid:'${esc(m.id)}'})">🧹 Corregir historial de ayudas</button>`:""}
        <button class="mgmt-btn" style="background:${_delMemberArmed===m.id?"#C0492C":"#fff"};color:${_delMemberArmed===m.id?"#fff":"#A63A20"};border:1.5px solid #C0492C" onclick="eliminarDesdeFicha('${esc(m.id)}')">${_delMemberArmed===m.id?"¿Seguro? Toca otra vez":"🗑️ Eliminar ficha"}</button>
      </div></div>
      </div>
    </div>`;
  } else {
    // v45.21: los simuladores también en el enlace del asociado (solo calculan: no guardan nada)
    if(!isTerc&&m.joinMonth)h+=`<div class="ficha-section" style="margin-top:6px;background:linear-gradient(135deg,#F4F9F6,#fff);border:1.5px solid #2D6A4F">
      <div class="ficha-sec-title">🧮 Simuladores</div>
      <div style="font-size:13px;color:var(--muted);margin:-2px 0 10px;line-height:1.4">Haz cuentas con tus datos. Es solo una simulación: no cambia nada de tu ficha.</div>
      <div style="display:flex;gap:8px">
        <button onclick="abrirSimulador('${esc(m.id)}','ayuda')" style="flex:1;padding:12px 6px;border-radius:12px;border:none;background:#1B4332;color:#fff;font-size:14px;font-weight:800;cursor:pointer;line-height:1.25">💡 ¿Cuánto<br>puedo pedir?</button>
        <button onclick="abrirSimulador('${esc(m.id)}','ben')" style="flex:1;padding:12px 6px;border-radius:12px;border:none;background:#2D6A4F;color:#fff;font-size:14px;font-weight:800;cursor:pointer;line-height:1.25">🌱 ¿Cuánto<br>puedo ganar?</button>
      </div>
    </div>`;
    h+=`<div style="text-align:center;padding:16px 0 28px;font-size:12px;color:var(--muted)">
      Vista personal · Solo lectura<br>Para cualquier consulta contacta con el administrador
    </div>`;
  }

  return h;
}


// ── MODALES EXTRA ──────────────────────────────────────────────────────────
// Selector de mes/año reutilizable. Por defecto, el mes del reporte.
function selectorMesAnio(idMes,idAnio,mesSel,anioSel){
  mesSel=mesSel||DATA.reportMonth; anioSel=anioSel||DATA.reportYear;
  let opM='';
  MONTHS.forEach((m,i)=>{opM+=`<option value="${m}" ${m===mesSel?"selected":""}>${MONTHS_FULL[i]}</option>`;});
  let opY='';
  YEARS.forEach(y=>{opY+=`<option value="${y}" ${y===anioSel?"selected":""}>${y}</option>`;});
  return `<div style="display:flex;gap:8px;margin-bottom:14px">
    <select id="${idMes}" class="m-input" style="flex:2">${opM}</select>
    <select id="${idAnio}" class="m-input" style="flex:1">${opY}</select>
  </div>`;
}

function extraFormHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid);
  if(!m)return "";
  const v=aporteBrutoMes(m,DATA.reportMonth,DATA.reportYear);
  return`<div class="modal-title">💶 Aporte de un mes — ${escH(m.name)}</div>
<p style="font-size:13px;color:var(--muted);margin-bottom:12px">Cada mes puede poner 50, 100, 150 o 200 € (Maestro AP-2). Su aporte habitual es de <b>${aporteBaseDe(m)} €</b>. Normalmente se elige en el cierre al cobrar; aquí puedes corregir otro mes.</p>
<label class="m-label">Mes</label>
${selectorMesAnio("ex-mes","ex-anio")}
<label class="m-label">Aporte de ese mes</label>
<select id="ex-monto" class="m-select" style="font-size:20px;font-weight:700;margin-bottom:16px">${APORTE_OPCIONES.map(o=>`<option value="${o}"${o===v?" selected":""}>${o} €</option>`).join("")}</select>
<button class="m-primary" onclick="saveExtra()">Guardar</button>`;
}
function saveExtra(){
  const monto=parseInt(document.getElementById("ex-monto")?.value)||0;
  const mes=document.getElementById("ex-mes")?.value||DATA.reportMonth;
  const anio=parseInt(document.getElementById("ex-anio")?.value)||DATA.reportYear;
  const mid=MODAL.mid;
  closeModal();
  setAporteMes(mid,monto,getMesKey(mes,anio)); // v45: 50–200 (AP-2, AP-3)
}

function referidoFormHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid);
  if(!m)return "";
  // Selector de mes: 3 meses anteriores, el mes actual y 3 meses futuros.
  const MS=["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
  const ri=MS.indexOf(DATA.reportMonth),ry=DATA.reportYear;
  const meses=[];
  for(let i=-3;i<=3;i++){
    let mi=ri+i, yi=ry;
    while(mi<0){mi+=12;yi--;}
    while(mi>11){mi-=12;yi++;}
    meses.push({m:MS[mi],y:yi,key:yi+"-"+String(mi+1).padStart(2,"0")});
  }
  // Por defecto se selecciona el mes actual (el del medio del rango).
  const mesActualKey=ry+"-"+String(ri+1).padStart(2,"0");
  const selMesKey=MODAL.refMesKey||mesActualKey;
  const actual=(DATA.referidos&&DATA.referidos[m.id]&&DATA.referidos[m.id][selMesKey])||{n:0,nombres:""};
  const mesOpts=meses.map(x=>`<option value="${x.key}" ${x.key===selMesKey?"selected":""}>${x.m} ${x.y}</option>`).join("");
  return`<div class="modal-title">🎁 Bonus referidos — ${escH(m.name)}</div>
<p style="font-size:13px;color:var(--muted);margin-bottom:12px">10€ de descuento en aporte por cada referido nuevo que entre. Máximo 3 por mes (−30€).</p>
<label class="m-label">Mes en que aplica el bonus</label>
<select class="m-input" id="ref-mes-sel" onchange="MODAL.refMesKey=this.value;render()" style="margin-bottom:14px;font-size:14px;font-weight:600">
  ${mesOpts}
</select>
<label class="m-label">Nº de referidos (1-3)</label>
<div style="display:flex;gap:8px;margin-bottom:12px">
  <button class="m-opt l-n-opt ${actual.n===1?"active":""}" data-n="1" onclick="document.querySelectorAll('.l-n-opt').forEach(b=>b.classList.remove('active'));this.classList.add('active')">1 · −10€</button>
  <button class="m-opt l-n-opt ${actual.n===2?"active":""}" data-n="2" onclick="document.querySelectorAll('.l-n-opt').forEach(b=>b.classList.remove('active'));this.classList.add('active')">2 · −20€</button>
  <button class="m-opt l-n-opt ${actual.n===3?"active":""}" data-n="3" onclick="document.querySelectorAll('.l-n-opt').forEach(b=>b.classList.remove('active'));this.classList.add('active')">3 · −30€</button>
</div>
<label class="m-label">Nombres de los nuevos miembros</label>
<input id="ref-nombres" class="m-input" placeholder="Ej: Ana García, Luis Pérez" value="${escH(actual.nombres||"")}">
<button class="m-primary" onclick="saveReferido()">Guardar</button>
${actual.n>0?`<button style="width:100%;margin-top:10px;padding:12px;border:2px solid #C0492C;border-radius:12px;background:#FDECE8;color:#A63A20;font-size:14px;font-weight:700;cursor:pointer" onclick="borrarReferido()">🗑 Eliminar este bono (${actual.n} · ${selMesKey})</button>`:""}`;
}
function saveReferido(){
  const n=parseInt(document.querySelector(".l-n-opt.active")?.dataset.n||"0");
  const nombres=document.getElementById("ref-nombres")?.value.trim()||"";
  const mesKey=MODAL.refMesKey||(DATA.reportYear+"-"+String(MONTHS.indexOf(DATA.reportMonth)+1).padStart(2,"0"));
  if(!DATA.referidos)DATA.referidos={};
  if(!DATA.referidos[MODAL.mid])DATA.referidos[MODAL.mid]={};
  DATA.referidos[MODAL.mid][mesKey]={n,nombres};
  closeModal();save();toast("Referidos guardados para "+mesKey+" ✓");
}
// Eliminar un bono de referido registrado por error, para el mes seleccionado.
function borrarReferido(){
  const mesKey=MODAL.refMesKey||(DATA.reportYear+"-"+String(MONTHS.indexOf(DATA.reportMonth)+1).padStart(2,"0"));
  if(DATA.referidos&&DATA.referidos[MODAL.mid]&&DATA.referidos[MODAL.mid][mesKey]){
    delete DATA.referidos[MODAL.mid][mesKey];
    if(Object.keys(DATA.referidos[MODAL.mid]).length===0)delete DATA.referidos[MODAL.mid];
    save();toast("Bono eliminado de "+mesKey+" ✓");
  }else{
    toast("No había bono registrado en "+mesKey);
  }
  closeModal();render();
}

// v45 (Maestro v18.2 · PE-1, PE-3, AP-4): permanencia (solo se sube) y aporte habitual (50–200).
function _opcionesHTML(clase,attr,valores,actual,etiqueta){
  return valores.map(v=>`<button class="m-opt ${clase} ${actual===v?"active":""}" data-${attr}="${v}"
        onclick="document.querySelectorAll('.${clase}').forEach(b=>b.classList.remove('active'));this.classList.add('active')">${etiqueta(v)}</button>`).join("");
}
const PERM_OPCIONES=[12,24,36,0];
function cicloFormHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid);
  if(!m)return "";
  const cicloActual=(m.ciclo!=null?m.ciclo:null); // 0 = indefinida (valor válido); null = falta (error PE-1)
  const aporteActual=aporteBaseDe(m), V=MODAL.volver||null, pre=(MODAL.preCiclo!=null?MODAL.preCiclo:cicloActual);
  return `<div class="modal-title">⚙️ Permanencia y aporte — ${escH(m.name)}</div>
    ${V?`<div style="background:#EEF7F1;border:1.5px solid #8CC5A0;border-radius:12px;padding:10px 12px;font-size:13px;color:#1B4332;margin-bottom:10px;line-height:1.45">🤝 Para la ayuda de <b>${fmtEur(parseFloat(V.restore.cap)||0)} € en ${parseInt(V.restore.n)} cuotas</b> necesita al menos <b>${MODAL.preCiclo===0?"permanencia indefinida":MODAL.preCiclo+" meses"}</b> (ya está marcado). Al guardar vuelves a la ayuda.</div>`:""}
    <label class="m-label">Permanencia</label>
    ${cicloActual==null?`<div style="background:#FDF0EE;border:1.5px solid #C0492C;border-radius:12px;padding:10px 12px;font-size:13px;color:#7A2418;margin-bottom:8px">⛔ No tiene permanencia guardada. Elige la que acordó al entrar.</div>`:""}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">${_opcionesHTML("l-ci-opt","ciclo",PERM_OPCIONES,pre,permEtiqueta)}</div>
    <div style="background:#FFF8F0;border:1px solid #F5D5B0;border-radius:12px;padding:12px;font-size:13px;color:#7A4A1E;margin-bottom:16px">
      ⚠️ La permanencia solo se puede subir, nunca bajar (Maestro PE-3). Con 24 meses o más puede pedir ayudas mayores y más largas.
    </div>
    <label class="m-label">Aporte habitual</label>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:4px">${_opcionesHTML("l-ap-opt","ap",APORTE_OPCIONES,aporteActual,v=>v+" €")}</div>
    <div style="font-size:12px;color:var(--muted);margin-bottom:16px;line-height:1.4">Es lo que suele poner y lo que propone la hoja de cobro. Cada mes puede poner otra cantidad (se elige en el cierre). Cada 50 € ganan su beneficio.</div>
    <label class="m-label">Recomendado por (es su aval · Maestro GE-1)</label>
    ${esFundador(m)?`<div style="font-size:13px;color:var(--muted);margin-bottom:16px">⭐ Fundador: no tiene aval.</div>`:`<select id="ci-aval" class="m-select" style="margin-bottom:${m.referidoPor?16:6}px"><option value="">— Sin anotar —</option>${DATA.members.filter(x=>x.type==="asociado"&&x.id!==m.id&&x.joinMonth).sort((a,b)=>a.name.localeCompare(b.name)).map(x=>`<option value="${esc(x.id)}" ${x.id===m.referidoPor?"selected":""}>${escH(x.name)}</option>`).join("")}</select>
    ${m.referidoPor?"":`<div style="font-size:12px;color:#A63A20;margin-bottom:16px">⚠️ Falta anotar quién lo recomendó${quienRefirio(m)?` (por el bono consta ${escH(quienRefirio(m))})`:""}.</div>`}`}
    ${retiraAlAmpliarHTML(m)}
    <button class="m-primary" onclick="saveCicloYAporte('${esc(m.id)}')">Guardar cambios</button>
    ${V?`<button onclick="volverAAyuda(MODAL.volver)" style="width:100%;padding:10px;margin-top:8px;border:none;background:transparent;color:var(--muted);font-size:13px;text-decoration:underline;cursor:pointer">← Volver a la ayuda sin cambiar nada</button>`:""}`;
}
// v45.1 (PE-5): al ampliar la permanencia al final (o después), puede retirar el beneficio guardado.
function retiraAlAmpliarHTML(m){
  const rp=retiradaPosible(m); if(!rp||rp.motivo!=="fin")return "";
  const imp=Math.max(0,_r2(aportesConBeneficio(m,rp.finIdx).reduce((s,a)=>s+a.ben,0)-beneficioRetirado(m)));
  const falta=!_aportePagadoKey(m,_keyDeIdx(rp.finIdx));
  return `<button type="button" id="ci-retira" data-on="0" onclick="const on=this.dataset.on!=='1';this.dataset.on=on?'1':'0';this.querySelector('.ci-chk').textContent=on?'✅':'⬜';this.style.background=on?'#DDF0E3':'#F6FAF7'" style="display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;background:#F6FAF7;border:1.5px solid #2D6A4F;border-radius:12px;padding:12px;margin-bottom:14px;font-size:13.5px;color:#1B4332;cursor:pointer;line-height:1.45;font-family:inherit">
    <span class="ci-chk" style="font-size:20px;line-height:1;flex-shrink:0">⬜</span>
    <span><b>Al ampliar, retira su beneficio acumulado: ${fmtEur(imp)} €</b>${falta?` <span style="font-size:12px">(+ lo que gane su aporte de ${_txtIdx(rp.finIdx)}; la cifra se fija al pagarla)</span>`:""}<br>Se paga entre el 5 y el 10 de ${_txtIdx(rp.finIdx+1)}. Sus aportes siguen dentro y siguen ganando (Maestro PE-5).</span></button>`;
}
function retiradaFormHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid); if(!m)return "";
  const fin=MODAL.finIdx, n=_mesesPerm(m,fin);
  const imp=Math.max(0,_r2(aportesConBeneficio(m,fin).reduce((s,a)=>s+a.ben,0)-beneficioRetirado(m)));
  const falta=!_aportePagadoKey(m,_keyDeIdx(fin));
  return `<div class="modal-title">💶 Retirar beneficio — ${escH(m.name)}</div>
    <div style="background:#EEF7F1;border:1px solid #B7D9C3;border-radius:12px;padding:14px;font-size:13.5px;color:#1B4332;margin:6px 0 16px;line-height:1.65">
      Permanencia indefinida: cumple <b>${n} meses</b> en ${_txtIdx(fin)}.<br>
      Beneficio acumulado hasta ese mes: <b>${fmtEur(imp)} €</b>${falta?` <span style="font-size:12px">(+ lo que gane su aporte de ${_txtIdx(fin)}, aún sin cobrar; la cifra se fija al pagarla)</span>`:""}.<br>
      Se paga <b>entre el 5 y el 10 de ${_txtIdx(fin+1)}</b>. Sus aportes siguen dentro y siguen ganando (Maestro PE-7).
    </div>
    <button class="m-primary" onclick="confirmarRetirada('${esc(m.id)}',${fin})">Anotar la retirada</button>
    <button onclick="closeModal()" style="width:100%;padding:10px;margin-top:8px;border:none;background:transparent;color:var(--muted);font-size:13px;cursor:pointer">Cancelar</button>`;
}
function confirmarRetirada(mid,fin){
  const m=DATA.members.find(x=>x.id===mid); if(!m)return;
  if(retiradasDe(m).some(r=>r.finIdx===fin)){closeModal();toast("Esa retirada ya está anotada");return;}
  nuevaRetirada(m,fin,m.ciclo===0?"aniv":"fin");
  save(); closeModal(); toast("Retirada anotada ✓ · se paga del 5 al 10 de "+_txtIdx(fin+1));
}
// Acción explícita (Histórico): marcar pagada (fija el importe), pendiente o anular (solo si no se pagó).
function setPagoRetirada(mid,rid,campo,valor){
  const m=DATA.members.find(x=>x.id===mid); if(!m)return;
  const r=(m.retiradas||[]).find(x=>x.id===rid); if(!r)return;
  if(campo==="pagada"){
    if(valor){ r.importe=importeRetirada(m,r); r.pagada=true; r.fechaPagada=new Date().toLocaleDateString("es-ES"); }
    else { r.pagada=false; delete r.importe; r.fechaPagada=null; }
  }
  if(campo==="anular"&&!r.pagada){ r.anulada=true; r.fechaAnulada=new Date().toLocaleDateString("es-ES"); }
  save(); render();
  toast(campo==="anular"?"Retirada anulada":valor?"✓ Retirada marcada como pagada":"Retirada marcada como pendiente");
}
// Al cambiar el aporte habitual, los meses ya PAGADOS conservan lo que se pagó (se guarda como
// ajuste de ese mes); solo cambia lo que se propone desde ahora.
function fijarAportesPagados(m,nuevoBase){
  const viejo=aporteBaseDe(m); if(viejo===nuevoBase||!DATA.monthlyData)return;
  Object.keys(DATA.monthlyData).forEach(k=>{
    const md=DATA.monthlyData[k]; if(!(md&&md.aportes&&md.aportes[m.id]===true))return;
    const pagado=aporteBrutoKey(m,k);
    if(!DATA.extras)DATA.extras={}; if(!DATA.extras[m.id])DATA.extras[m.id]={};
    DATA.extras[m.id][k]={monto:pagado-nuevoBase};
  });
}
function saveCicloYAporte(mid){
  const cEl=document.querySelector(".l-ci-opt.active"), aEl=document.querySelector(".l-ap-opt.active");
  if(!cEl){toast("⛔ Elige la permanencia",3000);return;}
  const c=parseInt(cEl.dataset.ciclo), ap=parseInt(aEl?aEl.dataset.ap:"50");
  const m=DATA.members.find(x=>x.id===mid); if(!m)return;
  if(m.ciclo!=null){
    if(m.ciclo===0&&c!==0){toast("⛔ No se puede bajar desde permanencia indefinida",3500);return;}
    if(c!==0&&c<m.ciclo){toast("⛔ La permanencia no se puede bajar (Maestro PE-3)",3500);return;}
  }
  // v45.1 (PE-5): retirar el beneficio guardado solo si amplía la permanencia
  const rEl=document.getElementById("ci-retira"); let retira=false;
  if(rEl&&rEl.dataset.on==="1"){
    const amplia=(m.ciclo!=null&&m.ciclo>0&&(c===0||c>m.ciclo));
    if(!amplia){toast("⛔ Para retirar el beneficio sin salir tiene que ampliar la permanencia (Maestro PE-5)",4000);return;}
    const rp=retiradaPosible(m); if(rp&&rp.motivo==="fin"){nuevaRetirada(m,rp.finIdx,"fin");retira=true;}
  }
  const avEl=document.getElementById("ci-aval"); // v45.1: quien lo recomendó = su aval (GE-1)
  if(avEl){ if(avEl.value)m.referidoPor=avEl.value; else delete m.referidoPor; }
  // v46.56 · AY-10 (compromiso): con una ayuda recibida gracias a su aporte de 100 € o más y sin terminar, el aporte no baja
  if(ap<REGLAS.APORTE_ALTO&&ap<aporteHabitualDe(m)&&ayudasConCompromiso(m).length){toast(`⛔ ${m.name.split(" ")[0]} devuelve una ayuda recibida gracias a su aporte de ${REGLAS.APORTE_ALTO} €: no puede bajarlo hasta la última cuota (Maestro AY-10)`,5500);return;}
  const volver=MODAL&&MODAL.volver; // v45.28: venía de una ayuda bloqueada por la permanencia
  fijarAportesPagados(m,ap);
  m.ciclo=c;
  m.aporte=ap;
  closeModal();save();toast(retira?"Permanencia ampliada ✓ · retirada del beneficio anotada":volver?"Permanencia actualizada ✓ · sigue con la ayuda":"Permanencia y aporte actualizados ✓");render();
  if(volver)volverAAyuda(volver);
}

// ── CAMBIAR AVALISTA (solo terceros) ─────────────────────────────────────
// Reasigna el aval VIVO (m.ref = avalistaId) de un tercero ya existente a otro
// asociado activo. NO toca avalistaEnConcesion de las ayudas ya concedidas —
// es una foto histórica congelada (ver addLoanSubmit/addCierreLoanSubmit).
function avalistaFormHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid);
  if(!m)return "";
  const asocActivos=DATA.members.filter(x=>x.type==="asociado"&&x.joinMonth&&activoEnReporte(x)).sort((a,b)=>a.name.localeCompare(b.name));
  const actual=m.ref?DATA.members.find(x=>x.id===m.ref):null;
  const actualFueraDeLista=actual&&!asocActivos.some(a=>a.id===actual.id);
  return`<div class="modal-title">🤝 Cambiar avalista — ${escH(m.name)}</div>
  ${actualFueraDeLista?`<div style="font-size:12px;color:#B08D3E;margin-bottom:8px">Avalista actual (${escH(actual.name)}) ya no está activo. Se mantiene si no cambias la selección.</div>`:""}
  <label class="m-label">Avalista (asociado)</label>
  <select id="av-sel" class="m-select" style="margin-bottom:14px">
    <option value="">Sin avalista</option>
    ${actualFueraDeLista?`<option value="${esc(actual.id)}" selected>${escH(actual.name)} (inactivo)</option>`:""}
    ${asocActivos.map(a=>`<option value="${esc(a.id)}" ${a.id===m.ref?"selected":""}>${escH(a.name)}</option>`).join("")}
  </select>
  <button class="m-primary" onclick="saveAvalista('${esc(m.id)}')">Guardar cambios</button>`;
}
function saveAvalista(mid){
  const nuevoId=document.getElementById("av-sel")?.value||null;
  DATA.members.forEach(m=>{if(m.id===mid)m.ref=nuevoId;});
  closeModal();save();toast("Avalista actualizado ✓");render();
}

// ── APORTES TEMPORALES AL FONDO (AT-1…AT-4 · Maestro v19.07) ────────────────
// El aportante deja de 100 a 2.000 € para una ayuda que lo necesita y elige el plazo: 1, 2 o 3 meses.
// Al final del plazo recupera su capital + 5 % por cada mes (2.000 € → 2.100 / 2.200 / 2.300 €).
// Se guardan en DATA.aportesPuntuales[mid]. v46.81: el plazo ya funciona (antes 1/3/5 y siempre al mes
// siguiente), aviso y dos toques antes de guardar, «← Volver» y «Cancelar», y en la ficha «Corregir» y
// «Anular» (registrado por error: queda anulado:true con fecha, no se borra, GE-2; _puntVivos en js/reglas.js).
function _puntCalc(cap,mes,anio,plazo){
  plazo=REGLAS.APORTE_TEMPORAL_PLAZOS.includes(plazo)?plazo:REGLAS.APORTE_TEMPORAL_PLAZOS[0];
  const ret=Math.round(cap*REGLAS.RETORNO_PUNTUAL*plazo);
  let di=MONTHS.indexOf(mes)+plazo, dy=anio; while(di>11){di-=12;dy++;}
  return {capital:cap,retorno:ret,total:cap+ret,plazo,mes,anio,mesDev:MONTHS[di],anioDev:dy};
}
function _puntTxtMes(mes,anio){ return (MONTHS_FULL[MONTHS.indexOf(mes)]||mes).toLowerCase()+" "+anio; }
function _puntAviso(c){ return `Entrega en ${_puntTxtMes(c.mes,c.anio)} · se devuelven ${fmtEur(c.total)} € en ${_puntTxtMes(c.mesDev,c.anioDev)}`; } // espacio fijo: «2.100 €» nunca se parte
function _puntFecha(iso){ const x=String(iso||"").match(/^(\d{4})-(\d{2})-(\d{2})$/); return x?x[3]+"/"+x[2]+"/"+x[1]:String(iso||""); }
function _puntDe(mid,i){ const arr=DATA.aportesPuntuales&&DATA.aportesPuntuales[mid]; return arr&&arr[i]||null; }
// Por qué no se puede corregir ni anular (null = sí se puede): devuelto, anulado o con un mes cerrado.
function _puntBloqueo(ap){
  if(!ap)return "No encuentro ese aporte.";
  if(ap.anulado)return "Este aporte ya está anulado.";
  if(ap.devuelto)return "Ya está devuelto: para cambiarlo, márcalo antes como activo.";
  for(const [mm,yy] of [[ap.mes,ap.anio],[ap.mesDev,ap.anioDev]]){
    if(mesCerrado(getMesKey(mm,yy)))return `${MONTHS_FULL[MONTHS.indexOf(mm)]} ${yy} está cerrado. Para cambiarlo, reábrelo en Cobros.`;
  }
  return null;
}
function puntualFormHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid);
  if(!m)return "";
  const ed=MODAL.edit!=null?_puntDe(m.id,MODAL.edit):null;
  const pl=ed?ed.plazo:REGLAS.APORTE_TEMPORAL_PLAZOS[0];
  const cap0=ed?ed.capital:(MODAL.prefill?+MODAL.prefill:0);
  const c0=cap0?_puntCalc(cap0,ed?ed.mes:DATA.reportMonth,ed?ed.anio:DATA.reportYear,pl):null;
  const fila=(lbl,id,v,st)=>`<div style="display:flex;flex-wrap:wrap;gap:2px 10px;padding:3px 0${st||""}"><span style="flex:1 1 9rem;min-width:0">${lbl}</span><span id="${id}" style="margin-left:auto;font-weight:800">${v}</span></div>`;
  return`<button class="sim-volver" onclick="puntualVolver()" aria-label="Volver a la pantalla anterior">← Volver</button>
<div class="modal-title">🏦 ${ed?"Corregir aporte temporal":"Aporte temporal"} — ${escH(m.name)}</div>
<p style="font-size:13px;color:var(--muted);margin-bottom:14px;line-height:1.45">${ed?`Ahora está así: <b>${escH(_puntAviso(ed))}</b>. Cambia lo que esté mal y guarda.`:`Deja de ${REGLAS.APORTE_TEMPORAL_MIN} a ${_miles(REGLAS.APORTE_TEMPORAL_MAX)} € para una ayuda que lo necesita. Elige el plazo: al final recupera su dinero más un 5 % por cada mes (AT-1, AT-4).`}</p>
<label class="m-label">Mes de entrega</label>
<div onchange="puntualCalc()">${selectorMesAnio("pu-mes","pu-anio",ed?ed.mes:null,ed?ed.anio:null)}</div>
<label class="m-label">Capital aportado (€) — entre ${REGLAS.APORTE_TEMPORAL_MIN} y ${_miles(REGLAS.APORTE_TEMPORAL_MAX)} (AT-1)</label>
<input id="pu-monto" class="m-input" type="number" inputmode="numeric" min="${REGLAS.APORTE_TEMPORAL_MIN}" max="${REGLAS.APORTE_TEMPORAL_MAX}" step="1" placeholder="500" style="font-size:1.25rem;font-weight:700" oninput="puntualCalc()"${cap0?` value="${cap0}"`:""}>
<label class="m-label">¿Cuánto tiempo? (lo elige quien lo pone · AT-4)</label>
<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px">
${REGLAS.APORTE_TEMPORAL_PLAZOS.map(p=>`  <button class="m-opt pu-pl-opt${p===pl?" active":""}" data-pl="${p}" style="flex:1 1 5.5rem" onclick="puntualPlazo(this)">${p} ${p===1?"mes":"meses"}</button>`).join("\n")}
</div>
<div id="pu-calc" style="background:var(--primary-light,#ECF1ED);border:1px solid #CDE0D4;border-radius:12px;padding:14px;margin-bottom:12px;font-size:14px">
  ${fila("Capital aportado","pu-cap",c0?fmtEur(c0.capital)+" €":"— €")}
  ${fila(`Retorno (<span id="pu-pct">${5*pl}</span> %)`,"pu-ret",c0?fmtEur(c0.retorno)+" €":"— €",";color:#2D6A4F")}
  ${fila("<b>Total a devolver</b>","pu-tot",c0?fmtEur(c0.total)+" €":"— €",";border-top:1px solid #CDE0D4;margin-top:6px;padding-top:6px")}
</div>
<div id="pu-aviso" role="status" aria-live="polite" style="font-size:14px;font-weight:700;color:#1B4332;background:#FFF8EC;border:1.5px solid #E8C88A;border-radius:12px;padding:10px 12px;margin-bottom:14px;line-height:1.45${c0?"":";display:none"}">${c0?escH(_puntAviso(c0)):""}</div>
<button id="pu-guardar" class="m-primary" onclick="puntualGuardar('${esc(m.id)}')">${ed?"Guardar la corrección":"Guardar aporte temporal"}</button>
<button onclick="closeModal()" style="width:100%;margin-top:8px;min-height:48px;padding:10px;border-radius:14px;background:var(--bg);color:var(--dark);font-size:14px;font-weight:700;border:2px solid var(--border);cursor:pointer;font-family:inherit">Cancelar</button>`;
}
function _puntLeer(){
  return {cap:parseInt(document.getElementById("pu-monto")?.value)||0,
    mes:document.getElementById("pu-mes")?.value||DATA.reportMonth,
    anio:parseInt(document.getElementById("pu-anio")?.value)||DATA.reportYear,
    plazo:parseInt(document.querySelector(".pu-pl-opt.active")?.dataset.pl||"1")};
}
function puntualPlazo(btn){ document.querySelectorAll('.pu-pl-opt').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); puntualCalc(); }
// Cualquier cambio en el formulario vuelve a pedir los dos toques (el aviso siempre dice lo que se va a guardar).
function puntualCalc(){
  const f=_puntLeer(), c=_puntCalc(f.cap,f.mes,f.anio,f.plazo);
  const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v;};
  set("pu-pct",5*c.plazo);
  set("pu-cap",f.cap?fmtEur(c.capital)+" €":"— €"); set("pu-ret",f.cap?fmtEur(c.retorno)+" €":"— €"); set("pu-tot",f.cap?fmtEur(c.total)+" €":"— €");
  const av=document.getElementById("pu-aviso");
  if(av){ av.style.display=f.cap?"":"none"; av.textContent=f.cap?_puntAviso(c):""; av.style.borderColor="#E8C88A"; }
  const btn=document.getElementById("pu-guardar");
  if(btn&&btn.dataset.conf){ delete btn.dataset.conf; btn.textContent=MODAL&&MODAL.edit!=null?"Guardar la corrección":"Guardar aporte temporal"; }
}
function puntualVolver(){
  if(MODAL&&MODAL.volver)openModal('soltemporal',{sol:MODAL.volver.sol,falta:MODAL.volver.falta});
  else closeModal();
}
function puntualGuardar(mid){
  const f=_puntLeer();
  if(f.cap<REGLAS.APORTE_TEMPORAL_MIN||f.cap>REGLAS.APORTE_TEMPORAL_MAX){ toast(`El capital debe estar entre ${REGLAS.APORTE_TEMPORAL_MIN} y ${_miles(REGLAS.APORTE_TEMPORAL_MAX)} € (AT-1)`,4000); return; }
  if(_mesBloqueado(getMesKey(f.mes,f.anio)))return;
  const c=_puntCalc(f.cap,f.mes,f.anio,f.plazo);
  const ed=MODAL&&MODAL.edit!=null?_puntDe(mid,MODAL.edit):null;
  if(MODAL&&MODAL.edit!=null){
    const b=_puntBloqueo(ed); if(b){ toast(b,4500); return; }
    if(["capital","plazo","mes","anio"].every(k=>ed[k]===c[k])){ toast("No has cambiado nada"); return; }
  }
  // 1.er toque: el aviso dice exactamente lo que se va a guardar; 2.º toque: guarda (regla crítica 5, sin confirm())
  const btn=document.getElementById("pu-guardar");
  if(btn&&!btn.dataset.conf){
    btn.dataset.conf="1"; btn.textContent="✅ Sí, es correcto: guardar";
    const av=document.getElementById("pu-aviso");
    if(av){ av.style.display=""; av.style.borderColor="#C0492C";
      av.innerHTML=ed?`Antes: ${escH(_puntAviso(ed))}<br>Ahora: ${escH(_puntAviso(c))}<br>¿Es correcto?`:`${escH(_puntAviso(c))}<br>¿Es correcto?`; }
    return;
  }
  if(!DATA.aportesPuntuales)DATA.aportesPuntuales={};
  if(!DATA.aportesPuntuales[mid])DATA.aportesPuntuales[mid]=[];
  if(ed){
    (ed.cambios=ed.cambios||[]).push({fecha:_fechaHoyISO(),antes:{capital:ed.capital,retorno:ed.retorno,total:ed.total,plazo:ed.plazo,mes:ed.mes,anio:ed.anio,mesDev:ed.mesDev,anioDev:ed.anioDev}});
    Object.assign(ed,c);
    closeModal();save();toast("Aporte temporal corregido ✓");render();
    return;
  }
  DATA.aportesPuntuales[mid].push({id:"ap"+Date.now(),...c,devuelto:false});
  closeModal();save();toast("Aporte temporal registrado ✓");render();
}
// Mantener el nombre antiguo por si algún botón viejo lo llama: ahora pasa por los dos toques.
function savePuntual(mid){ puntualGuardar(mid); }
function puntualCorregir(mid,i){ const b=_puntBloqueo(_puntDe(mid,i)); if(b){ toast(b,4500); return; } openModal('puntual',{mid,edit:i}); }
function puntualAnularPedir(mid,i){ const b=_puntBloqueo(_puntDe(mid,i)); if(b){ toast(b,4500); return; } DESP["puanu-"+mid+"-"+i]=true; render(); }
function puntualAnular(mid,i){
  const ap=_puntDe(mid,i), b=_puntBloqueo(ap); if(b){ toast(b,4500); return; }
  const mo=String((document.getElementById("puanu-mot-"+mid+"-"+i)||{}).value||"").trim().slice(0,200);
  ap.anulado=true; ap.anuladoEl=_fechaHoyISO(); if(mo)ap.motivo=mo;
  delete DESP["puanu-"+mid+"-"+i];
  save();toast("Aporte anulado ✓ Ya no cuenta en la caja ni en lo que se le debe");render();
}
function togglePuntualDevuelto(mid,idx){
  const arr=DATA.aportesPuntuales&&DATA.aportesPuntuales[mid];
  if(!arr||!arr[idx]||arr[idx].anulado)return;
  arr[idx].devuelto=!arr[idx].devuelto;
  save();toast(arr[idx].devuelto?"Marcado como devuelto ✓":"Marcado como activo ✓");render();
}
// ── Modal "Dar de baja" (dos pasos: elegir mes → confirmar cifras). Solo cablea la
//    interfaz; toda la lógica vive en devolucionBaja/darDeBaja/motivoBloqueoBaja. ──
function bajaFormHTML(){
  const m=DATA.members.find(x=>x.id===MODAL.mid);
  if(!m)return "";
  const bloqueo=motivoBloqueoBaja(m);
  if(bloqueo){ // avalista de una ayuda activa → se muestra el bloqueo, no se puede continuar
    return `<div class="modal-title">🚪 Salida — ${escH(m.name)}</div>
      <div style="background:#FDF0EE;border:2px solid #C0492C;border-radius:12px;padding:14px;font-size:13px;color:#7A2418;margin:10px 0 16px;line-height:1.55">⛔ ${escH(bloqueo)}</div>
      <button class="m-primary" onclick="closeModal()">Entendido</button>`;
  }
  const hoyIdx=_idxMes(DATA.reportMonth,DATA.reportYear);
  if(MODAL.bajaStep!==2){ // paso 1: último mes que aporta y mes en que avisó
    const u=_mesDeIdx(MODAL.bajaUltimoIdx!=null?MODAL.bajaUltimoIdx:hoyIdx);
    const fin=finPermanenciaIdx(m);
    return `<div class="modal-title">🚪 Salida — ${escH(m.name)}</div>
      ${fin!=null?`<div style="font-size:12.5px;color:var(--muted);margin:-4px 0 10px">Su permanencia de ${m.ciclo} meses termina en ${_txtIdx(fin)}.</div>`:m.ciclo===0?`<div style="font-size:12.5px;color:var(--muted);margin:-4px 0 10px">Permanencia indefinida.</div>`:""}
      <label class="m-label">Último mes que aporta</label>
      ${selectorMesAnio("baja-mes","baja-anio",u.mes,u.anio)}
      <label class="m-label">Mes en que avisó</label>
      ${(()=>{ const a=MODAL.bajaAvisoIdx!=null?_mesDeIdx(MODAL.bajaAvisoIdx):{mes:DATA.reportMonth,anio:DATA.reportYear}; return selectorMesAnio("baja-am","baja-aa",a.mes,a.anio); })()}
      <div style="font-size:12px;color:var(--muted);margin:2px 0 16px;line-height:1.4">Se le paga entre el día 5 y el 10 del mes siguiente a su último aporte. Al continuar verás las cifras antes de confirmar.</div>
      <button class="m-primary" onclick="bajaContinuar()">Continuar</button>
      <button onclick="closeModal()" style="width:100%;padding:10px;margin-top:8px;border:none;background:transparent;color:var(--muted);font-size:13px;cursor:pointer">Cancelar</button>`;
  }
  // paso 2: cifras con las reglas v18
  const ult=MODAL.bajaUltimoIdx, aviso=MODAL.bajaAvisoIdx;
  const d=salidaV18(m,ult), armed=!!MODAL.bajaArmed;
  const minUlt=d.tipo==="fin"?null:aviso+d.avisoMeses-1;
  const corto=minUlt!=null&&ult<minUlt;
  const fila=(t,v,st)=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:3px 0;${st||""}"><span>${t}</span><b style="white-space:nowrap">${v}</b></div>`;
  const tipoTxt=d.tipo==="fin"?`🏁 <b>Termina su permanencia</b> de ${m.ciclo} meses (Maestro PE-5): recupera sus aportes y todo el beneficio que no haya retirado.`
    :d.tipo==="anticipada"?`🚪 <b>Sale antes de terminar</b> su permanencia (Maestro SA-2): recupera sus aportes y el beneficio de los años completos (12 aportes pagados cada uno).`
    :`🚪 <b>Sale de la permanencia indefinida</b> (Maestro SA-1): recupera sus aportes y el beneficio de los años completos (12 aportes pagados cada uno).`;
  let h=`<div class="modal-title">🚪 Confirmar salida — ${escH(m.name)}</div>
    ${MODAL.petSalida?(()=>{ const pp=permPeticiones().find(x=>x.id===MODAL.petSalida); return pp?`<div style="background:#EAF2EE;border-radius:10px;padding:8px 10px;font-size:13px;color:#1B4332;margin:0 0 10px;line-height:1.45">📱 La pidió desde su app el <b>${_permFecha(pp.creada)}</b>: cuenta como aviso de ${_txtIdx(permAvisoIdx(pp.creada))} (SA-1). 🗣️ ¿Has hablado con ${escH(String(m.name).trim().split(" ")[0])} de ampliar o pausar?</div>`:""; })():""}
    <div style="font-size:13.5px;line-height:1.5;color:var(--dark);margin:2px 0 10px">${tipoTxt}</div>
    <div style="background:#FFF8F0;border:1px solid #F5D5B0;border-radius:12px;padding:12px 14px;font-size:13.5px;color:#5A3A1E;margin:0 0 12px;line-height:1.45">
      ${fila(`Aportes pagados (${d.nPagados})`,fmtEur(d.capital)+" €")}
      ${fila("Beneficio generado",fmtEur(d.generado)+" €")}
      ${d.tipo!=="fin"?fila(`Conserva el de ${d.anios} año${d.anios===1?"":"s"} completo${d.anios===1?"":"s"}`,fmtEur(d.conservado)+" €"):""}
      ${d.perdido>0?fila("Pierde (año a medias, queda en el fondo)",fmtEur(d.perdido)+" €","color:#9A6A4A;font-size:12.5px"):""}
      ${d.retirado>0?fila("Ya retirado antes","−"+fmtEur(d.retirado)+" €"):""}
      ${fila("Beneficio que se le paga",fmtEur(d.aPagar)+" €")}
      ${d.ayuda.n>0?fila(`Su ayuda pendiente (${d.ayuda.n} cuota${d.ayuda.n>1?"s":""}: capital + 5 %; quedan saldadas)`,"−"+fmtEur(d.ayuda.importe)+" €","color:#A63A20"):""}
      ${d.ayuda.n>0?(()=>{const cb=Math.min(d.aPagar,d.ayuda.importe), ca=Math.min(d.capital,d.ayuda.importe-cb), falta=_r2(d.ayuda.importe-cb-ca);
        return `<div style="font-size:12.5px;color:#7A2418;margin:2px 0 4px;line-height:1.45">Se cubre primero con su beneficio (${fmtEur(cb)} €), después con sus aportes (${fmtEur(ca)} €)${falta>0?` y faltan <b>${fmtEur(falta)} €</b>: ${destinoFaltaTexto(m)}`:""}.</div>`;})():""}
      ${fila(d.total>=0?"Recibe":"Falta por cubrir",fmtEur(Math.abs(d.total))+" €","border-top:1px solid #F0D2B0;margin-top:4px;padding-top:6px;font-size:15px")}
      <div style="font-size:12.5px;margin-top:4px">${d.total>=0?`Se paga <b>${escH(MODAL.desdePausa?(()=>{const p=(m.pausas||[]).find(x=>x.id===MODAL.desdePausa);return p?"del 5 al 10 de "+_txtIdx(p.desde+p.meses):d.fechaPago;})():d.fechaPago)}</b>.${MODAL.desdePausa?" No vuelve de su pausa: cuenta hasta su último aporte antes de la pausa y la pausa sirve de aviso (Maestro PE-8).":""}`:`Su beneficio y sus aportes no cubren la ayuda: lo que falta ${destinoFaltaTexto(m)} (Maestro SA-10).`}</div>
    </div>`;
  if(d.tipo!=="fin")h+=`<div style="background:${corto?"#FDF0EE":"#F4F7F5"};border:1.5px solid ${corto?"#C0492C":"#C9DCCF"};border-radius:12px;padding:10px 12px;font-size:13px;color:${corto?"#7A2418":"#2E4A3A"};margin-bottom:12px;line-height:1.45">
      Aviso: <b>${d.avisoMeses} mes${d.avisoMeses>1?"es":""}</b> (Maestro SA-1: vale para este mes si avisa hasta el día ${REGLAS.AVISO_DIA_CORTE}; desde el ${REGLAS.AVISO_DIA_CORTE+1}, para el siguiente). Avisó en ${_txtIdx(aviso)}${corto?`: su último aporte debería ser, como pronto, el de <b>${_txtIdx(minUlt)}</b>. Solo si lo aceptas como coordinador.`:" ✓"}</div>`;
  // v45.1 (SA-10, decisión de Ángel 03/10/2026): con una ayuda pendiente la salida no es automática
  const negociar=d.ayuda.n>0&&!MODAL.bajaNegociado;
  if(d.ayuda.n>0)h+=`<div style="background:#FDF0EE;border:1.5px solid #C0492C;border-radius:12px;padding:12px;font-size:13px;color:#5A2418;margin-bottom:12px;line-height:1.5">
      ⚠️ <b>Tiene una ayuda pendiente: la salida no es automática</b> (Maestro SA-10). Antes:<br>
      1. Negociar que siga: aplazamiento, pausa de aportes (PE-8), ampliar la permanencia o lo que sea mejor.<br>
      2. Si ya cumplió sus primeros 12 meses: cubrir la ayuda con su beneficio acumulado, sin salir.<br>
      3. Si no se puede: sale y la ayuda se cancela con sus aportes y su beneficio (estas cifras).<br>
      4. Si aun así no alcanza: lo que falte ${destinoFaltaTexto(m)}.
      ${negociar?`<button onclick="MODAL.bajaNegociado=true;render()" style="width:100%;margin-top:10px;padding:10px;border-radius:10px;border:1.5px solid #C0492C;background:#fff;color:#A63A20;font-size:13.5px;font-weight:700;cursor:pointer">Ya se negoció: no puede seguir</button>`:`<div style="margin-top:6px;font-weight:700">✓ Negociado: no puede seguir.</div>`}</div>`;
  if(ult>=hoyIdx)h+=`<div style="font-size:12px;color:var(--muted);margin-bottom:12px;line-height:1.4">Cuenta los aportes ya cobrados. Las cifras se actualizan solas con los que cobres hasta su último mes y se fijan al marcar la devolución como pagada (Histórico).</div>`;
  if(!negociar)h+=`<button class="m-primary" style="${armed?"background:#C0492C":""}" onclick="${armed?`confirmarBaja('${esc(m.id)}')`:"MODAL.bajaArmed=true;render()"}">${armed?"⚠️ Pulsa de nuevo para CONFIRMAR la salida":corto?"Confirmar con aviso más corto":"Anotar la salida"}</button>
`;
  h+=`<button onclick="MODAL.bajaStep=1;MODAL.bajaArmed=false;render()" style="width:100%;padding:10px;margin-top:8px;border:none;background:transparent;color:var(--muted);font-size:13px;cursor:pointer">← Cambiar meses</button>`;
  return h;
}
function bajaContinuar(){
  const ult=_idxMes(document.getElementById("baja-mes").value,parseInt(document.getElementById("baja-anio").value));
  const av=_idxMes(document.getElementById("baja-am").value,parseInt(document.getElementById("baja-aa").value));
  const m=DATA.members.find(x=>x.id===MODAL.mid);
  if(m&&m.joinMonth&&ult<_idxMes(m.joinMonth,m.joinYear)){toast("⛔ El último mes no puede ser anterior a su entrada",3500);return;}
  if(ult<av-1){toast("⛔ El último mes no puede ser anterior al aviso",3500);return;}
  MODAL.bajaUltimoIdx=ult; MODAL.bajaAvisoIdx=av; MODAL.bajaStep=2; MODAL.bajaArmed=false; render();
}
function confirmarBaja(mid){
  const m=DATA.members.find(x=>x.id===mid);
  if(!m)return;
  const r=darDeBajaV18(m,MODAL.bajaUltimoIdx,MODAL.bajaAvisoIdx);
  if(!r.ok){ closeModal(); toast(r.motivo||"No se pudo anotar la salida"); return; }
  if(MODAL.desdePausa){ const p=(m.pausas||[]).find(x=>x.id===MODAL.desdePausa); // v45.33: se paga el mes siguiente al último de pausa
    if(p&&m.baja){ const pg=_mesDeIdx(p.desde+p.meses); m.baja.pagoMonth=pg.mes; m.baja.pagoYear=pg.anio; m.baja.fechaPago="del 5 al 10 de "+_txtIdx(p.desde+p.meses); m.baja.desdePausa=true; p.cierre="salida"; } }
  if(MODAL.petSalida)permSalidaAnotada(MODAL.petSalida,m); // v46.83 · GE-9: la pidió desde su app
  save(); toast(m.name+": salida anotada ✓");
  if(m.baja&&m.baja.v18)openModal('salida_ok',{mid:m.id}); else closeModal(); // v45.31: resumen para enviárselo
}

function previewFormHTML(){
  const m=MODAL.member;
  return`<div class="modal-title">👁️ Vista previa — ${escH(m.name)}</div>
<div class="preview-text">${escH(mText(m))}</div>
<button class="copy-full-btn" onclick="copyText(mText(DATA.members.find(x=>x.id==='${esc(m.id)}')),null);closeModal()">📋 Copiar y cerrar</button>`;
}

function memberFormHTML(){
  const pr=MODAL.preset||"asociado";
  // Solo asociados ACTIVOS pueden avalar (regla del Documento Maestro Interno).
  const asocActivos=DATA.members.filter(m=>m.type==="asociado"&&m.joinMonth&&activoEnReporte(m)).sort((a,b)=>a.name.localeCompare(b.name));
  return`<div class="modal-title">${pr==="tercero"?"Nuevo tercero":"Nuevo asociado"}</div>
${MODAL.sol?`<div style="font-size:12.5px;color:#1B4332;background:#EEF7F1;border-radius:9px;padding:7px 10px;margin-bottom:10px">📝 Es nueva: primero se da de alta y después se abre su ayuda ya rellena.</div>`:""}
<input id="m-name" class="m-input" placeholder="Nombre completo" value="${MODAL.solNombre?escH(MODAL.solNombre):""}" oninput="altaNombreCambio()">
<div id="m-tilde">${(()=>{const s=sugerenciaTildes(MODAL.solNombre||"");return s?`<div class="tilde-sug"><span>¿Quieres decir <b>${escH(s)}</b>?</span><button type="button" onclick="tildeAplicar('m-name','m-tilde')">Sí, corregir</button></div>`:"";})()}</div>
<div id="m-conv">${_altaConvHTML(MODAL.solNombre||"",pr)}</div>
<input id="m-phone" class="m-input" type="tel" inputmode="tel" placeholder="Teléfono (WhatsApp) · opcional">
<div style="display:flex;gap:8px;margin-bottom:12px">
<button class="m-opt ${pr==="asociado"?"active":""}" data-type="asociado" onclick="this.classList.add('active');this.nextElementSibling.classList.remove('active');document.getElementById('m-ref-wrap').style.display='none';document.getElementById('m-refdo-wrap').style.display='block';altaNombreCambio();altaGrupoCambio()">👥 Asociado</button>
<button class="m-opt ${pr==="tercero"?"active":""}" data-type="tercero" onclick="this.classList.add('active');this.previousElementSibling.classList.remove('active');document.getElementById('m-ref-wrap').style.display='block';document.getElementById('m-refdo-wrap').style.display='none';altaNombreCambio();altaGrupoCambio()">🤝 Tercero</button>
</div>
<div id="m-ref-wrap" style="display:${pr==="tercero"?"block":"none"}"><select id="m-ref" class="m-select" onchange="altaGrupoCambio()"><option value="">Avalista (asociado)…</option>${asocActivos.map(m=>`<option value="${esc(m.id)}"${MODAL.solAval===m.id?" selected":""}>${escH(m.name)}</option>`).join("")}</select></div>
<div id="m-refdo-wrap" style="display:${pr==="tercero"?"none":"block"};margin-bottom:12px">
<label class="m-label">Permanencia (obligatoria)</label>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">${_opcionesHTML("l-ci-opt","ciclo",PERM_OPCIONES,null,permEtiqueta)}</div>
<label class="m-label">Aporte habitual</label>
<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px">${_opcionesHTML("l-ap-opt","ap",APORTE_OPCIONES,50,v=>v+" €")}</div>
<label class="m-label">🎁 ¿Quién lo trajo? Es su aval (obligatorio para personas nuevas, GE-1)</label>
<select id="m-refdo" class="m-select" onchange="altaReferidoCambio();altaGrupoCambio()"><option value="">— Nadie / no aplica —</option>${asocActivos.map(m=>`<option value="${esc(m.id)}"${MODAL.solAval===m.id?" selected":""}>${escH(m.name)}</option>`).join("")}</select>
<div id="m-bono-wrap" style="display:none;margin-top:10px;background:#FBF3DC;border:1px solid #EAD9A0;border-radius:12px;padding:10px 12px">
<label class="m-label" style="color:#7A5A12">Mes en que se aplica el bono de 10 €</label>
<select id="m-bono-mes" class="m-select"></select>
<div id="m-bono-hint" style="font-size:12px;color:#7A5A12;margin-top:6px;line-height:1.4"></div>
</div>
</div>
<label class="m-label">👥 Grupo · ¿a quién le entrega lo de cada mes? (obligatorio)</label>
<select id="m-grupo" class="m-select" style="margin-bottom:4px" onchange="this.dataset.mano='1';altaGrupoCambio()">${(()=>{const s=_altaGrupoSugerido(pr,MODAL.solAval||"");return altaGrupoOpcionesHTML(pr,s);})()}</select>
<div id="m-grupo-hint" style="font-size:12px;color:var(--muted);margin-bottom:14px;min-height:4px">${_altaGrupoSugerido(pr,MODAL.solAval||"")?"Propuesto. Puedes cambiarlo.":""}</div>
<button class="m-primary" onclick="addMemberSubmit()">Añadir</button>`;
}

function cierreLoanFormHTML(){
  const rm=DATA.reportMonth, ry=DATA.reportYear;
  // siguiente mes para 1ª cuota
  const ni=(MONTHS.indexOf(rm)+1)%12;
  const ny=MONTHS.indexOf(rm)===11?ry+1:ry;
  const asoc=DATA.members.filter(m=>m.type==="asociado"&&activoEnReporte(m)).sort((a,b)=>a.name.localeCompare(b.name));
  const terc=DATA.members.filter(m=>m.type==="tercero").sort((a,b)=>a.name.localeCompare(b.name));
  const sol=MODAL.sol?(DATA.solicitudes||[]).find(x=>x.id===MODAL.sol):null; // v45.14
  const R=MODAL.restore||null; // v45.28: vuelve de ampliar la permanencia con los datos que tenía
  const selMid=R?R.mid:(sol?sol.mid:null), valCap=R?R.cap:(sol?sol.capital:""), valN=R?parseInt(R.n):(sol?sol.cuotas:3), valEnt=R?R.ent:(sol?sol.grupoGid:"");
  const grs=gruposCierre().map(g=>({g,p:DATA.members.find(m=>m.id===g.principalId)})).filter(x=>x.p);
  return`<div class="modal-title">🤝 Ayuda aprobada${sol?"":" en la reunión"}</div>
${sol?`<div style="font-size:12.5px;color:#1B4332;background:#EEF7F1;border-radius:9px;padding:7px 10px;margin-bottom:10px">📝 Rellenado con la solicitud de <b>${escH(sol.nombre)}</b></div>`:""}
<label class="m-label">¿A quién?</label>
<select id="cl-mid" class="m-select" style="margin-bottom:12px;font-size:15px" onchange="clCuotasAjustar();updateCierreLoanPreview()">
  <optgroup label="Asociados">${asoc.map(m=>`<option value="${esc(m.id)}"${selMid===m.id?" selected":""}>${escH(m.name)}</option>`).join("")}</optgroup>
  <optgroup label="Terceros">${terc.map(m=>`<option value="${esc(m.id)}"${selMid===m.id?" selected":""}>${escH(m.name)}</option>`).join("")}</optgroup>
</select>
<label class="m-label">Capital (€)</label>
<input id="cl-cap" class="m-input" type="number" placeholder="500" style="font-size:20px;font-weight:700" oninput="updateCierreLoanPreview()"${valCap!==""&&valCap!=null?` value="${escH(String(valCap))}"`:""}>
<label class="m-label">Nº cuotas</label>
<select id="cl-n" class="m-select" style="margin-bottom:12px;font-size:16px;font-weight:700" onchange="updateCierreLoanPreview()">${opcionesCuotasHTML(cuotasMaxPara(DATA.members.find(x=>x.id===(selMid||(asoc[0]||{}).id))||null,null,valN),valN)}</select><!-- v46.68: se ajusta al elegir la persona (clCuotasAjustar) -->
<div style="font-size:12px;color:var(--muted);margin-bottom:12px">Otorgada en <b>${rm} ${ry}</b> · 1ª cuota en <b>${MONTHS[ni]} ${ny}</b></div>
${grs.length?`<label class="m-label">¿Quién entrega el dinero?</label>
<select id="cl-entrega" class="m-select" style="margin-bottom:12px;font-size:15px"><option value="">Yo</option>${grs.map(({g,p})=>`<option value="${esc(g.id)}"${valEnt&&valEnt===g.id?" selected":""}>${escH(p.name.split(" ")[0])} (del cobro de su grupo)</option>`).join("")}</select>`:""}
<div id="cl-preview"></div>
<button class="m-primary" onclick="addCierreLoanSubmit()">Registrar ayuda</button>`;
}
// v46.68: al cambiar la persona, las cuotas que puede elegir (AY-10, AY-1; otorgada en el mes del cierre). Nunca menos de las de su solicitud.
function clCuotasAjustar(){
  const s=document.getElementById("cl-n"), mid=(document.getElementById("cl-mid")||{}).value||""; if(!s)return;
  const sol=MODAL&&MODAL.sol?(DATA.solicitudes||[]).find(x=>x.id===MODAL.sol):null, m=DATA.members.find(x=>x.id===mid)||null;
  const max=cuotasMaxPara(m,null,sol&&sol.mid===mid?sol.cuotas:0), ant=parseInt(s.value||"3");
  s.innerHTML=opcionesCuotasHTML(max,Math.min(ant,max));
}
function updateCierreLoanPreview(){
  const cap=parseInt(document.getElementById("cl-cap")?.value)||0;
  const nn=parseInt(document.getElementById("cl-n")?.value||"3");
  const el=document.getElementById("cl-preview");
  if(!el)return;
  if(cap<=0){el.innerHTML="";return;}
  const{total,cuotas}=ayudaCuotas(cap,nn,DATA.rate);
  const base=cuotas[0],ultima=cuotas[cuotas.length-1];
  const cuotaTxt=(cuotas.length>1&&base!==ultima)?`${fmtEur(base)} € (última ${fmtEur(ultima)} €)`:`${fmtEur(base)} €`;
  const mC=DATA.members.find(x=>x.id===document.getElementById("cl-mid")?.value), cC=_condicionActual(mC);
  const ni=(MONTHS.indexOf(DATA.reportMonth)+1)%12, ny=MONTHS.indexOf(DATA.reportMonth)===11?DATA.reportYear+1:DATA.reportYear;
  const soC=MODAL&&MODAL.sol?(DATA.solicitudes||[]).find(x=>x.id===MODAL.sol):null; // v46.56: AY-8 mira la fecha de la solicitud
  const sinC=soC?{sid:soC.id}:undefined, vC=validarApoyo(mC,cap,nn,cC.tipo,cC.ciclo,{m:MONTHS[ni],y:ny},undefined,soC&&soC.fecha,sinC); // v46.65: la solicitud que se otorga no cuenta
  el.innerHTML=_avisoApoyoHTML(vC)+(vC.bloqueo?botonAmpliarAyudaHTML(mC,cap,nn,{m:MONTHS[ni],y:ny},sinC):"")+`<div style="background:var(--bg);border-radius:12px;padding:12px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--muted)"><span>Capital + retorno (${DATA.rate}% × ${nn})</span><b style="color:var(--dark)">${fmtEur(total)} €</b></div>
    <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--muted);margin-top:4px"><span>Cuota mensual</span><b style="color:var(--warm-txt)">${cuotaTxt}</b></div>
  </div>`;
}
// v46.54: registrar una ayuda aprobada (lo que hacía addCierreLoanSubmit, sin el formulario). La usan «Registrar ayuda»
// y «Otorgar las que alcanzan» (js/ayudas.js): mismo efecto en datos y cuentas. Devuelve el id de la ayuda.
function registrarAyudaAprobada(m,cap,nn,gidEnt,so){
  const mid=m.id, rm=DATA.reportMonth, ry=DATA.reportYear;
  const ni=(MONTHS.indexOf(rm)+1)%12;
  const ny=MONTHS.indexOf(rm)===11?ry+1:ry;
  const rate=DATA.rate;
  const{total,cuotas}=ayudaCuotas(cap,nn,rate);
  const inst=cuotas[0]; // referencia visual (importe de la 1ª cuota); el cálculo real usa l.cuotas
  const pays=[];let mi=ni,yr=ny;
  for(let i=0;i<nn;i++){pays.push({m:MONTHS[mi],y:yr,paid:false});mi++;if(mi>=12){mi=0;yr++;}}
  if(!m.loans)m.loans=[];
  // v46.54: id único aunque se registren varias en el mismo milisegundo («Otorgar las que alcanzan»); misma forma «L»+número
  const usados=new Set(); DATA.members.forEach(x=>[...(x.loans||[]),...(x.closedLoans||[])].forEach(l=>usados.add(l.id)));
  let tl=Date.now(); while(usados.has("L"+tl))tl++;
  const lid="L"+tl;
  // Condición histórica de la ayuda en el momento de concederla (mismo patrón que addLoanSubmit).
  const tipoEnConcesion=m.type;
  const avalId=m.type==="tercero"?(m.ref||so?.avalId):null;
  const avalista=avalId?DATA.members.find(x=>x.id===avalId):null;
  const avalistaEnConcesion=avalista?.name??null;
  const avalistaIdEnConcesion=avalista?.id??null;
  const cicloEnConcesion=(m.ciclo!=null?m.ciclo:null);
  m.loans.push({id:lid,gMonth:rm,gYear:ry,capital:cap,total,n:nn,inst,cuotas,rate,pays,tipoEnConcesion,avalistaEnConcesion,avalistaIdEnConcesion,cicloEnConcesion,...condicionesConcesion(m,cap,nn)});
  if(!m.history)m.history=[];
  m.history.push({gMonth:rm,gYear:ry,capital:cap,lid});
  // v45.14: viene de una solicitud → queda otorgada; si la entrega el principal de un grupo → cuenta del grupo
  if(gidEnt){ _cgW(getMesKey(rm,ry),gidEnt).movs.push({id:"cg"+Date.now()+Math.random().toString(36).slice(2,6),tipo:"ayuda",importe:_r2(cap),fecha:_cgHoy(),mid,lid,nombre:m.name}); }
  if(so){
    if(so&&so.grupoGid&&!_grupoDe(mid)){ const gg=gruposCierre().find(x=>x.id===so.grupoGid); if(gg&&gg.principalId!==mid){ if(!gg.miembros)gg.miembros=[]; gg.miembros.push(mid); } } // v45.15
    if(so&&so.avalId&&m.type==="tercero"&&!m.ref)m.ref=so.avalId; // v45.15
    if(so){ so.estado="otorgada"; so.mid=mid; so.lid=lid; so.mesOtorgada=getMesKey(rm,ry); so.capitalOtorgado=cap; so.cuotasOtorgadas=nn; so.entregaGid=gidEnt||null; so.fechaOtorgada=_cgHoy(); } }
  return lid;
}
function addCierreLoanSubmit(){
  const mid=document.getElementById("cl-mid").value;
  const cap=parseInt(document.getElementById("cl-cap").value)||0;if(cap<=0){alert("Capital inválido");return;}
  const nn=parseInt(document.getElementById("cl-n")?.value||"3");
  const rm=DATA.reportMonth, ry=DATA.reportYear;
  const ni=(MONTHS.indexOf(rm)+1)%12;
  const ny=MONTHS.indexOf(rm)===11?ry+1:ry;
  const m=DATA.members.find(x=>x.id===mid);
  if(!m)return;
  { const soV=MODAL&&MODAL.sol?(DATA.solicitudes||[]).find(x=>x.id===MODAL.sol):null;
    const sinV=soV?{sid:soV.id}:undefined, c=_condicionActual(m), v=validarApoyo(m,cap,nn,c.tipo,c.ciclo,{m:MONTHS[ni],y:ny},undefined,soV&&soV.fecha,sinV); // v46.65: la solicitud que se otorga no cuenta; // v45: mismas reglas que en la ficha
    if(v.bloqueo){ const el=document.getElementById("cl-preview"); if(el)el.innerHTML=_avisoApoyoHTML(v)+botonAmpliarAyudaHTML(m,cap,nn,{m:MONTHS[ni],y:ny},sinV); toast("⛔ No se puede registrar: revisa el aviso",4000); return; }
    if(!confirmarAvalDosToques(v,mid+"|"+cap+"|"+nn,"cl-preview"))return; } // v47.34 · AY-8: dos toques
  const gidEnt=(document.getElementById("cl-entrega")||{}).value||"";
  const so=MODAL&&MODAL.sol?(DATA.solicitudes||[]).find(x=>x.id===MODAL.sol):null;
  const lid=registrarAyudaAprobada(m,cap,nn,gidEnt,so); // v46.54: lo mismo que «Otorgar las que alcanzan» (js/ayudas.js)
  save();MODAL=null;openModal('ayuda_ok',{mid,lid});toast("Ayuda registrada ✓"); // v45.39: resumen y WhatsApp en el mismo paso
}
function loanFormHTML(){
  // Predefinir: mes otorgada = mes en curso (rm/ry); 1ª cuota = mes siguiente (regla del fondo)
  const gm=DATA.reportMonth, gy=DATA.reportYear;
  const gi=MONTHS.indexOf(gm);
  const sm=MONTHS[(gi+1)%12];
  const sy=(gi+1)>=12 ? (gy+1) : gy;
  const yStr=y=>String(y);
  return`<div class="modal-title">Nueva ayuda</div>
<label class="m-label">Capital (€)</label>
<input id="l-cap" class="m-input" type="number" placeholder="500" style="font-size:20px;font-weight:700" oninput="updateLoanPreview()">
<label class="m-label">Nº cuotas</label>
<select id="l-n" class="m-select" style="margin-bottom:12px;font-size:16px;font-weight:700" onchange="updateLoanPreview()">${opcionesCuotasHTML(cuotasMaxPara(DATA.members.find(x=>x.id===MODAL.mid)||null,null,0),3)}</select><!-- v46.68: AY-10 y AY-1 -->
<label class="m-label">Retorno mensual (%)</label>
<input id="l-rate" class="m-input" type="number" value="${DATA.rate}" min="0" step="0.5" style="margin-bottom:12px" oninput="updateLoanPreview()">
<div style="display:flex;gap:8px;margin-bottom:12px">
<div style="flex:1"><label class="m-label">Mes otorgada</label><select id="l-gm" class="m-select" onchange="syncPrimeraCuota()">${MONTHS.map(m=>`<option${m===gm?" selected":""}>${m}</option>`).join("")}</select></div>
<div style="flex:1"><label class="m-label">Año</label><select id="l-gy" class="m-select" onchange="syncPrimeraCuota()">${["2025","2026","2027"].map(y=>`<option${y===yStr(gy)?" selected":""}>${y}</option>`).join("")}</select></div>
</div>
<div style="display:flex;gap:8px;margin-bottom:16px">
<div style="flex:1"><label class="m-label">1ª cuota mes</label><select id="l-sm" class="m-select">${MONTHS.map(m=>`<option${m===sm?" selected":""}>${m}</option>`).join("")}</select></div>
<div style="flex:1"><label class="m-label">Año</label><select id="l-sy" class="m-select">${["2025","2026","2027"].map(y=>`<option${y===yStr(sy)?" selected":""}>${y}</option>`).join("")}</select></div>
</div>
<div id="l-preview"></div>
<button class="m-primary" onclick="addLoanSubmit()">Añadir ayuda</button>`;
}
// Al cambiar el mes/año otorgado, ajusta automáticamente la 1ª cuota al mes siguiente
function syncPrimeraCuota(){
  const gm=document.getElementById("l-gm"), gy=document.getElementById("l-gy");
  const sm=document.getElementById("l-sm"), sy=document.getElementById("l-sy");
  if(!gm||!sm)return;
  const gi=MONTHS.indexOf(gm.value);
  const ni=(gi+1)%12;
  sm.value=MONTHS[ni];
  const ny=(gi+1)>=12 ? (parseInt(gy.value)+1) : parseInt(gy.value);
  sy.value=String(ny);
  if(typeof updateLoanPreview==="function")updateLoanPreview();
}

function updateLoanPreview(){
  const cap=parseInt(document.getElementById("l-cap")?.value)||0;
  const nn=parseInt(document.getElementById("l-n")?.value||"3");
  let rate=parseFloat(document.getElementById("l-rate")?.value);
  if(isNaN(rate)||rate<0)rate=DATA.rate;
  if(cap<=0){document.getElementById("l-preview").innerHTML="";return;}
  const{total,cuotas}=ayudaCuotas(cap,nn,rate);
  const base=cuotas[0],ultima=cuotas[cuotas.length-1];
  const cuotaTxt=(cuotas.length>1&&base!==ultima)?`${fmtEur(base)} € (última ${fmtEur(ultima)} €)`:`${fmtEur(base)} €`;
  const mV=DATA.members.find(x=>x.id===MODAL.mid), cV=_condicionActual(mV);
  const aviso=_avisoApoyoHTML(validarApoyo(mV,cap,nn,cV.tipo,cV.ciclo,{m:document.getElementById("l-sm")?.value,y:parseInt(document.getElementById("l-sy")?.value)}));
  document.getElementById("l-preview").innerHTML=aviso+`<div class="m-summary"><div style="font-size:13px;color:var(--muted);margin-bottom:4px">Resumen</div><div style="display:flex;justify-content:space-between;font-size:15px;margin-top:4px"><span>Capital + retorno (${rate}% × ${nn})</span><span style="font-weight:700">${fmtEur(total)} €</span></div><div style="display:flex;justify-content:space-between;font-size:15px;margin-top:4px"><span>Cuota mensual</span><span style="font-weight:700;color:var(--warm-txt)">${cuotaTxt}</span></div></div>`;
}
