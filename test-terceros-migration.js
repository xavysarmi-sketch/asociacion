// Pruebas puras y sin red de la migración dinámica v10→v11.
const fs=require("fs");
const vm=require("vm");

// v45.36: la app está repartida en js/*.js; se busca el bloque en index.html y en esos archivos
const indexHtml=fs.readFileSync("index.html","utf8");
const html=indexHtml+"\n"+[...indexHtml.matchAll(/<script src="(js\/[^"?]+)/g)].map(m=>fs.readFileSync(m[1],"utf8")).join("\n");
const begin="// BEGIN NH_TERCEROS_REF_MIGRATION";
const end="// END NH_TERCEROS_REF_MIGRATION";
const start=html.indexOf(begin);
const finish=html.indexOf(end);
if(start<0||finish<0||finish<=start)throw new Error("Bloque de migración no encontrado");
const migrationCode=html.slice(start+begin.length,finish);

const warnings=[];
const sandbox={
  window:{},
  console:{warn:(...args)=>warnings.push(args.join(" ")),log:console.log,error:console.error}
};
sandbox.globalThis=sandbox;
vm.createContext(sandbox);
vm.runInContext(migrationCode,sandbox,{filename:"migration-terceros-inline.js"});
vm.runInContext(fs.readFileSync("dev-fixture.js","utf8"),sandbox,{filename:"dev-fixture.js"});

function clone(value){return JSON.parse(JSON.stringify(value));}
function ok(value,message){if(!value)throw new Error(message);}
function member(data,id){return data.members.find(m=>m.id===id);}

const original=clone(sandbox.window.NH_DEV_FIXTURE);
const migrated=clone(original);
const expected=clone(original);
member(expected,"dev-tercero-nombre").ref="dev-asoc-b";
member(expected,"dev-tercero-normalizado").ref="dev-asoc-acento";
member(expected,"m-dev-tercero-app").ref="dev-asoc-a";
expected._version=11;

const first=sandbox.migrarRefsTercerosAV11(migrated);
ok(first.aplicada===true,"v10 no aplicó la migración v11");
ok(migrated._version===11,"la versión de datos no avanzó a 11");
ok(first.resultado.convertidos.length===3,"número inesperado de refs convertidas");

// CASO 1: ID válido intacto.
ok(member(migrated,"dev-tercero-id").ref==="dev-asoc-a","caso 1 modificó un ID válido");
// CASO 2: nombre único convertido.
ok(member(migrated,"dev-tercero-nombre").ref==="dev-asoc-b","caso 2 no convirtió la coincidencia única");
// CASO 3: nombre inexistente conservado y avisado.
ok(member(migrated,"dev-tercero-sin-match").ref==="Avalista Inexistente","caso 3 modificó la ref sin coincidencia");
// CASO 4: coincidencia ambigua conservada y avisada.
ok(member(migrated,"dev-tercero-ambiguo").ref==="  NOMBRE DUPLICADO ","caso 4 resolvió una ambigüedad");
// CASO 5: caja, espacios y tildes normalizados.
ok(member(migrated,"dev-tercero-normalizado").ref==="dev-asoc-acento","caso 5 no normalizó correctamente");
// CASO 6: alta de app ausente de INITIAL.
ok(member(migrated,"m-dev-tercero-app").origen==="app"&&member(migrated,"m-dev-tercero-app").ref==="dev-asoc-a","caso 6 no migró el alta de app");
// CASO 7: histórico congelado.
ok(member(migrated,"dev-tercero-nombre").loans[0].avalistaEnConcesion==="Avalista Histórico Inmutable","caso 7 alteró avalistaEnConcesion");

const tipos=first.resultado.avisos.map(a=>a.tipo).sort();
ok(JSON.stringify(tipos)===JSON.stringify(["ambiguo","sin_coincidencia"]),"avisos no resolubles incorrectos");
ok(first.resultado.avisos.find(a=>a.tipo==="ambiguo").candidatos.length===2,"la ambigüedad no expuso dos candidatos");
ok(first.resultado.avisos.find(a=>a.tipo==="sin_coincidencia").candidatos.length===0,"el caso inexistente expuso candidatos");
ok(sandbox.window.NH_TERCEROS_REF_WARNINGS.length===2,"los avisos no quedaron marcados para revisión");

// Cero pérdida: salvo las tres refs y _version, todo debe ser idéntico byte a byte.
ok(JSON.stringify(migrated)===JSON.stringify(expected),"la migración modificó campos ajenos a ref/_version");

// Idempotencia: una segunda carga v11 no aplica ni modifica nada.
const afterFirst=JSON.stringify(migrated);
const second=sandbox.migrarRefsTercerosAV11(migrated);
ok(second.aplicada===false,"v11 intentó aplicar de nuevo la migración");
ok(JSON.stringify(migrated)===afterFirst,"la segunda carga modificó datos migrados");
const review=sandbox.migrarRefsTerceros(migrated,{convertir:false});
ok(JSON.stringify(migrated)===afterFirst,"la revisión de avisos modificó datos v11");
ok(review.avisos.length===2,"la recarga no conservó los avisos no resolubles");

// Una copia todavía en v9 usa el mismo algoritmo genérico y salta directamente a v11.
const legacyV9=clone(original);
legacyV9._version=9;
const fromV9=sandbox.migrarRefsTercerosAV11(legacyV9);
ok(fromV9.aplicada===true&&legacyV9._version===11,"v9 no avanzó de forma segura a v11");
ok(JSON.stringify(legacyV9)===JSON.stringify(expected),"v9 y v10 produjeron resultados distintos");

// ── v47.03: paso v11→v12 (número del avalista en cada ayuda, Maestro AY-2 · regla crítica 9) ──
// Se copian del código real migrarAvalIds (js/datos.js) y avalIdDeConcesion (js/reglas.js), sin red ni Firebase.
function extraerFuncion(src,nombre){
  const i=src.indexOf("function "+nombre+"(");
  if(i<0)throw new Error("No encuentro la función "+nombre);
  let p=src.indexOf("{",i), n=0;
  for(let j=p;j<src.length;j++){ if(src[j]==="{")n++; else if(src[j]==="}"){ n--; if(n===0)return src.slice(i,j+1); } }
  throw new Error("Función sin cerrar: "+nombre);
}
vm.runInContext(extraerFuncion(html,"avalIdDeConcesion")+"\n"+extraerFuncion(html,"migrarAvalIds"),sandbox,{filename:"migracion-v12.js"});
const conAvales={_version:11,members:[
  {id:"dev-a",name:"Ana Pérez",type:"asociado",loans:[]},
  {id:"dev-b",name:"Luis Gómez",type:"asociado",loans:[]},
  {id:"dev-c1",name:"Nombre Repetido",type:"asociado",loans:[]},
  {id:"dev-c2",name:"nombre repetido",type:"asociado",loans:[]},
  {id:"dev-t",name:"Tercero Prueba",type:"tercero",ref:"dev-a",
    loans:[{id:"l1",avalistaEnConcesion:"ana perez"},{id:"l2",avalistaEnConcesion:"dev-b"},{id:"l3",avalistaEnConcesion:"Nombre Repetido"},
      {id:"l4",avalistaEnConcesion:"Nadie Así"},{id:"l5",avalistaEnConcesion:"Luis Gómez",avalistaIdEnConcesion:"dev-b"},{id:"l6"}],
    closedLoans:[{id:"l7",avalistaEnConcesion:"Luis Gómez"}]}]};
const v12=clone(conAvales);
const r12=sandbox.migrarAvalIds(v12);
const pr=id=>[...v12.members[4].loans,...v12.members[4].closedLoans].find(l=>l.id===id);
ok(pr("l1").avalistaIdEnConcesion==="dev-a","v12: nombre único (con tildes y mayúsculas) no emparejado");
ok(pr("l2").avalistaIdEnConcesion==="dev-b","v12: un número antiguo válido no se conservó");
ok(pr("l3").avalistaIdEnConcesion===null,"v12: un nombre ambiguo se resolvió solo");
ok(pr("l4").avalistaIdEnConcesion===null,"v12: un nombre sin coincidencia se resolvió solo");
ok(pr("l5").avalistaIdEnConcesion==="dev-b","v12: se pisó un número ya guardado");
ok(!("avalistaIdEnConcesion" in pr("l6")),"v12: se tocó una ayuda sin aval");
ok(pr("l7").avalistaIdEnConcesion==="dev-b","v12: no se migraron las ayudas cerradas");
ok(pr("l1").avalistaEnConcesion==="ana perez"&&pr("l3").avalistaEnConcesion==="Nombre Repetido","v12: se cambió el nombre histórico");
ok(r12.emparejadas.length===3&&r12.sinEmparejar.length===2,"v12: recuento de emparejadas / sin emparejar inesperado");
// Cero pérdida: fuera de avalistaIdEnConcesion, todo igual
const sinIds=JSON.parse(JSON.stringify(v12),(k,v)=>k==="avalistaIdEnConcesion"?undefined:v);
const origSinIds=JSON.parse(JSON.stringify(conAvales),(k,v)=>k==="avalistaIdEnConcesion"?undefined:v);
ok(JSON.stringify(sinIds)===JSON.stringify(origSinIds),"v12: la migración cambió campos ajenos al número del avalista");
// Idempotencia: una segunda pasada no cambia nada (lo ya intentado queda null y no se repite)
const tras12=JSON.stringify(v12);
const r12b=sandbox.migrarAvalIds(v12);
ok(JSON.stringify(v12)===tras12&&r12b.emparejadas.length===0&&r12b.sinEmparejar.length===0,"v12: la segunda pasada volvió a cambiar datos");

// Cadena de migrateData (js/datos.js): 9/10 → 11 → 12, y la ruta general también rellena el número del avalista
ok(/if\(data\._version===11\)\{ migrarAvalIds\(data\); data\._version=12; \}/.test(html),"migrateData ya no hace el paso v11→v12");
ok(/migrarAvalIds\(data\);[^\n]*\n\s*data\._version=DATA_VERSION;/.test(html),"la ruta general de migrateData ya no rellena el número del avalista");
ok(html.indexOf("migrarRefsTercerosAV11(data);")<html.indexOf("if(data._version===11){ migrarAvalIds(data)"),"el paso v11→v12 va antes que el v10→v11");

ok(/const DATA_VERSION=12;/.test(html),"DATA_VERSION no es 12 (si sube, añadir aquí la prueba del paso nuevo)");
ok(/const APP_VERSION="v\d+\.\d+";/.test(html),"APP_VERSION se mezcló con DATA_VERSION"); // v45.36: antes exigía "v44.5" y fallaba en cualquier versión posterior
ok(!html.includes("const AVALISTA_ID_POR_NOMBRE"),"sigue presente la tabla fija de avalistas");

console.log("PASS 7 casos ficticios de migración dinámica v10→v11");
console.log("PASS cero pérdida + avalistaEnConcesion intacto");
console.log("PASS idempotencia y avisos persistentes en recarga lógica");
console.log("PASS 7 casos ficticios de migración v11→v12 (número del avalista), cero pérdida e idempotencia");
console.log("PASS cadena de migrateData hasta DATA_VERSION 12");
