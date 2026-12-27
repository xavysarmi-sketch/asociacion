// Nuevos Horizontes · firebase.js
// Entorno (producción / desarrollo) y conexión con Firebase. Se ejecuta al cargarse.
const NH_PROD_FIREBASE_PROJECT_ID="nuevos-horizontes-6d924";
const NH_PRODUCTION_ORIGINS=new Set(["https://xavysarmi-sketch.github.io"]);
// Identidad ficticia: el SDK se conecta después al emulador local, nunca a este
// projectId en la nube. No contiene credenciales ni corresponde a un proyecto real.
const NH_DEV_FIREBASE_CONFIG={projectId:"nh-local-dev",apiKey:"demo-local",appId:"demo-local"};

function detectarEntornoNH(loc=window.location){
  const protocol=(loc.protocol||"").toLowerCase();
  const hostname=(loc.hostname||"").toLowerCase();
  const origin=(loc.origin||"").toLowerCase();
  const local=protocol==="file:"||hostname==="localhost"||hostname==="127.0.0.1"||
    hostname==="::1"||hostname.endsWith(".localhost");
  const produccion=protocol==="https:"&&NH_PRODUCTION_ORIGINS.has(origin);
  // Fail closed: cualquier origen que no sea producción conocida es desarrollo.
  return {modo:produccion?"produccion":"desarrollo",local,origin,protocol,hostname};
}

function mostrarModoDesarrollo(){
  const mostrar=()=>{
    document.body?.classList.add("nh-development-mode");
    document.getElementById("devModeBanner")?.classList.add("visible");
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mostrar,{once:true});
  else mostrar();
}

function bloquearFirestoreProduccion(motivo){
  console.error("[NH SEGURIDAD] Firestore de producción bloqueado:",motivo);
  window._fbSave=async function(){
    console.error("[NH SEGURIDAD] Escritura remota bloqueada en modo desarrollo");
    return false;
  };
  window._fbLoad=async function(){return null;};
  window._fbReady=true;
  mostrarModoDesarrollo();
  window.dispatchEvent(new Event("firebase-ready"));
}

// v45.52 · App de asociados: fichas privadas (fichas/{código}) y peticiones (peticiones/{id}).
// Por defecto no hay nube (sin conexión, bloqueado o error): nada se lee ni se escribe.
window._fbFichas={leer:async()=>null,escribir:async()=>false,borrar:async()=>false,pedir:async()=>false,peticiones:async()=>null,borrarPeticion:async()=>false};

// v46.50 · Torre de control (Maestro v18.73 · FO-8): resumen nocturno (solo lectura; lo escribe el
// revisor) y decisiones de la bandeja de propuestas (las escribe aquí el administrador; el revisor
// solo las lee). Por defecto no hay nube: nada se lee ni se escribe.
window._fbTorre={leer:async()=>null,decidir:async()=>false,registrarUso:async()=>false};

function initFirebase(){
  const entorno=detectarEntornoNH();
  const prodConfig={
    apiKey:"AIzaSyCLYo-VZwtsEn807EgDtcz9_M0fsfkkIuI",
    authDomain:"nuevos-horizontes-6d924.firebaseapp.com",
    projectId:NH_PROD_FIREBASE_PROJECT_ID,
    storageBucket:"nuevos-horizontes-6d924.firebasestorage.app",
    messagingSenderId:"1093738262656",
    appId:"1:1093738262656:web:405bf732dc1210b54db665"
  };
  const firebaseConfig=entorno.modo==="produccion"?prodConfig:NH_DEV_FIREBASE_CONFIG;

  if(entorno.modo!=="produccion"){
    mostrarModoDesarrollo();
    if(!entorno.local){
      bloquearFirestoreProduccion("origen no reconocido; solo localhost/127.0.0.1/file:// pueden usar DEV");
      return;
    }
    if(!firebaseConfig){
      bloquearFirestoreProduccion("origen no productivo; backend DEV no configurado");
      return;
    }
    if(firebaseConfig.projectId===NH_PROD_FIREBASE_PROJECT_ID){
      bloquearFirestoreProduccion("una configuración DEV intentó usar el projectId de producción");
      return;
    }
  }

  if(typeof firebase==="undefined"){
    // Firebase no cargó (sin conexión o bloqueado) — seguir con localStorage
    console.warn("Firebase no disponible, usando solo localStorage");
    window._fbSave=async function(){return false;};
    window._fbLoad=async function(){return null;};
    window._fbReady=true;
    window.dispatchEvent(new Event("firebase-ready"));
    return;
  }
  try{
    firebase.initializeApp(firebaseConfig);
    const db=firebase.firestore();
    if(entorno.modo==="desarrollo"){
      db.useEmulator("127.0.0.1",8080);
      window.NH_FIREBASE_MODE="emulator";
      console.warn("[NH DESARROLLO] Firestore Emulator 127.0.0.1:8080 · projectId nh-local-dev");
    }else{
      window.NH_FIREBASE_MODE="production";
    }
    const DOC_REF=db.collection("nh").doc("data");
    // v45.27: sesión del administrador (solo producción; los enlaces de asociados no la usan)
    try{ window._fbAuth=(entorno.modo==="produccion"&&typeof firebase.auth==="function")?firebase.auth():null; }catch(e){ window._fbAuth=null; }

    // v45.35: guardado sin pisadas. Antes de subir, se mira la marca de tiempo (updatedAt) de la
    // nube: si alguien guardó desde otro aparato después de que este cargara, NO se sube y se
    // pregunta qué datos conservar (el mismo aviso de siempre, «sync_conflict»).
    // opts.forzar: el administrador ya eligió «este dispositivo». Si es una marca de tiempo, vale solo para ESA versión de la
    // nube (la que vio en el aviso): si mientras tanto cambió otra vez, se vuelve a preguntar.
    // v47.35: la última versión de la nube que este dispositivo tiene de verdad (_nubeTs) y las subidas propias (_nubeTsMios) se
    // guardan en el dispositivo (js/datos.js, _nubeBaseGuardar). Antes solo estaban en memoria: si la app se cerraba con el aviso
    // sin contestar, o se abría sin poder leer la nube, no se comparaba nada y lo de este dispositivo pisaba lo del otro.
    // Y un guardado que llega tarde nunca pisa uno propio más nuevo.
    window._nubeTs=null; window._nubeTsMios=new Set(); window._nubeConflicto=null; window._nubeFallo=false;
    if(typeof _nubeBaseLeer==="function")_nubeBaseLeer();
    // v47.35: los guardados van de uno en uno. Lo que se guarde mientras se sube uno se junta en UNA subida, con lo último.
    let _subiendo=null, _enEspera=null;
    window._fbSave=function(data,opts){
      const copia=JSON.parse(JSON.stringify(data||null));
      if(!_subiendo){ _subiendo=_subirNube(copia,opts).finally(()=>{ _subiendo=null; }); return _subiendo; }
      if(!_enEspera){ const e=_enEspera={}; e.p=_subiendo.then(()=>{ _enEspera=null; return window._fbSave(e.data,e.opts); }); }
      _enEspera.data=copia; if(opts&&opts.forzar)_enEspera.opts=opts;
      return _enEspera.p;
    };
    async function _subirNube(data,opts){
      const forzar=opts&&opts.forzar;
      try{
        // v45.73: los teléfonos NO van en los datos generales (los enlaces antiguos los leen): se guardan aparte,
        // en privado/telefonos, que solo puede leer y escribir el administrador con su sesión
        const tels={}; const limpio=Object.assign({},data,{members:(data&&data.members||[]).map(m=>{ if(!m||!m.phone)return m; tels[m.id]=m.phone; const c=Object.assign({},m); delete c.phone; return c; })});
        const payload=JSON.stringify(limpio);
        if(data&&typeof data.updatedAt==="number"){ window._nubeTsMios.add(data.updatedAt); if(typeof _nubeBaseGuardar==="function")_nubeBaseGuardar(); }
        const savePromise=db.runTransaction(async tx=>{
          const snap=await tx.get(DOC_REF);
          if(forzar!==true&&snap.exists){
            let remota=null; try{ remota=JSON.parse(snap.data().payload); }catch(e){}
            const tsR=remota&&typeof remota.updatedAt==="number"?remota.updatedAt:null;
            const mia=tsR!=null&&window._nubeTsMios.has(tsR);
            if(mia&&data&&tsR>data.updatedAt)return; // v47.35: la nube ya tiene un guardado de aquí más nuevo que este
            if(tsR!=null&&tsR!==window._nubeTs&&!mia&&tsR!==forzar){
              // v45.73: lo de la nube lleva los teléfonos que ya conocemos (si se elige «la nube», no se pierden)
              try{ const tn=JSON.parse(window._telsNube||"{}"); (remota.members||[]).forEach(m=>{ if(m&&!m.phone&&tn[m.id])m.phone=tn[m.id]; }); }catch(e){}
              const err=new Error("conflicto-nube"); err.remota=remota; throw err;
            }
          }
          tx.set(DOC_REF,{payload});
        });
        const timeoutPromise=new Promise((_,reject)=>setTimeout(()=>reject(new Error("timeout")),8000));
        await Promise.race([savePromise,timeoutPromise]);
        if(data&&typeof data.updatedAt==="number"&&!(window._nubeTs>data.updatedAt&&window._nubeTsMios.has(window._nubeTs))){ window._nubeTs=data.updatedAt; if(typeof _nubeBaseGuardar==="function")_nubeBaseGuardar(); }
        // v45.73: un teléfono solo desaparece de la nube si se borró a propósito (guardarTelefono vacío); si falta por
        // otra razón (datos cargados sin teléfonos), se conserva el que había. Si al abrir no se pudieron leer, se leen ahora.
        // v47.35: con tope de 8 s; sin él, un teléfono que no se puede subir dejaba esperando a todos los guardados siguientes
        try{ await Promise.race([(async()=>{
          if(window._telsNube==null){ const s2=await db.collection("privado").doc("telefonos").get(); window._telsNube=JSON.stringify((s2.exists&&s2.data().t)||{}); }
          const ant=JSON.parse(window._telsNube||"{}"), borr=window._telsBorrar||new Set();
          Object.keys(ant).forEach(id=>{ if(!(id in tels)&&!borr.has(id))tels[id]=ant[id]; });
          const jt=JSON.stringify(tels); if(jt!==window._telsNube){ await db.collection("privado").doc("telefonos").set({t:tels}); window._telsNube=jt; borr.clear(); }
        })(),new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),8000))]); }catch(e){ console.warn("[NH] No se pudieron guardar los teléfonos:",e); if(Object.keys(tels).length&&typeof toast==="function")toast("⚠️ Los teléfonos no se han podido guardar en la nube: vuelve a abrir la app con conexión",6000); }
        return true;
      }catch(e){
        if(e&&e.message==="conflicto-nube"){ window._nubeConflicto=e.remota; console.warn("[NH] La nube cambió desde otro aparato: no se sube"); return false; }
        console.error("Firebase save error:",e);return false;
      }
    };

    // v47.35: leer la nube ya no la da por «vista» (lo hace load() cuando de verdad se queda con ella), y _nubeFallo
    // distingue «no se ha podido leer» de «no hay datos».
    window._fbLoad=async function(){
      window._nubeFallo=false;
      try{
        const snap=await DOC_REF.get();
        if(snap.exists){const d=JSON.parse(snap.data().payload);
          // v45.73: teléfonos aparte (solo los lee el administrador; en los enlaces de asociados falla y se ignora)
          try{ const s2=await db.collection("privado").doc("telefonos").get(); const t=(s2.exists&&s2.data().t)||{}; window._telsNube=JSON.stringify(t);
            (d.members||[]).forEach(m=>{ if(t[m.id])m.phone=t[m.id]; }); }catch(e){}
          return d;}
        return null;
      }catch(e){console.error("Firebase load error:",e);window._nubeFallo=true;return null;}
    };

    // v45.52 · App de asociados. Cada ficha es un documento cuyo nombre es el código secreto de la
    // persona: quien no tiene el código no puede leerla (las reglas de Firebase no dejan listar).
    window._fbFichas={
      leer:async c=>{ const s=await db.collection("fichas").doc(c).get(); return s.exists?s.data():null; },
      escribir:async(c,obj)=>{ await db.collection("fichas").doc(c).set(obj); return true; },
      borrar:async c=>{ await db.collection("fichas").doc(c).delete(); return true; },
      pedir:async(id,obj)=>{ await db.collection("peticiones").doc(id).set(obj); return true; },
      // v47.38: al reintentar, conectar ya (tras un corte, Firebase puede esperar hasta 1 minuto); lo que estaba en camino no se pierde
      reconectar:async()=>{ await db.disableNetwork(); await db.enableNetwork(); },
      peticiones:async()=>{ const q=await db.collection("peticiones").get(); return q.docs.map(d=>Object.assign({id:d.id},d.data())); },
      borrarPeticion:async id=>{ await db.collection("peticiones").doc(id).delete(); return true; },
      // v46.83 · Mi permanencia (Maestro v19.09 · GE-9): el asociado lee SU petición pendiente por su nombre exacto
      // (<código>_perm2 / _pausa / _salida); las reglas de Firebase no dejan leer otras ni listarlas.
      leerPeticion:async id=>{ const s=await db.collection("peticiones").doc(id).get(); return s.exists?s.data():null; },
      // v45.61: aviso de «app instalada» (lo escribe la app de asociados la primera vez que se abre desde el icono;
      // solo guarda la fecha y el tipo de móvil, nada más; lo lee solo el administrador)
      // v47.02: con merge, para no borrar «u» (último día que la abrió); «abrio» guarda solo esa fecha (AAAA-MM-DD), una vez al día
      instalada:async(c,obj)=>{ await db.collection("instalaciones").doc(c).set(obj,{merge:true}); return true; },
      abrio:async(c,u)=>{ await db.collection("instalaciones").doc(c).set({u},{merge:true}); return true; },
      instalaciones:async()=>{ const q=await db.collection("instalaciones").get(); const o={}; q.docs.forEach(d=>{ o[d.id]=d.data(); }); return o; }
    };

    // v46.50 · Torre de control (Maestro v18.73 · FO-8).
    // leer: solo lectura de torre/resumen (lo sube cada noche el revisor con su llave, que no pasa
    // por estas reglas). decidir: escribe UNA ficha de la bandeja en torre/decisiones (merge: nunca
    // pisa las decisiones de otras fichas; el revisor las lee y las anota). registrarUso: registro de
    // uso (Maestro FO-8, punto 5 del encargo; sin nombres ni importes) en torre/uso_AAAA-MM, una
    // entrada por sesión (arrayUnion: no pisa las de otras sesiones del mismo mes).
    window._fbTorre={
      // v46.95: junto al resumen, las decisiones guardadas (_decisiones; el administrador ya las podía leer). Si fallan,
      // el resumen sale igual.
      leer:async()=>{ const s=await db.collection("torre").doc("resumen").get(); if(!s.exists)return null; const r=s.data();
        try{ const x=await db.collection("torre").doc("decisiones").get(); r._decisiones=x.exists?((x.data()||{}).fichas||{}):{}; }
        catch(e){ console.warn("Torre de control: no se pudieron leer las decisiones:",e); }
        return r; },
      decidir:async(id,entrada)=>{ await db.collection("torre").doc("decisiones").set({ultima:id,fichas:{[id]:entrada}},{merge:true}); return true; },
      registrarUso:async(mesKey,entrada)=>{ await db.collection("torre").doc("uso_"+mesKey).set({sesiones:firebase.firestore.FieldValue.arrayUnion(entrada)},{merge:true}); return true; }
    };

    // v46.67 · Notas personales del coordinador (js/notas.js). Van en privado/notas, que ya solo puede leer y escribir el
    // administrador con su sesión (reglas: match /privado/{doc}). NUNCA en nh/data: así no entran en la contabilidad, la
    // auditoría, el Excel, sync_nh.py (lee nh/data) ni en las fichas de la app de asociados.
    // guardar: una sola nota (grupos.<id> o personas.<id>), con merge: nunca pisa las demás. null = quitarla.
    window._fbNotas={
      leer:async()=>{ const s=await db.collection("privado").doc("notas").get(); return s.exists?s.data():{}; },
      guardar:async(tipo,id,nota,archivada)=>{ const FV=firebase.firestore.FieldValue, o={[tipo]:{[id]:nota==null?FV.delete():nota}};
        if(archivada)o.archivo=FV.arrayUnion(archivada);
        await db.collection("privado").doc("notas").set(o,{merge:true}); return true; },
      // v47.01 · «📒 Mi libreta»: un apunte (libreta.<id>, con todos sus campos) en el mismo documento privado/notas; null = borrarlo.
      // mig: las notas antiguas ya pasadas a la libreta (libretaMig.<clave>). Las reglas de Firebase no cambian (match /privado/{doc}).
      guardarLib:async(id,ap,mig)=>{ const FV=firebase.firestore.FieldValue, o={libreta:{[id]:ap==null?FV.delete():ap}};
        if(mig)o.libretaMig=mig;
        await db.collection("privado").doc("notas").set(o,{merge:true}); return true; },
      // v47.01 (Ángel 10/12/2026): el paso de las notas a la libreta, UNA SOLA VEZ aunque se abra en varios aparatos. Va en una
      // transacción: lee privado/notas en el servidor; si ya tiene la marca libretaMig._hecho, no hace nada; si no, escribe los apuntes
      // y la marca a la vez. Si dos aparatos lo intentan a la vez, Firestore repite la transacción del segundo, que ya ve la marca.
      // construir(datos) → {libreta, mig, resumen}. Devuelve {hecho, datos} (datos = el documento como queda).
      migrarLib:async(construir)=>{ const ref=db.collection("privado").doc("notas");
        return db.runTransaction(async tx=>{ const s=await tx.get(ref), d=s.exists?(s.data()||{}):{};
          if(d.libretaMig&&d.libretaMig._hecho)return {hecho:false,datos:d};
          const r=construir(d), mig=Object.assign({},r.mig,{_hecho:r.resumen});
          tx.set(ref,{libreta:r.libreta,libretaMig:mig},{merge:true});
          return {hecho:true,resumen:r.resumen,datos:Object.assign({},d,{libreta:Object.assign({},d.libreta||{},r.libreta),libretaMig:Object.assign({},d.libretaMig||{},mig)})}; }); }
    };

    if(entorno.modo==="desarrollo"){
      const prepararFixture=async()=>{
        if(window.NH_ES_APP_ASOCIADOS)return; // v45.52: la app de asociados no usa el documento de la app del administrador
        const snap=await DOC_REF.get();
        if(!snap.exists){
          if(!window.NH_DEV_FIXTURE||window.NH_DEV_FIXTURE.fixtureLabel!=="DATOS DE PRUEBA — NO PRODUCCIÓN"){
            throw new Error("Fixture ficticio ausente o sin marca de seguridad");
          }
          await DOC_REF.set({payload:JSON.stringify(window.NH_DEV_FIXTURE)});
          console.warn("[NH DESARROLLO] Fixture ficticio creado en el emulador");
        }
        const banner=document.getElementById("devModeBanner");
        if(banner)banner.textContent="MODO DESARROLLO — PRODUCCIÓN BLOQUEADA · DATOS DE PRUEBA — NO PRODUCCIÓN";
      };
      prepararFixture().catch(e=>console.error("[NH DESARROLLO] No se pudo preparar el fixture:",e)).finally(()=>{
        window._fbReady=true;
        window.dispatchEvent(new Event("firebase-ready"));
      });
      return;
    }
  }catch(e){
    console.error("Firebase init error:",e);
    window._fbSave=async function(){return false;};
    window._fbLoad=async function(){return null;};
  }
  window._fbReady=true;
  window.dispatchEvent(new Event("firebase-ready"));
}

// Esperar a que el DOM esté listo antes de inicializar
if(document.readyState==="loading"){
  document.addEventListener("DOMContentLoaded", initFirebase);
}else{
  initFirebase();
}
