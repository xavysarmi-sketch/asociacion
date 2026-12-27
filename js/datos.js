// Nuevos Horizontes · datos.js
// Datos: migración, limpieza (sanitizeData), sesión del administrador, carga y guardado (local y nube), copias
// Parte de la app (versión en APP_VERSION, js/utilidades… se cargan en el orden de index.html).
// Solo declaraciones: no ejecuta nada al cargarse (el arranque está en js/arranque.js).
const MONTHS=["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const MONTHS_FULL=["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const YEARS=[2025,2026,2027,2028];
const DATA_VERSION=12; // versión del esquema/datos; independiente de APP_VERSION (v46.89: 12 = número del avalista en cada ayuda)
const APP_VERSION="v47.39"; // v47.34 (17/12/2026; Maestro v19.39 · AY-8, AY-7): la permanencia del avalista cubre la última cuota del tercero (bloquea desde enero 2027, en diciembre avisa); aviso y dos toques si lo avalado de terceros pasa de lo aportado; aplazar una cuota de un tercero mira a su avalista · v47.33 [solo vista] (17/12/2026; instalación guiada, arreglos de la revisión de la v47.30): recargar en los pasos de Android ya no cuenta como icono, «¿Has entrado tocando el icono NH?» aparte de «¿Eres…?», «Dice que tiene el icono» en Android, altavoz en cada paso y filtro «Necesitan ayuda». Antes: // v47.32 [solo vista] (17/12/2026): textos que se salían con móvil pequeño o letra grande, encontrados por la prueba de pantallas mejorada: botones de permanencia del simulador (bajan a otra fila), «¿Cuánto puedo pedir?» y «¿Cuánto puedo ganar?» de Inicio (uno debajo del otro si no caben) y cabecera de cada grupo en Cobros (la cifra baja bajo el nombre). Antes: v47.31 [solo vista] (17/12/2026, opción A de Ángel): en «Mis ayudas» las casillas de las cuotas ya no van siempre de 4 en 4 (app/app.css, rejilla que mete las que caben) y no se sale ninguna palabra con la letra grande del iPhone; todas las cuotas pagadas dicen «PAGADA» (antes «PAGADO» en las ayudas cerradas y en la app del administrador). Antes: v47.30 (instalación guiada, parte 2; probada con pruebas simuladas 12/12 y verificación completa el 17/12/2026): QR en la pantalla del coordinador con «Ya lo ha escaneado» (enPersona), un estado por persona en Más › App de asociados y voz opcional «Escuchar los pasos». Antes: v47.29 (probada en iPhone real y emulador Android el 16/12/2026; propuesta de Codex «Instalación guiada», parte 1, y opción A de Ángel del 16/12/2026): Android sin manifest (cada icono guarda el enlace de su dueño), «¿Eres …?» la primera vez desde el icono, bienvenida con un solo botón, un camino por móvil con «¿Qué ves junto a la dirección?» en iPhone y mensaje de WhatsApp más corto que no se apunta si se cancela. Antes: v47.28 (Maestro v19.38, GE-11 y SA-11): avisos de privacidad y botón de WhatsApp para avisar a la persona autorizada. Antes: v47.27 (Maestro v19.37, AY-7): aplazar una cuota no deja la última fuera de la permanencia (AY-1); antes hay que ampliarla (aplazarPosible) · v47.26 (Maestro v19.37, AY-7 y AP-6): «Para ponerte al día» suma el 5 % de un aplazamiento sin pagar y los aportes atrasados de antes del mes anterior, al mínimo (50 €; 100 € con el compromiso de AY-10), salvo pausa · v47.25 (Maestro v19.37, SA-1): una sola cifra de salida en la app de asociados, la de «Terminar» (siSalesHoyHTML usa terminarDatos), «Si pagas tu último aporte, cobrarías unos…» · v47.24 (Maestro PE-8): en pausa no hay ayudas nuevas (validarApoyo, limiteAyudaNuevaDe, simulador y app de asociados); la pausa se puede pedir si la última cuota cae en su primer mes (ejemplo de Lucía); «Terminar» en pausa: último aporte el de antes de la pausa y cobro al terminarla.
// v47.23 (solo vista): textos de aportes y beneficios más sencillos en la app de asociados; «¿Cómo se calculan tus beneficios?» con la regla de hoy (BE-1 a BE-5) · v47.22 (solo vista): «Total de <mes>», cuotas que vienen legibles («Próxima»/«Después»), preguntas que abren el apartado exacto · v47.21: NH 49 bloque 4 (solo vista): cada pregunta frecuente con un botón a donde se hace; la de la pausa como la Guía · v47.20: NH 49 bloque 3 (solo vista): Mis ayudas con el estado de cada cuota y «Te quedan N cuotas de X €» · v47.19: NH 49 bloque 2 (solo vista): «Para ponerte al día» en Inicio de la app de asociados · v47.18: NH 49 bloque 1 (solo vista): los borradores de cada app en su propio hueco (nh-borrador / nha-borrador) · v47.17: NH 48c bloque 5 (solo vista): no perder lo escrito («Tenías a medias · Seguir · Descartar») en las dos apps · v47.16: NH 48c bloque 4 (solo vista): botón «↑ Arriba» en las pantallas largas de las dos apps · v47.15: NH 48c bloque 2 (solo vista): «Últimas personas» (las 5 últimas fichas abiertas) en Inicio y en el buscador · v47.14: NH 48c bloque 1 (solo vista): lupa arriba en todas las pantallas del administrador; «Buscar persona» con Ficha, Aportes, Ayudas y Copiar enlace · v47.13: NH 48b bloque 5 (solo vista): en Más, App de asociados (con Enlaces por persona abierto y buscador), Teléfonos (con buscador) y Permanencias se abren en una pantalla propia con «← Más» · v47.12: NH 48b bloque 4 (solo vista): ningún texto de pantalla por debajo de 14 px (administrador) ni de 15 px (asociados), sin medios puntos; menú de abajo a 14 px y en una línea con la letra grande · v47.11: NH 48b bloque 3 (solo vista): «Tamaño de letra» en Más, en las dos apps (Normal · Grande · Muy grande), guardado en el teléfono; manda lo mayor entre lo elegido y la letra del iPhone · v47.10: NH 48b bloque 2 (solo vista): en el simulador de la app de asociados, un solo «‹ Volver» (el de arriba) · v47.09: NH 48b bloque 1 (solo vista): todo lo que se toca mide al menos 48 px en las dos apps (botones, filtros, pestañas de la ficha, puntos del grupo, «Me lo ha dado») · v47.08: NH 48 bloque 5 (solo vista): en Más, un solo desplegable abierto, con su título fijo arriba y «Cerrar», y «▲ Cerrar este apartado» al final · v47.07: NH 48 bloque 4 (solo vista): el Atrás del móvil o del navegador hace lo mismo que «Volver» (cierra la ventana, retrocede un paso; en Inicio, «Pulsa Atrás otra vez para salir») · v47.06: NH 48 bloque 3 (solo vista): recorrido paso a paso; cada «Volver» retrocede una pantalla y dice a cuál; Inicio abajo empieza de cero · v47.05: NH 48 bloque 2 (solo vista): cada pantalla recuerda dónde estabas; con el menú de abajo y con «Volver» vuelves a ese sitio (tocar la pestaña en la que estás sube arriba) · v47.04: NH 48 bloque 1 (solo vista): barra fija arriba con «← Volver» y el nombre en la ficha, el grupo de Cobros, el Histórico y la Torre; en la app de asociados «‹ Volver» con palabra y de 48 px · v47.03: fichas de la app de asociados con cola y reintento automático (un fallo ya no corta las demás), «Sincronizado» solo con las fichas al día y aviso de enlace retirado solo tras confirmarlo; prueba de migración al día con la estructura 12 · v47.02: Inicio en pantallas grandes con «Peticiones y avisos» (lo mismo que el móvil); «abrió el DD/MM» en Más › App de asociados (instalaciones/{código}.u, reglas v47.02 de Firebase); previsión de salidas de 6 meses en la Torre · v47.01: «📒 Mi libreta» (notas.js, privado/notas, fuera de la contabilidad; las notas antiguas pasan a apuntes y ya no se enseñan) y pendientes de meses anteriores ya resueltos como línea resuelta con fecha y motivo (GE-7, solo vista) · v47.00: v47.00: cuadre 6, Inicio, Cobros, comprobación de cierre y «Marcar todos» sin las altas de meses posteriores · v46.99: v46.99: «📝 Nota» en la cuenta plegada con el responsable (solo vista) · v46.98: la cuenta con el responsable sale de la app de asociados (GE-7, Maestro v19.28). v46.97: «Ya pagado» en la cuenta con el responsable (solo texto). v46.96: pagos del fondo en el grupo (GE-7, SA-5). v46.95: la bandeja de propuestas se ordena sola (FO-8). v46.94: lo cobrado, los aportes temporales y los pagos previstos, por separado (AY-9, FO-4).
// v46.92: el recibo de WhatsApp incluye un saludo breve en la propia imagen.
// v46.91: la cuenta de WhatsApp se comparte como un recibo en imagen con columnas alineadas.
// v46.90: cuenta del responsable con subtotal, saldo al final y notas internas plegadas.
// v46.89 · AY-2: historial de cambios y aval por número.
// v46.88 (03/12/2026, Maestro v19.16 · GE-7, GE-10, solo vista, sin cambios de reglas de Firebase): (1) GE-10: un tercero sale en su grupo (Mi grupo del responsable y lista para enviar) solo si le quedan cuotas o tiene una ese mes (enGrupoMes, js/reglas.js); si no, va a Personas › «🗂️ Historial · terminaron sus ayudas» (historialTercerosHTML, js/personas.js) con su ficha entera; g.miembros no se toca. (2) La cuenta con el responsable (tarjeta, WhatsApp, «Lo tiene», pendientes de meses anteriores) nombra a las personas por su nombre corto (_cgNomC); en WhatsApp, si no cabe, el nombre baja a la línea siguiente (waL en _cgBloqueWA). (3) El responsable ve en Mi grupo «Tu cuenta con el coordinador», solo lectura, con las líneas de _cgCuentaLineas y los textos de _cgJefeTxt (nhaCuentaJefeHTML, app/app.js); su ficha lleva tiene, tieneFecha, acordado y tieneSin sin notas (js/fichas.js). (4) Ayudas › Solicitudes: la etiqueta «pendiente» y el importe bajan de línea si no caben (js/ayudas.js). Casos reales: Nicolas Rodriguez y Carolina Páez «al día» en el grupo de Gabriel sin ayuda activa; «Ayuda a Carolina» con dos Carolinas en el grupo. v46.87 (03/12/2026, solo vista, sin cambios de reglas): «Cuenta con [responsable]» (Cobros): el mensaje de WhatsApp y la tarjeta salen de las mismas líneas (_cgCuentaLineas, js/grupos.js), en el mismo orden: + pendiente de meses anteriores · + grupo del mes · = Total · − ayudas, salidas… · − Ya entregado · = lo que falta. En el mensaje, en un bloque de ancho fijo (```) con las cifras alineadas a la derecha y textos cortos si no caben (CG_WA_ANCHO); en la tarjeta, en una tabla con la ✕ en su columna y la última línea «= X € falta que te entregue». La nota verde dice con qué se cubrió lo pendiente (antes decía «de lo entregado» aunque fuera una ayuda). Caso real: el mensaje de diciembre no llevaba el pendiente de noviembre y «+1.314 − 500 = 1.037» no cuadraba. v46.86 (03/12/2026, solo vista, sin cambios de reglas): en el iPhone la app quedaba congelada al volver de compartir una tarjeta (la ventana seguía encima, sin poder moverse). Ahora, al volver de compartir (se envíe, se cancele o el iPhone no conteste) se cierra la ventana desde la que se compartió, se quitan las capas que queden y se vuelve a pintar (nhSaleACompartir / nhVueltaDeCompartir, js/general.js; enganches en js/arranque.js). Al volver de un enlace de WhatsApp solo se limpia y se vuelve a pintar. Las ventanas que comparten llevan «✕ Cerrar» fijo arriba.
// v46.85 (03/12/2026, solo vista, sin cambios de reglas): «Nombre corto» (nombre de pila + primer apellido) en la ficha (✏️ Nombre): lo calcula la app (nombreCortoAuto, js/utilidades.js) y, si Ángel lo corrige, se guarda en m.nombreCorto; se usa en la tarjeta de bienvenida («Lo ha invitado» incluido), las tarjetas de salida y pausa y la tarjeta del QR; en la de bienvenida la letra del nombre baja solo si no cabe, sin tope, para no salirse del marco. «Tu ayuda está aprobada»: la línea «Devuelves» ya no dice «total X €». En la app de asociados, nombre corto en vez del nombre completo (Mi grupo, mensaje del grupo, bonos por referido); el saludo sigue con el nombre de pila.
// v46.84 (03/12/2026, Maestro v19.11 · SA-8): en el alta, «Aprobar la vuelta ahora» (dos toques, con la caja del mes a la vista) para quien vuelve antes de 3 meses desde que cobró su salida; anota la fecha en vuelta.antes.
// v46.81 (02/12/2026, Maestro v19.07 · AT-4): aporte temporal de 1, 2 o 3 meses con un 5 % por cada mes (2.000 € → 2.100 / 2.200 / 2.300 €), devuelto al final del plazo (_puntCalc, js/personas.js; REGLAS.APORTE_TEMPORAL_PLAZOS); aviso «Entrega en … · se devuelven … en …» y dos toques antes de guardar; «← Volver» (a la solicitud si se venía de ella) y «Cancelar»; en la ficha «✏️ Corregir» y «Anular (registrado por error)» con dos toques y motivo: queda anulado:true con fecha, no se borra (GE-2) y no cuenta en ningún cálculo (_puntVivos, js/reglas.js); bloqueado si está devuelto o con un mes cerrado. App de asociados: sin nhaDibujoHTML, «Si no lo ves, toca «Editar acciones»» en «Ahora hazlo tú» y foto del paso 1 del iPhone sin «¿Tienes otro móvil?». Diseño (pantalla de 320 px con letra +30 %): la etiqueta «Todo cobrado y cuadrado» de Inicio pasa a dos líneas y «Ver como lo ve» de la ficha baja de línea si no caben. v46.80 (30/11/2026): mejoras pequeñas de la guía de instalación: iPhone «Si no lo ves, baja hasta el final y toca «Editar acciones»» y «Deja encendido «Abrir como app web»» (también en «Ahora hazlo tú»), «Saltar a la lista» en la portada, y app/instalar/ sin la lámina antigua del iPhone. v46.79 (30/11/2026): textos de instalar al día con la guía nueva: mensaje de «Enviar» («pulsa «Sí, enséñame»»; terceros con su frase), paso 2 de la tarjeta QR y página app/instalar/. v46.78 (30/11/2026): guía nueva de instalación en la app de asociados (portada, un paso por pantalla con capturas reales del iPhone, «Ahora hazlo tú», aviso dentro de WhatsApp, «Ahora no, usarla así», botón fijo «Instalar la app» y «¿No lo consigues?» por WhatsApp). v46.77 (28/11/2026): sustituye el vídeo de presentación v1 por el v2 en info/ (1:53; solo el tramo de ayudas, como AY-10); sin cambios en la app. v46.76 (28/11/2026): «Invitar a alguien» e info/ como el vídeo de ayudas v3 (hasta 2.000 €, lo pendiente se resta, con aval una sola vez), «Nombre I. te invita», cada opción abre su parte; sin cambios de reglas. v46.75 (28/11/2026): sustituye el vídeo de ayudas v8 por el v3 en info/ (2:15); sin cambios en la app. v46.74 (28/11/2026): lo que cobrará al terminar la permanencia, una sola función (salidaPrevistaFin) para Avisos, Permanencias y la app de asociados: cuenta los aportes que quedan por pagar hasta su último mes y resta la ayuda que le quedaría pendiente (antes Avisos solo contaba lo ya pagado: 660 € en vez de 720 €). // v46.73 (28/11/2026): SA-8 · quien salió vuelve desde 3 meses después de cobrar su salida; sin incidencias, sin aval; con incidencias decide el coordinador (con aval, sin aval o no entra); no se repite el bono de referido; las personas nuevas, siempre con aval (GE-1). // v46.72 (28/11/2026): Cobros · la cuenta con el responsable sale plegada por defecto en una línea («Cuenta con Marlene ⌄»), con una etiqueta solo si hay algo que mirar (le debes, o dinero de meses anteriores); al tocarla se despliega como en la v46.71. Solo la vista. v46.71 (28/11/2026): Cobros más simple, SOLO LA VISTA (ninguna cifra ni regla cambia): tarjeta «Cuenta con…» con la cifra grande y una etiqueta de estado, lo retenido como línea naranja que abre su ficha (fecha, editar, quitar), dos botones y «⋯ Más acciones»; nota del grupo en una línea; cada persona en una línea con un círculo que marca o desmarca todo lo suyo (cgPersonaToggle) y el detalle al tocar el nombre; «Las cuentas del mes» con el previsto como resultado principal mientras el mes está abierto. v46.70 (28/11/2026): «＋ Lo tiene <responsable>, sin persona» también con la cuenta del mes liquidada (línea «✅ Cuenta de … liquidada» y al abrir «Ver detalle»), y «＋ Pendiente anterior acordado» también al abrirla: dependen de que el mes esté abierto, no de que la cuenta esté a 0 (fallo visto por Ángel en noviembre con Gabriel). v46.69: v46.69 (27/11/2026, Maestro v18.91 · GE-7, FO-2, AY-9): «Lo tiene el responsable» en Cobros (la persona sigue marcada y al día; su dinero no cuenta para ayudas hasta que él lo entrega: dineroAyudasMes resta ret y suma lo entregado de meses anteriores); pendientes de meses anteriores que pasan solos, una línea por mes, cubiertos del más antiguo al más nuevo (_cgRet, js/grupos.js; sin escribir en meses cerrados); «Pendiente anterior acordado»; «Lo tiene el responsable, sin persona» (tieneSin: lo que le sobró del grupo, baja el disponible de su mes y pasa como lo demás); fecha acordada; aviso arriba en Cobros desde el día 1 del mes siguiente; WhatsApp en el formato de Ángel; acta y cierre con lo retenido; cuadres 1 y 2 de la auditoría con lo retenido y lo recuperado; la lista no llega a la app de asociados. Sin «lo tiene» ni «acordado», todo da igual que antes. v46.68 (26/11/2026): cuotas sin tope fijo de 12 en todos los formularios (cuotasMaxPara: AY-10 y AY-1, como el simulador); «← Volver» y atrás del iPhone en el simulador; cuenta con el responsable como suma visible, sin «Ver detalle». v46.67 (26/11/2026): Cobros · cuenta con el jefe de grupo en cascada (la misma fuera y dentro; marcar a alguien resta; «Me pagó a mí»; entregas a cuenta sin restar dos veces; «Ayuda pagada» con importe y aviso) y notas personales del coordinador (privado/notas, fuera de la contabilidad). v46.66 (26/11/2026): el aviso «Nueva versión disponible» de la app del administrador ya no sale sin motivo: lee la versión del index.html publicado (su ?v=, igual a APP_VERSION) y solo avisa si es más nueva que la de la pantalla (js/aviso-version.js), en vez de comparar las cabeceras ETag/Last-Modified, que GitHub Pages da distintas según el servidor. «Actualizar» ya no da la versión por vista. // v46.65 (25/11/2026, Maestro v18.87 · AY-10, AY-1, LI-4): el límite de una ayuda nueva cuenta el capital que queda por devolver (sin retorno) de sus ayudas activas y de sus solicitudes sin otorgar (capitalPendienteDe, limiteAyudaNuevaDe en js/reglas.js); asociados con su máximo de AY-10 y Asociado Libre con 500 €; terceros sin cambios. validarApoyo lo comprueba al otorgar, cambiar una solicitud o editar una ayuda, sin sumar esa misma (sin = {sid}|{lid}); simulador, «¿Cuánto puedo pedir?», «Pedir esta ayuda» y «Cambiar mi solicitud» lo restan; aviso al apuntar una solicitud que no cabría; aviso nuevo en la auditoría (también nh_auditoria.py). Vale para lo que se conceda desde REGLAS.AY_PENDIENTE_DESDE = 2026-12 (GE-5); las ya concedidas conservan sus condiciones (AY-2). // v46.64 (25/11/2026): app de asociados, «Cambiar o anular mi solicitud» solo ofrece las cuotas que puede pedir según su permanencia y su aporte (AY-10, AY-1; _nhaSolCuotasMax, como el simulador; antes 15 a cualquiera); si Firebase rechaza una petición, «No se ha podido enviar: avisa al coordinador» (_nhaErrEnvio; antes culpaba a la conexión). Reglas de Firebase v46.64 publicadas el mismo día: hasta 15 cuotas (antes 12). // v46.63 (19/11/2026): WhatsApp del enlace, «Este enlace es solo tuyo: no lo compartas.» (antes «Es solo tuyo…»). // v46.62 (19/11/2026, grabación del iPhone de Ángel): solo textos de los 3 pasos de iPhone (≡ a la izquierda de la dirección, «desliza un poco hacia arriba», «Añadir» arriba a la derecha) y en el WhatsApp del enlace «(si no salen, toca «Ponla en tu móvil»)». // v46.61 (retoques de «Instálala en tu móvil», 19/11/2026; textos iguales a las tarjetas): pasos cortos, como mucho 2 frases (iPhone: ··· → Compartir; «Añadir a pantalla de inicio» o «Editar acciones»; «si ves Abrir como app web, déjalo encendido» y «Añadir». Android: ⋮ → «Instalar y crear acceso directo» (o «Instalar aplicación») → «Instalar»); lo excepcional en el bloque «¿Te atascas?» (nhaAtascoHTML, con Samsung Internet); el botón verde de Android, debajo, como atajo; Chrome en iPhone ya no recibe «Abrir en Safari» (sin CriOS, retoque 3). Prueba real en iPhone (19/11, iOS 27.2.1): WhatsApp abre en Safari; la barra de Safari tiene ≡ y Compartir pide «Ver más» → pasos de iPhone al día; el aviso «Abrir en Safari» solo si el navegador no es Safari y la app no está instalada (retoque 4, solo para el aviso), y en Safari «¿No ves los botones? Están en la barra de abajo: toca ≡ o ···»; los avisos breves de la app de asociados salen abajo (tapaban «Hola, …»). Antes: v46.60 // v46.60 (encargo «instalación de la app de asociados», 19/11/2026): «Ver cómo instalarla» y los pasos de la bienvenida se ven en la MISMA pantalla (hoja nhaInstPanelHTML, app/app.js): antes llevaban a instalar/, sin el código, y el icono creado desde allí no abría la cuenta. Pasos solo del móvil de cada uno (nhaPasosHTML): iPhone ··· → Compartir → «Añadir a pantalla de inicio» → Añadir, con una flecha animada hacia los botones de Safari; Android, camino principal ⋮ → «Instalar aplicación» → Instalar (el botón verde solo si Chrome lo ofrece: su aviso automático necesita un service worker, regla crítica 4). Aviso «¿No ves cómo instalarla? Toca ··· / ⋮ y elige Abrir en Safari / Chrome». Al abrir desde el icono: «✅ Tu app está lista» la primera vez; sin código, cómo arreglarlo (iPhone: borrar el icono y reinstalar desde el enlace; Android: abrir una vez el enlace en Chrome). instalar/ avisa de que desde ahí no se instala. Antes: v46.59 // v46.59 (Ángel 18/11/2026 20:01 y 20:03: las dos apps se adaptan solas a cualquier pantalla y letra): cuadro «Puedes pedir hoy» del simulador con el título en una línea, «Permanencia» y «Aporte» con el dato debajo, en verde «Puedes pedir · Cuotas · Cada cuota» cada dato bajo su nombre y «Terminas de pagar en …»; filas «nombre · dato» que bajan de línea, nombres y pestañas sin cortar, botones que pasan a la línea siguiente y cifras grandes con clamp() (css/nh.css y app/app.css, bloque «DISEÑO QUE SE ADAPTA SOLO»); verificar_app.js con la prueba obligatoria «pantallas y letra» (320, 375, 430 y 768 px; letra normal y +30 %). Sin cambios de cálculos. Además (Ángel 20:08): en el paso 3 del simulador, campo para escribir la cantidad exacta con − y + de 50 en 50 y teclado numérico (simgEscribe, simgPaso; si pasa de su límite, «Para X € puedes:»); botones de importe y de cuotas de 48 px y foco visible; el resultado y el cuadro «Puedes pedir hoy» se anuncian al lector de pantalla (aria-live, _simgAnunciar). Antes: v46.58 // v46.58 (encargo «ajustes-simulador-ayuda», Maestro v18.84): 12 meses con 100 € o más, hasta 11 cuotas (REGLAS.CUOTAS_12_100; con 12 meses nunca caben 12, AY-1 y AY-3); simulador guiado: el paso 3 arranca en lo que puede pedir hoy con sus cuotas máximas, el cuadro verde no repite la cifra mientras la permanencia y el aporte son los suyos («Cambia la permanencia o el aporte y mira hasta dónde llegas») y avisa «Esta ayuda la revisa antes el coordinador» por encima de 1.000 € o de 12 cuotas (AY-5); Asociado Libre con 500 € y 5 cuotas (limiteAyudaDe/cuotasMaxDe, _simgFuera; antes salía con 700 €); app de asociados: la cifra en el botón «¿Cuánto puedo pedir?» de Inicio (nhaPedirBotonHTML) y más espacio bajo el contenido (la barra de abajo tapaba el último botón con la letra grande del iPhone). Antes: v46.57 // v46.57 (ficha «aviso-nombre-repetido-asociado», opción C, y vuelta tras salir, SA-6/SA-8): el alta no crea a nadie con el nombre de otra persona (asociado o tercero; mismo criterio que la auditoría, control 7, y que al renombrar); aviso en el formulario, sin confirm(): asociado ↔ tercero sigue con «Convertir en asociado»; quien salió y ya cobró su salida puede volver con «Darle de alta de nuevo» (dos toques): ficha nueva y la antigua pasa a «Nombre (salió mmm. aaaa)» con todo su historial; con la salida sin pagar no se crea nada (_altaCoincide, js/personas.js). Antes: v46.56 // v46.56 (Maestro v18.82 · AY-10, AY-5, AY-8, encargo «Tu ayuda crece con tu aporte»): límite y cuotas según permanencia y aporte (limiteAyudaCon, cuotasMaxCon, aporteQueCuenta en js/reglas.js; js/maestro.js VECES_*, CUOTAS_*, tope 2.000 €, cuotas máx. 15, aviso de aprobación por encima de 1.000 € o 12 cuotas); compromiso de mantener el aporte (aporteAlto); una sola ayuda como tercero (solicitudes desde el 01/12/2026); simulador guiado en las dos apps (simGuiadoHTML, js/ayudas.js; «Quiero…» solo en la de asociados; terceros con «Sin asociarme»); fuera la tarjeta «Dos llaves» y la palabra «llave»; info/ con la tabla nueva. Antes: v46.55 // v46.55 (Maestro v18.80 · AY-9, encargo «lista de espera», 2.ª parte): app de asociados, tarjeta «Tu solicitud de ayuda» en Inicio (nhaSolicitudHTML, app/app.js; vista previa «Asociado» y «AsociadoSiguiente»): importe, cuotas y cómo va (la pediste · el coordinador la ha apuntado · «En espera: cuando esté lista, te avisamos por WhatsApp»; si pasó de mes, etiqueta «Sigue en la lista» y «Sigue en la lista, de las primeras: no tienes que pedirla otra vez»; si no se otorga, la tarjeta desaparece: textos de Ángel del 17/11/2026, sin fechas ni hablar de falta de dinero); nunca su puesto ni las de otros. «Cambiar o anular mi solicitud» envía una petición (tipo solicitud); en tu app llega a Ayudas («Cambios pedidos en solicitudes», Aplicar / No; solo si la solicitud es de quien lo pide y el cambio pasa validarApoyo; so.camUlt, so.anulada). La ficha privada lleva de su solicitud pedida, historial (mes, a, motivo), camUlt y anulada. Reglas de Firebase v46.55. // v46.54 (Maestro v18.80 · AY-9, encargo «lista de espera», 1.ª parte): Ayudas › Solicitudes: botón «Otorgar las N que alcanzan» (resumen con quién, cuánto, cuotas y quién entrega; las de más de 1.000 € marcadas como aprobación AY-5; dos toques; registra cada una con registrarAyudaAprobada, lo mismo que «Otorgar»; ids de ayuda únicos aunque se registren seguidas); en la que no alcanza, «Pasar a <mes siguiente>» (la primera de su grupo, con su fecha original y so.historial) y «Aporte temporal» (elige quién lo pone y abre el aporte puntual con lo que falta; límites de AT-1, 100–2.000 €, antes 500–3.000); «Lo que se queda sin atender» (este mes y media de hasta 3 meses). Las peticiones de la app guardan la fecha en que se pidieron (pedida). // v46.53 (Maestro v18.77 · AY-10, encargo «Dos llaves», 2.ª parte): app de asociados, tarjeta «🔑 Dos llaves» en Inicio (nhaDosLlavesHTML, app/app.js): su límite de hoy, qué llave tiene, la tabla 500 / 1.000 / 2.000 € con «Tú hoy» y solo los botones de lo que le falta («Quiero pasar a 24 meses», «Quiero subir mi aporte a 100 €»), que envían una petición (tipo perm / aporte) con dos toques; lo pedido se recuerda hasta que llega la respuesta (m.cambioUlt). Sin opción de bajar el aporte (se habla con el coordinador, AP-4). Las preguntas frecuentes dicen las tres filas de las dos llaves (en la v46.52 decían 2.000 € para todos con 24 o 36 meses). // v46.52 (Maestro v18.75 · AY-10, encargo «Dos llaves», 1.ª parte): las dos llaves. Límite de una ayuda a un asociado: 500 € con 12 meses, 1.000 € con 24/36/indefinida, 2.000 € con además aporte habitual de 100 € o más y el último mes pagado a 100 € (limiteAyudaDe, tieneLlave2; tope 2.000 €, antes 3.000 €). validarApoyo y la auditoría lo aplican; la ayuda guarda aporteEnConcesion y llave2 (AY-2). Solicitudes propone el orden por aporte habitual (AY-9; ▲▼ sigue mandando). Inicio: «🔑 Dos llaves · cambios pedidos» (aporte y permanencia pedidos desde la app, Aprobar / No aprobar; m.cambioUlt). No deja bajar el aporte con una ayuda de más de 1.000 € con la llave 2 sin terminar; el cierre avisa si ese mes paga menos de 100 € (decide el coordinador). Simulador: barra hasta 2.000 € con las dos llaves (1.000 € los demás) y límites de cada persona. // v46.51: corrección urgente — la app de asociados no abría desde la v46.50 (se quedaba en «Cargando tu cuenta…»): render() llamaba a _usoTick (js/torre.js) y la app de asociados no cargaba ese archivo. Ahora lo carga (app/app.js) y las dos llamadas del registro de uso (render y save) están protegidas por si faltara. Sin cambios en datos, cálculos ni reglas. // v46.50 (Maestro v18.73 · FO-8): pestaña «Torre de control» (Más, y una línea de estado en Inicio que
// también la abre): el resumen nocturno del revisor (cómo está todo, versiones, avisos del mes, bandeja de propuestas con
// Aprobar/Descartar/Más tarde, último informe mensual), leído de torre/resumen; si todavía no hay resumen o no se puede leer,
// dice «Sin datos de la Torre todavía» en vez de fallar. Registro de uso (punto 5 del encargo, aprobado): pantalla, hora,
// duración y nº de anotaciones (nunca nombres ni importes), en memoria y subido como mucho una vez por sesión. Necesita las
// reglas v46.50 de Firebase (publicadas el 16/11/2026, antes del commit de esta versión). // v46.49: app de asociados, «Tu persona autorizada» (Más) es una tarjeta plegable: cerrada por defecto, una línea con el título y su estado (Elegida / Sin elegir / Cambio pedido); se abre al tocarla. «Persona de confianza» pasa a llamarse «persona autorizada» en las dos apps (Maestro v18.71). // v46.48: mejora la legibilidad de todo el panel de Administración en ordenador y aplica al logotipo NH el mismo haz de luz suave de Asociados; móvil, datos, cálculos y funciones sin cambios. // v46.47: acabado final del panel general aprobado en ordenador, sin la etiqueta de previsualización; móvil, datos, cálculos y funciones sin cambios. // v46.46: panel general aprobado para Administración en iPad y ordenador, con la información del Inicio móvil, gráficos secundarios, tipografía legible e icono animado; vistas de teléfono, datos, cálculos y funciones sin cambios. // v46.45: persona de confianza (Maestro v18.69 · SA-11): en la app de asociados, Más › «Tu persona de confianza» (el nombre oculto en un desplegable, los 4 pasos para recogerlo, «Ver cuánto recibiría» y pedir elegirla o cambiarla); en tu app, la petición se aprueba o rechaza en Inicio (hasta aprobarla sigue valiendo la anterior), se anota a mano en la ficha (⚙️ Gestión › 🤝) y Más › Personas de confianza las lista. Necesita las reglas v46.45 de Firebase. // v46.44: corrige Inicio y moderniza Cobros en iPad/ordenador: selector de mes real, cifras explicadas, tipografía legible y gráfico circular correcto; móvil, asociados, datos, cálculos y funciones sin cambios. // v46.43: Administración adopta fielmente la Opción 3 animada de Figma en iPad y ordenador, conectada a los datos y cálculos existentes; móvil y app de asociados sin cambios. // v46.42: nueva interfaz editorial solo para Administración en iPad y ordenador (desde 768 px), con navegación adaptable y movimientos suaves; teléfono, app de asociados, datos, cálculos y funciones sin cambios. // v46.41: corrección en «Si sales hoy»: «Te faltan N aportes» contaba uno de menos cuando el aporte del mes en curso aún no estaba pagado. // v46.40: Maestro v18.64 (SA-1): para salir se avisa con 1 mes, con cualquier saldo (antes 2 o 3 meses con saldos altos); el aviso vale para el mes si llega hasta el día 15. La ventana de salida lo recuerda y «Si sales hoy» lo dice en la app de asociados. // v46.39: app de asociados - la pregunta «¿Y si quiero salir del fondo?» pasa a «Si salgo hoy, ¿cuánto recibo?» y su ejemplo es con los datos de la persona; el mismo cuadro «Si sales hoy» sale en «Mis aportes y beneficios» («¿Y si salgo hoy?») y en «¿Cuánto recibiré al terminar?», con el beneficio que dejaría y cuántos aportes le faltan para no perderlo. // v46.38: Cobros > grupo > Cuenta con el responsable: «🕒 ＋ Alguien paga más tarde» (persona y día, solo ese mes): sigue pendiente, pero se aparta y la cuenta dice «Te da ahora»; el WhatsApp de su cuenta lo resta aparte y termina en «FALTA AHORA». // v46.37: PE-5 (Maestro v18.62) - en Inicio › Permanencias: «💬 Avisar» envía por WhatsApp el aviso a quien termina sus 12 o 24 meses; si pasa el último mes sin decisión, «✓ Ampliar a N meses» (dos toques) la amplía al tramo siguiente y guarda m.ampliaSola; el mes siguiente «↩ Dice que termina» deshace la ampliación y abre la salida como al final de la permanencia. // v46.36: instalar en iPhone - el paso 1 de la pantalla de llegada y la página de los dibujos dicen «Si no ves Compartir, toca primero los tres puntos ··· de abajo» (la pista iba en el WhatsApp largo que se acortó en la v46.34). // v46.35: app de asociados - cada tarjeta de Inicio lleva a su detalle («Ver las cuotas de mi ayuda», «Ver mis aportes y beneficios», «¿Cuánto recibiré al terminar?»); si este mes no hay cuota se dice cuál es la próxima; en Ayudas, arriba, lo que queda por devolver y cuándo termina; «Mis aportes y beneficios»; en Mi grupo, «Anotado por el coordinador» y «Falta por anotar»; el aviso de instalar pasa a una línea desde la segunda vez; la permanencia nunca muestra meses negativos. // v46.34: llegada del enlace: el WhatsApp de la app es corto (saludo, enlace y «sigue los 3 pasos»; los pasos se leen en la pantalla); en Más › App de asociados se ve iPhone o Android en cada instalación y el recuento; pasos de Android con «Instalar»; página info con «¿Qué te interesa más?» y los dos botones encima del vídeo. // v46.33: contraste (WCAG 4,5:1): el aviso «Hay una versión nueva» y su botón pasan al naranja oscuro #A64B19; en la app de asociados, «Enviar por WhatsApp» de Invitar pasa al verde oscuro #15803D. // v46.32: acta - «terminada» en la línea de su cuota; ayudas concedidas en columnas; «Caja del mes»: dónde está el dinero del fondo (prestado + caja) y de quién es (asociados + excedente o − déficit), las dos partes suman lo mismo. // v46.31: actas de cierre - desplegable con el acta de cada mes; acta más simple (aportaciones + cuotas = cobrado, sin filas a 0 ni efectivo contado, agosto 2025 «Asociados fundadores»); carpeta de control de una hoja con el nº y el importe de ayudas por separado; documentos que no se salen del folio en el ordenador; «Caja del mes» ya no se pierde al imprimir. // v46.30: app de asociados - «No podemos abrir tu cuenta» con «Pedir mi enlace» directo al WhatsApp del coordinador; «coordinador» en vez de «administrador» en sus textos. // v46.29: app de asociados - el botón de «Falta tu código» dice «Pedir mi enlace». // v46.28: la app de asociados avisa «Hay una versión nueva» con el botón Actualizar. // v46.27: Invitar a alguien más sencillo: sin «Tu WhatsApp», «Así le llegará» ni «Copiar el mensaje»; título y botones más claros y el bono en positivo. // v46.26: Invitar a alguien y aviso del bono activados para todos los asociados. // v46.25: pagina info - las barras de Quiero entrar laten hasta tocarlas. // v46.24: pagina info - cuadro de ayudas en dos cajas con cifras grandes; barras Elige tu ayuda / Elige tu cuota. // v46.23: pagina info - avisos cortos y resumen de ahorro en el formulario. // v46.22: pagina info - formulario con barras como el simulador y aviso solo al pasar el limite. // v46.21: pagina info - iconos de linea, flechas de cerrar visibles, formulario sin mezclar ayuda y ahorro. // v46.20: pagina info - una parte abierta a la vez, barras con vida, tabla en cajas, titulo nuevo. // v46.19: pagina info con partes cerradas, tabla en dos bloques y barras de cuotas. // v46.5: el mes no se puede cerrar si la auditoría tiene errores; el día antes del cambio de mes (por defecto el 24) Inicio avisa si el mes sigue sin cerrar; «👁️ Ver como lo ve» y «Ver su app» abren la app nueva de la persona; la ficha se abre arriba y al volver se recupera el sitio de la lista; número y «€»/«%» siempre en la misma línea; la tabla de la carpeta de actas se desplaza sola en el móvil · v46.4: los enlaces antiguos (?socio=, ?grupo=, ?grupoppal=) ya no muestran datos: dicen «Este enlace ya no se usa» y ofrecen «Pedir mi enlace a Angel»; «Copiar su enlace», «Enviar por WhatsApp» y la bienvenida usan el enlace de la app nueva; los enlaces de grupo ya no se envían (cada persona tiene su app); preparado para cerrar la lectura de nh/data solo al administrador · v46.3: Cobros más corto: una línea por concepto («Aporte», «Cuota 3/12») y, con bono, «Paga 40 € (50 − 10 de bono · nombre)»; la ✕ de quitar personas, «Añadir a este grupo» y «Eliminar grupo» solo en «✏️ Editar grupo»; sin el número de cada cuota; en Inicio, el cuadro del estado del mes siempre verde con el estado en una pastilla («Faltan 45 cobros») y «En caja hoy» solo si es distinto de «Disponible»; solicitudes de ayuda con los tres botones del mismo tamaño en una línea y «Faltan … €» en un recuadro; menos negrita (solo títulos, nombres y dinero) · v46.2: arreglos de la revisión de tu app: «No otorgar» ya no se sale de la tarjeta; el correo de la sesión no queda tapado; cifras y «€»/«%» sin partir (resumen del grupo, «retorno 5 %», «1 pendiente»); en Cobros, importes y «Total» en la misma columna y, con bono, «Paga 40 € (50 − 10 de bono)»; cabecera de Personas en su sitio; Permanencias dice «N avisos este mes» en Inicio y «N en los próximos 3 meses» en Más · v46.1: app de asociados: «Lo que te toca este mes» como una suma (aporte + cuota, el total debajo con su raya) en vez de «Corresponde este mes»; Mi grupo dividido en «Quién falta» y «Al día» y cada persona como una suma; iconos de línea en Inicio; «Tus avisos» ya no repite la cuota de este mes; aviso de instalar más amable · v46.0: un asociado no tiene aporte que cobrar en los meses anteriores a su alta (al convertir un tercero en asociado, la cuenta del grupo de meses pasados le pedía el aporte y salían «pendientes» falsos) · v45.99: la auditoría avisa (ámbar) de solicitudes repetidas: una pendiente cuando esa persona ya tiene otorgada la ayuda de ese mes, o dos pendientes parecidas para el mismo mes; compara nombres sin tildes, mayúsculas ni letras repetidas (nombre y primer apellido) · v45.98: botón «✏️ Importe» en cada solicitud pendiente (también en las de meses siguientes): cambia el importe y las cuotas sin «no otorgarla» y apuntarla otra vez; mantiene su fecha y su sitio en la cola, y la cuenta con el responsable toma el importe nuevo · v45.97: movimientos suaves (bloque 4): las ventanas suben al abrirse (250 ms) y bajan al cerrarse (150 ms) en las dos apps; en tu app, lo que se despliega aparece deslizándose y la flecha gira; con «Reducir movimiento» del iPhone no se mueve nada · v45.96: sistema de diseño en Ayudas: tarjetas con el borde, la sombra y las esquinas del sistema, títulos a 17 px, y los desplegables («¿De dónde viene lo cobrado?», «Otorgadas», «No otorgadas», «Ayudas entregadas») con la flecha fina y más fáciles de tocar · v45.95: sistema de diseño en la Ficha: los botones de «Gestión» con un solo estilo (blanco, borde fino, texto verde oscuro, icono verde) en vez de seis colores; en «Zona delicada», «Salida o pausa» con borde rojo a juego con «Eliminar ficha» (que sigue igual, con dos toques) · v45.94: sistema de diseño en Personas: cada grupo es una sola tarjeta con las personas separadas por una línea fina (antes una tarjeta por persona), filtros con borde fino · v45.93: sistema de diseño en Cobros: tarjetas con el borde, la sombra y las esquinas del sistema, títulos a 17 px, «Cuentas de meses anteriores» con la flecha fina, y el ✕ de quitar del grupo en gris (rojo solo al confirmar) · v45.92: sistema de diseño en Inicio: icono de línea en «Avisos» (antes campana de colores), Permanencias y Salidas previstas con la flecha fina de Gestión (abajo / arriba) y borde fino, títulos de tarjeta a 17 px, accesos rápidos con el borde y la sombra del sistema · v45.91: sistema de diseño (bloque 3), primera pantalla Gestión: lista fija de colores, letra, espacios y esquinas (variables --nh-* en nh.css); en Gestión filas sin raya de color a la izquierda, flecha fina igual en todas (abajo / arriba / derecha), títulos de grupo sin icono, pastillas de un solo estilo (verde suave para contar, naranja suave para avisar), Auditoría interna con borde fino; las filas se anuncian como botón abierto o cerrado y se abren con Intro · v45.90: colores de texto que se leen bien (WCAG 4,5:1): el naranja de los textos pasa a #A64B19 (variable --warm-txt; barras, fondos y bordes siguen en #E07A3A), rojo de texto #A63A20, marrón #94571A, dorado #7A5F12, gris de Histórico #6E6048; pastillas de Gestión, contador de Personas y botón de WhatsApp de la app de asociados algo más oscuros; contorno verde de foco con teclado; con «Reducir movimiento» se paran animaciones y transiciones · v45.89: accesibilidad básica sin cambiar el aspecto: tu app deja ampliar con dos dedos (en iPhone los campos de menos de 16 px pasan a 16 para que no amplíe solo); los interruptores de pagado dicen qué marcan («Marcar pagado: Aporte mensual · Nombre») y si están marcados; los campos toman el nombre de su etiqueta; las ventanas se anuncian como ventana, reciben el foco, se cierran con Esc y devuelven el foco al botón que las abrió; «Actualizar» del pie de la app de asociados, más alto para el dedo · v45.88: la letra sigue al iPhone solo a la mitad (como mucho un 20 % más grande; entera se veía demasiado grande) · v45.87: las dos apps siguen el tamaño de texto del iPhone (Ajustes › Pantalla y brillo › Tamaño del texto): con letra grande se agranda toda la pantalla, hasta un 40 % («Texto grande» sigue valiendo: se usa lo mayor); con letra grande nada se corta: en la app de asociados «Total aportado» y «Beneficios» uno debajo del otro, pestañas de la ficha en dos filas, nombres de Personas enteros, el importe del aporte baja de línea en Cobros si no cabe y en la cabecera solo el icono del mes; acabado: cifras del mismo ancho (columnas alineadas), títulos sin una palabra sola abajo y espacio entre «Auditoría» y «cuadra» en Inicio · v45.86: tarjeta de bienvenida: «Ya somos N miembros» (asociados y terceros con ayuda activa) en vez de «N asociados»; nombre de la asociación, eslogan y etiquetas de los cuadros más grandes y legibles (etiquetas en blanco, ningún texto por debajo de 34 px) · v45.85: Cobros › grupo: «💬 Enviar lo que toca pagar» (lo que paga cada persona y el total del grupo, a quien elijas del grupo) en vez de «Compartir enlace del grupo» (enlace antiguo); la cuenta con el responsable se puede cerrar («✕ Cerrar») y queda en una línea · v45.84: teléfonos desde los contactos: para quien no coincide por nombre, sugerencias («¿Es alguno de estos?», contactos con su mismo nombre o apellido) y un buscador; al comparar se ignoran signos y emojis · v45.83: las librerías de PDF e imagen (html2canvas 1.4.1 y jsPDF 4.2.1, antes 2.5.1) se cargan con su huella (integrity): si el archivo de internet estuviera alterado, no se ejecuta · v45.82: app de asociados en Android: botón «📲 Instalar mi app» que abre el diálogo de instalación de Chrome (manifest con nombre e icono NH solo en Android; en el iPhone sigue igual, con el código en el icono; sin service worker); en el iPhone, qué hacer si se abrió dentro de WhatsApp; el mensaje de envío dice que el enlace es solo para instalarla y que después se entra siempre desde el icono · v45.81: Cobros › grupo: el total de cada persona va debajo de su aporte y sus cuotas, como una suma («Total»), en vez de arriba junto al nombre · v45.80: más cuadres en la auditoría: cada salida suma bien (cuadre 4) y los asociados que aportan son los mismos en Inicio y en Cobros (cuadre 6); en Más › Revisión, «Revisar las fichas ahora» comprueba que cada asociado ve en su app lo mismo que el administrador (cuadre 5) · v45.79: la auditoría comprueba los cuadres del dinero del mes: lo cobrado igual en Inicio, Ayudas y Cobros (cuadre 1), la caja del mes contra la caja oficial (cuadre 2) y la cuenta de cada responsable (cuadre 3); avisa de lo entregado sin marcar y de lo que la asociación tiene que pasar a un responsable; en Inicio, «cuadra · N avisos» · v45.78: un tercero que ya pagó todas sus ayudas sale de la app de asociados (enlaces, envíos y teléfonos) y su ficha se cierra; «Ver» abre la app de la persona en modo vista: no cuenta como instalada, no se guarda en tu móvil y arriba «← Volver a mi app de administrador» · v45.77: corrección: lo que pone la asociación a un responsable («Ya le he pasado los X €») ya no cuenta como cobrado en Inicio ni en el dinero del mes (contaba dos veces y el disponible salía de más) · v45.76: cuenta del grupo por WhatsApp más fácil: «Total del mes» en vez de «De tu grupo»; el resultado sin signo menos y en palabras («A TU FAVOR», «ME ENTREGAS» o «CUADRADO»); «Los X € que faltan los pone la asociación: te los paso yo (en mano o por Bizum)»; si te entregan a ti, basta la tabla · v45.75: app del administrador en tablet y ordenador: en pantalla ancha (desde 1.000 px) menú a la izquierda, Inicio en 3 columnas y Cobros a dos columnas (grupos a la izquierda y el grupo abierto a la derecha); en tablet en vertical, más ancha e Inicio en 2 columnas; en el móvil no cambia nada · v45.74: la cuenta del grupo por WhatsApp con el importe delante en un recuadro y el concepto detrás (con la letra grande del móvil la tabla se partía) · v45.73: teléfonos de los asociados guardados aparte (privado/telefonos, solo el administrador; necesita las reglas v45.73 de Firebase) y «📇 Cargar teléfonos desde mis contactos» en Gestión (archivo .vcf del iPhone: la app empareja por nombre y se confirma de un toque); el ticket de WhatsApp de la cuenta del grupo solo con caracteres sencillos y 24 de ancho para que las columnas cuadren en el móvil · v45.72: cuenta con el responsable en tres partes: arriba la cuenta real («Te entrega» o «Le pasas tú (la asociación)», con «＋ Ya le he pasado los X €»), en medio el «Plan del mes» (sale solo con las solicitudes y salidas pendientes del grupo; enviar el plan; «está de acuerdo: hacerlo real» con lo que falta por hacer) y abajo «Movimientos» plegado; los WhatsApp como ticket con el RESULTADO (plan, hecho y cuenta cerrada); app de asociados: si se abre sin el código, explica qué enlace tocar y «Pedir mi enlace a Angel»; el mensaje para instalar la app lleva un solo enlace (el suyo); «Reenviar a los que aún no la han instalado», uno a uno · v45.71: tarjeta de bienvenida para el grupo de asociados (diseño de gala con marco dorado) en la ventana «Bienvenida» (tras el alta y desde la ficha): nombre, quién le invitó, bono, desde cuándo y cuántos asociados somos; ella/él; se comparte como imagen · v45.70: app de asociados: si se abre desde el navegador (sin el icono NH), aviso arriba en Inicio «Aún no tienes la app instalada» con «Ver cómo instalarla»; desaparece al abrirla desde el icono · v45.69: cuenta con el responsable: se ven las solicitudes pendientes de su grupo para ese mes y entran solas (marcadas) en «Simular ayudas»; la misma persona no puede entrar dos veces (si ya tiene solicitud, se usa esa) · v45.68: cuenta con el responsable del grupo: «＋ Salida que paga …» (paga la salida de alguien de su grupo con lo que recoge; queda marcada como pagada) y la simulación puede incluir esa salida; el WhatsApp de la simulación en palabras del responsable («Los X € que faltan te los pasa la asociación») · v45.67: mensaje de WhatsApp de la app de asociados: primero cómo instalarla (iPhone y Android, paso a paso) y el enlace al final, para que lo lean antes de tocarlo · v45.66: Mi grupo: «Grupo de Nombre» en vez de «Cada persona» y las instrucciones en «¿Cómo se usa?» (plegado); cada persona como en Cobros del administrador: una línea por cosa («Aporte 50 € ▾», «Cuota 1 de 5», «Última cuota») y cada cifra una sola vez · app del administrador: al cerrar un mes anterior se vuelve sola al mes de hoy (desde el día 25, el siguiente), y si se abre la app con un mes anterior ya cerrado, también · v45.65: app de asociados: «Tus avisos» en Inicio; «Meses aportados»; en Mi grupo, botón «Aporte: 50 € ▾» para elegir el aporte antes de marcar y su explicación arriba; todas las flechas de lo que se despliega o lleva a otra pantalla, grandes, en un círculo verde · v45.64: app de asociados: una sola letra moderna (la clásica solo en el título de cada pantalla); «Lo importante» sin «Para ti»; quien ya ha salido ve en Ayudas que lo que le falta se descuenta de su salida; los terceros solo ven sus preguntas · v45.63: app de asociados: «Asociación Nuevos Horizontes»; el mes de «Corresponde este mes» en su propia línea; sin iconos repetidos en los títulos de los cuadros; Mi grupo explica el círculo y la flecha (más grande); fuera «Tener la app en el móvil» de Más; quien ya ha salido solo ve su salida y lo que tiene (no «corresponde este mes» ni simuladores); «No tienes ayudas activas» · v45.62: pasos con dibujos grandes para poner la app en el móvil (app/instalar/, pública y sin datos): enlace en el mensaje de WhatsApp de la app y en la bienvenida; el mensaje dice «ayudas» en vez de «apoyos» · v45.61: «📲 instalada»: la app de asociados avisa la primera vez que se abre desde el icono del móvil (solo fecha y tipo de móvil, colección instalaciones); en Gestión › App de asociados se ve quién la tiene instalada (necesita las reglas v45.61 de Firebase) · v45.60: app de asociados más clara: cabecera solo «Hola, Nombre · Nuevos Horizontes» (sin el mes, que ya sale abajo); títulos sin subtítulo; letra negra en vez de gris; texto blanco puro en los cuadros verdes; sin naranjas; «¿Cómo funciona?» plegado en Tu control · v45.59: app de asociados: botón «‹ Atrás» arriba en todas las pantallas menos Inicio; en Mi grupo, «Aporte de 50 € · ¿Pone más? Elegir» antes de marcar · v45.58: Mi grupo más limpio: sin iniciales; al marcar a alguien se cuenta su aporte de 50 € y, si puso más, «Cambiar»; WhatsApp a cada persona más claro («Cuota 5 de 5 de tu ayuda de junio: 125 €. ¡Es la última!»); «Cerrar» en la ficha y al tocar el nombre se cierra todo · v45.57: los importes se leen a la española en todas las casillas («7.209,50», «7209,50» o «7209.50» = 7.209,50 €; «1.000» = 1.000 €): gastos administrativos, solicitudes de ayuda y entregas y simulador de la cuenta del grupo · v45.56: app de asociados: «Tu control» en Mi grupo (el responsable marca en su móvil quién le ha pagado, sin tocar los datos; WhatsApp al administrador y a cada persona con solo lo suyo); botón «Volver» en el simulador; los simuladores en Inicio, Ayudas y Aportes (fuera de Más y de la barra de abajo); «Lo que tienes hoy, Nombre» · v45.55: app de asociados más clara (revisión de Ángel 30/10/2026): «Hola, Nombre» grande y sin círculo de iniciales; letra gris más oscura; ficha de cada persona en verde, sin naranjas, y cuotas del mismo tamaño; el simulador de ayuda empieza sin cifras y dice una sola cuota al mes; preguntas «beneficios» y «salir» con las tablas y ejemplos de la Guía; «ayuda» en vez de «apoyo» · v45.54: enlace de grupo: quien está de baja ya no suma en el total grupal, los totales del resumen ni el número de fichas · v45.51: al escribir un nombre (alta, solicitud o cambio de nombre) la app sugiere las tildes habituales («¿Quieres decir Jessica Sánchez?») y solo las pone si tocas «Sí, corregir» · v45.50: cambiar el nombre de una persona desde su ficha (Mensajes y enlace › ✏️ Nombre), también en sus solicitudes y bonos por referido · v45.49: WhatsApp de solicitudes más claro (periodo de cuotas en una línea y lo que se paga al mes en otra); en Más, corregir de un toque los nombres con mayúsculas mal puestas · v45.48: en el WhatsApp de solicitudes, las cuotas largas se resumen agrupando las iguales («6 cuotas: 217 € al mes de diciembre a marzo y 216 € en abril y mayo») · v45.47: la salida pedida se ve en la ficha (arriba) y en Personas («sale en …»; quien ya salió y falta pagarle, al final); desde el mes de su salida ya no se le cobran aporte ni cuotas (se descuentan de lo que recibe); cuenta liquidada en una línea y «Cuentas de meses anteriores» en cada grupo; el simulador sugiere los nombres registrados; WhatsApp al responsable con las solicitudes de su grupo apuntadas · v45.46: cerrar el mes (se comprueba que todo cuadra, se guarda una copia y el mes queda bloqueado; se puede reabrir; Inicio avisa si el mes anterior sigue sin cerrar); la app va igual de rápida con muchos más asociados (el dinero del mes ya no recalcula todos los meses desde 2025) · v45.45: si un responsable ya entregó todo, su tarjeta ofrece marcar sus cobros de un toque; cada cobro marcado o desmarcado dice de quién es y se puede deshacer; en Solicitudes, «Guardar y otorgar ya» · v45.44: Inicio con el dinero del mes en corto (el detalle, en Ayudas); Más en tres apartados (Consultas · Revisión · Datos y ajustes) con el auto-chequeo, la copia y la configuración plegados; un solo «Ver como lo ve» en la ficha; títulos de la ficha con la misma letra que el resto · v45.43: toques seguros (desmarcar todo, quitar del grupo y marcar todo el grupo piden dos toques; los cambios en bloque se pueden deshacer); «Enviar las cuentas a los responsables» uno tras otro desde Cobros; el retorno por cuota queda protegido en Configuración; botones de cobrado más grandes, WhatsApp y cuotas futuras más legibles; un tercero ya no ofrece «Referido» · v45.42: sin el aviso «Estás mirando…» en la cabecera · Cobros empieza por los grupos (cobrado y lo que falta de cada uno, «＋ Entrega» y «✓ Todo cobrado»); Personas en una línea por persona, por grupos; en el alta se elige el grupo y se ve el resumen con la bienvenida; fuera «Personas y ayudas» de Más (estaba repetido) · v45.41: la barra de abajo ya no queda tapada por el aviso de versión; cuenta del grupo cerrada se dice arriba y «Entregado sin apuntar» · v45.40: punto de miles en todos los importes (5.499 €) · v45.39: nuevo orden de la app del administrador (barra de abajo: Inicio · Cobros · Personas · Ayudas · Más), letra más grande, «Texto grande», fecha de cada cobro en la ficha y ayuda nueva con resumen y WhatsApp en el mismo paso · v45.38: las reglas del Maestro (límites de ayudas, beneficios, avisos, referidos, pausa) en un solo sitio: js/maestro.js · v45.37: se anota la fecha de cada cobro (aportes y cuotas) desde ahora; no cambia nada de lo que se ve · v45.36: la app se reparte en archivos (index.html + css/ + js/), sin cambiar nada de lo que se ve; el auto-chequeo examina js/datos.js · v45.35: enlaces: si el número no existe solo vale el nombre completo · guardado sin pisadas: si otro aparato guardó antes, se pregunta en vez de borrar lo suyo · v45.34: «Así lo ve»: botón «← Volver» también abajo y la barra de arriba respeta la zona de la hora del móvil · v45.33: pausa de aportes (Maestro PE-8): opciones al pedir la salida, pausa de 1 a 3 meses, avisos y enlace · v45.32: salida pendiente de pago: el asociado sigue viendo su ficha, con un aviso de su salida y el detalle · v45.31: salida: resumen para el asociado (por WhatsApp y en su enlace hasta que se le pague) · v45.30: cuenta del grupo: si todo está marcado como cobrado en el Cierre, queda a 0 («resto entregado») · v45.29: Permanencias: sin la frase de cada mes (ya está en el calendario); el total del mes va debajo de las fichas · v45.28: Gestión › ⏳ Permanencias (mes del último aporte, cuándo se le paga y total previsto) · si una ayuda no cabe por la permanencia, botón para ampliarla sin salir de la ayuda · simulador de ayuda: enviar por WhatsApp (imagen + texto) · v45.27: v45.27: la app del administrador pide iniciar sesión (correo y contraseña de Firebase); los enlaces de los asociados no cambian · v45.26: sin datos personales en el archivo público (lista de personas, parches puntuales y nombres en comentarios) · nunca se guarda en la nube si los datos no se cargaron · grupo: «Liquidado» solo si la cuenta del responsable también cuadra · lista: «Cuotas de <mes>» · el historial de versiones está en git y en REGISTRO_VERSIONES

// BEGIN NH_TERCEROS_REF_MIGRATION
// Normalización compatible con el resto de la app: ignora caja, tildes y espacios
// repetidos, pero exige que el nombre normalizado completo coincida exactamente.
function _normNombre(s){
  return (s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/\s+/g," ").trim();
}

// Convierte únicamente el avalista VIVO (member.ref). Las ayudas y, en especial,
// avalistaEnConcesion no se recorren ni se modifican. Los casos sin solución única
// se conservan literalmente y quedan expuestos como avisos estructurados.
function migrarRefsTerceros(data,{convertir=true}={}){
  const resultado={convertidos:[],conservados:[],avisos:[]};
  if(!data||!Array.isArray(data.members))return resultado;

  const idsExistentes=new Set(data.members.filter(Boolean).map(m=>m.id));
  const asociadosPorNombre=new Map();
  data.members.forEach(m=>{
    if(!m||m.type!=="asociado"||typeof m.name!=="string")return;
    const nombre=_normNombre(m.name);
    if(!nombre)return;
    if(!asociadosPorNombre.has(nombre))asociadosPorNombre.set(nombre,[]);
    asociadosPorNombre.get(nombre).push(m);
  });

  data.members.forEach(m=>{
    if(!m||m.type!=="tercero"||typeof m.ref!=="string"||!m.ref.trim())return;
    if(idsExistentes.has(m.ref)){
      resultado.conservados.push({terceroId:m.id,ref:m.ref,motivo:"id_valido"});
      return;
    }

    const candidatos=asociadosPorNombre.get(_normNombre(m.ref))||[];
    if(candidatos.length===1&&convertir){
      const refAnterior=m.ref;
      m.ref=candidatos[0].id;
      resultado.convertidos.push({terceroId:m.id,refAnterior,refNueva:m.ref});
      return;
    }

    const tipo=candidatos.length===0?"sin_coincidencia":candidatos.length>1?"ambiguo":"nombre_pendiente";
    resultado.avisos.push({
      tipo,
      terceroId:m.id,
      refConservada:m.ref,
      candidatos:candidatos.map(a=>a.id)
    });
  });

  if(typeof window!=="undefined")window.NH_TERCEROS_REF_WARNINGS=resultado.avisos;
  resultado.avisos.forEach(aviso=>{
    console.warn(`[NH MIGRACIÓN TERCEROS] ${aviso.tipo}: tercero=${aviso.terceroId}; ref conservada; candidatos=${aviso.candidatos.length}`);
  });
  return resultado;
}

function migrarRefsTercerosAV11(data){
  if(!data||(data._version!==9&&data._version!==10))return{aplicada:false,resultado:null};
  const resultado=migrarRefsTerceros(data);
  data._version=11;
  return{aplicada:true,resultado};
}
// END NH_TERCEROS_REF_MIGRATION

// v46.89 (Maestro v19.18 · AY-2, regla crítica 9) · v11→v12: cada ayuda con avalista guardado solo por nombre
// recibe su número (avalistaIdEnConcesion) con avalIdDeConcesion (js/reglas.js). Solo rellena lo que falta; el nombre
// no se toca. Si no se puede emparejar, queda null (ya intentado) y la auditoría lo avisa. Devuelve lo que ha hecho.
function migrarAvalIds(data){
  const res={emparejadas:[],sinEmparejar:[]};
  (data.members||[]).forEach(m=>[...(m.loans||[]),...(m.closedLoans||[])].forEach(l=>{
    if(!l||!l.avalistaEnConcesion||l.avalistaIdEnConcesion!==undefined)return;
    const r=avalIdDeConcesion(l,data.members);
    l.avalistaIdEnConcesion=r.id;
    (r.id?res.emparejadas:res.sinEmparejar).push({titular:m.name,lid:l.id,aval:l.avalistaEnConcesion,id:r.id,como:r.como});
  }));
  if(typeof window!=="undefined")window.NH_AVAL_MIGRACION=res;
  return res;
}

// Migration: merge INITIAL metadata into existing DATA without losing payment states
function migrateData(data){
  if(!data||!data.members)return data;
  // Necesario para el bloque v7→v8 de abajo: recalcularApoyo/recargoPorCuota/ayudaTotal
  // usan DATA.rate como fallback cuando una ayuda no tiene su propio l.rate, pero
  // migrateData() se ejecuta ANTES de que el global DATA se reasigne al resultado
  // (DATA=sanitizeData(migrateData(...))) — en la primera carga DATA aún es undefined.
  // Se sobrescribe de todos modos justo después de esta función, así que es seguro.
  DATA=data;

  // Alias de renombrados conocidos (cesiones de plaza — cláusula 7.6, o cambios de
  // nombre). Se aplican AQUÍ, antes de cualquier comparación por nombre contra
  // INITIAL más abajo, para que ningún paso de alta cree un "fantasma" duplicado
  // con el nombre antiguo (así se creó el id 13 duplicado: [asociado],
  // porque el renombrado solo vivía en sanitizeData, que corre DESPUÉS de esto).
  // Único sitio del archivo donde se mantiene esta tabla — no duplicar en sanitizeData.
  const ALIAS_NOMBRES={}; // v45.26: los renombrados antiguos ya están aplicados en los datos
  data.members.forEach(m=>{
    const alias=ALIAS_NOMBRES[_normNombre(m.name)];
    if(alias)m.name=alias;
  });
  if(data.aportesPuntuales){
    Object.values(data.aportesPuntuales).forEach(arr=>{
      if(!Array.isArray(arr))return;
      arr.forEach(ap=>{
        if(ap&&ap.destino){
          const alias=ALIAS_NOMBRES[_normNombre(ap.destino)];
          if(alias)ap.destino=alias;
        }
      });
    });
  }

  // ── → v6: re-sincronizar datos maestros desde INITIAL, INCLUIDO el id ──
  // Los datos del ARCHIVO (INITIAL) son la fuente de verdad. Refrescamos id,
  // type, ref, ciclo, fechas de ingreso, loans e history de cada miembro
  // (cruce por nombre), y damos de alta los nuevos. Reasignar el id corrige
  // fichas cruzadas (p. ej. [asociado] abriendo otra persona) por ids mal guardados.
  if((data._version||0) < 6){
    const imap={};
    INITIAL.members.forEach(m=>{imap[m.name.toLowerCase().trim()]=m;});
    data.members.forEach(m=>{
      const ref=imap[(m.name||"").toLowerCase().trim()];
      if(ref){
        m.id=ref.id;                 // ← clave: anclar el id al del archivo
        m.type=ref.type;
        m.ref=ref.ref;
        m.ciclo=ref.ciclo;
        m.joinMonth=ref.joinMonth;
        m.joinYear=ref.joinYear;
        // MODO B: las ayudas (loans) e historial se registran desde la app y son
        // la fuente de verdad del usuario. NO se sobrescriben con las del archivo;
        // solo se reponen si el miembro guardado no tuviera ninguna.
        if(!Array.isArray(m.loans))m.loans=JSON.parse(JSON.stringify(ref.loans||[]));
        if(!Array.isArray(m.history))m.history=JSON.parse(JSON.stringify(ref.history||[]));
        if(!m.phone)m.phone="";
      }
    });
    // Altas que están en INITIAL pero no en los datos guardados — por ID, no por
    // nombre (mismo criterio que sanitizeData desde v43.23; el bucle de arriba ya
    // ancla m.id=ref.id a los que hacen match por nombre, así que para cuando
    // llegamos aquí los ids ya están correctos). Comparar por nombre fue la causa
    // raíz del id 13 duplicado ([asociado]) y del mismo patrón en
    // [asociado] — con 100+ personas, nombres iguales o parecidos generarían
    // más duplicados silenciosos. ALIAS_NOMBRES sigue haciendo falta, pero solo para
    // actualizar el NOMBRE visible — ya no es la barrera contra altas fantasma.
    const haveIds=new Set(data.members.map(m=>m.id));
    INITIAL.members.forEach(im=>{
      if(!haveIds.has(im.id)){
        const nuevo=JSON.parse(JSON.stringify(im));
        // Si INITIAL todavía usa el nombre antiguo (nadie lo ha renombrado ahí),
        // aplicar el alias también al alta fresca — si no, entraría con el nombre
        // viejo porque el barrido de ALIAS_NOMBRES de arriba ya había terminado.
        const alias=ALIAS_NOMBRES[_normNombre(nuevo.name)];
        if(alias)nuevo.name=alias;
        data.members.push(nuevo);
      }
    });
    // El mes de reporte es un dato VIVO del usuario, no de INITIAL — solo se toma de
    // INITIAL si de verdad falta (v44.2, mismo bug que causó el "615 de julio").
    if(data.reportMonth==null)data.reportMonth=INITIAL.reportMonth;
    if(data.reportYear==null)data.reportYear=INITIAL.reportYear;
    data._version=6;
    return data;
  }

  // ── v8→v9: v44.1 cambió el redondeo de ayudaTotal/ayudaCuotas de céntimos exactos
  // a euros enteros y equilibró el reparto (decisión de Ángel). Vuelve a pasar
  // recalcularApoyo(l) por cada ayuda para que total/cuotas queden en euros enteros
  // — es la ÚNICA diferencia con v8, así que este bloque es MÍNIMO a propósito: NO
  // reejecuta el resto de la migración (resincronizar con INITIAL, resetear
  // reportMonth/reportYear, dar de alta miembros nuevos...), que sería incorrecto
  // para datos que ya están al día en todo lo demás (p. ej. le resetearía el mes de
  // reporte de Ángel de vuelta a "Jul" aunque ya esté en "Ago"). Idempotente: no
  // toca pays[].paid, aplazada, instAplazada, ni monthlyData (incluido el recargo).
  if(data._version===8){
    data.members.forEach(m=>{
      [...(m.loans||[]),...(m.closedLoans||[])].forEach(l=>{
        recalcularApoyo(l);
      });
    });
    data._version=9;
    return data;
  }

  // ── v9/v10→v11: refs históricas por nombre pasan a IDs sin tabla fija ──
  // La conversión exige una coincidencia normalizada única entre asociados. Un ID
  // válido se conserva; cero o varias coincidencias no se resuelven automáticamente.
  // Esta es la única migración estructural nueva: APP_VERSION sigue siendo v44.5.
  migrarRefsTercerosAV11(data);

  if(data._version===11){ migrarAvalIds(data); data._version=12; } // v46.89 · v11→v12
  if(data._version>=DATA_VERSION){
    // Recalcular solo los avisos en cada carga. convertir:false garantiza que una
    // versión ya migrada nunca vuelva a mutar datos de forma silenciosa.
    migrarRefsTerceros(data,{convertir:false});
    return data;
  }
  // El mes de reporte es un dato VIVO del usuario — solo se toma de INITIAL si falta
  // (v44.2: esta línea reseteaba el mes de Ángel de "Ago" a "Jul" en cada migración,
  // lo que a su vez disparó el recalculo silencioso del recargo de julio, 565→615).
  if(data.reportMonth==null)data.reportMonth=INITIAL.reportMonth;
  if(data.reportYear==null)data.reportYear=INITIAL.reportYear;
  if(!data.monthlyData)data.monthlyData={};
  
  const initialMap={};
  INITIAL.members.forEach(m=>{initialMap[m.name.toLowerCase()]=m;});
  
  // Update existing members with new fields + loans frescos del INITIAL
  data.members.forEach(m=>{
    const ref=initialMap[m.name.toLowerCase()];
    if(ref){
      if(!m.joinMonth&&ref.joinMonth){m.joinMonth=ref.joinMonth;m.joinYear=ref.joinYear;}
      // MODO B: las ayudas (loans) se registran desde la app y mandan. Solo se
      // reponen desde el archivo si el miembro guardado no tuviera NINGUNA ayuda —
      // ni activa ni cerrada. Antes solo miraba m.loans: a quien tenía todo cerrado
      // (closedLoans no vacío, loans vacío) lo trataba como "sin ayudas" y le
      // inyectaba una copia vieja desde INITIAL con el mismo id (caso real: [asociado]
      // [asociado], l4_1 duplicada).
      const sinNinguna=(!Array.isArray(m.loans)||m.loans.length===0)
                      &&(!Array.isArray(m.closedLoans)||m.closedLoans.length===0);
      if(sinNinguna){
        if(ref.loans&&ref.loans.length>0){
          m.loans=JSON.parse(JSON.stringify(ref.loans));
        }
      }
      if(!m.history||m.history.length===0){m.history=JSON.parse(JSON.stringify(ref.history||[]));}
      if(!m.phone)m.phone="";
      if(m.ciclo==null&&ref.ciclo!=null){m.ciclo=ref.ciclo;} // ciclo 0 = indefinido, es un valor válido, no "falta"
    }
    if(!m.history)m.history=[];
    if(!m.joinMonth)m.joinMonth=null;
    if(!m.joinYear)m.joinYear=null;
  });
  
  // Add members that exist in INITIAL but not in saved data — por ID, no por nombre.
  // Ver el comentario detallado más arriba (misma corrección, mismo motivo: el id 13
  // duplicado [asociado] y el mismo patrón en [asociado]).
  const haveIds2=new Set(data.members.map(m=>m.id));
  INITIAL.members.forEach(im=>{
    if(!haveIds2.has(im.id)){
      const nuevo=JSON.parse(JSON.stringify(im));
      // Igual que arriba: aplicar el alias al alta fresca si INITIAL aún usa el nombre antiguo.
      const alias=ALIAS_NOMBRES[_normNombre(nuevo.name)];
      if(alias)nuevo.name=alias;
      data.members.push(nuevo);
    }
  });
  
  // Update report month/year — solo si falta, mismo motivo que arriba (v44.2).
  if(data.reportMonth==null)data.reportMonth=INITIAL.reportMonth;
  if(data.reportYear==null)data.reportYear=INITIAL.reportYear;

  // ── v7→v8: recalcular total/cuotas con la función central, y corregir [asociado] ──
  // Idempotente: puede ejecutarse N veces con resultado idéntico (recalcularApoyo y el
  // patrón exacto de M2 son deterministas y no dependen de si ya se aplicaron antes).
  {
    // M1: recalcular total y cuotas de TODA ayuda (loans + closedLoans) con
    // recalcularApoyo(l) — es la única función que puede escribir total/inst/cuotas
    // (REGLA PERMANENTE) y respeta los aplazamientos ([asociado]). NO toca pays[].paid,
    // aplazada, ni instAplazada.
    data.members.forEach(m=>{
      [...(m.loans||[]),...(m.closedLoans||[])].forEach(l=>{
        recalcularApoyo(l);
      });
    });
    // M2: [asociado] (id 15) — SOLO si coincide EXACTAMENTE el patrón: en su
    // historial, un registro de Jun 2026 con capital 400 y SIN lid → capital 500 y
    // lid "l15_1". No crea una segunda ayuda, no duplica historial, no cambia la fecha.
    data.members.forEach(m=>{
      if(m.id!=="15"||!Array.isArray(m.history))return;
      m.history.forEach(h=>{
        if(h.gMonth==="Jun"&&h.gYear===2026&&h.capital===400&&!h.lid){
          h.capital=500; h.lid="l15_1";
        }
      });
    });
  }

  // Versiones antiguas que llegan por la ruta general también adoptan la regla
  // dinámica antes de marcarse como v11.
  migrarRefsTerceros(data);
  migrarAvalIds(data); // v46.89
  data._version=DATA_VERSION;
  return data;
}

// Saneamiento que corre SIEMPRE al cargar (venga de localStorage o Firebase),
// sin depender de la versión. Reancla el id de cada miembro al del archivo
// (INITIAL) cruzando por nombre, para que las fichas nunca queden cruzadas
// aunque los datos guardados estén corruptos. NO toca pagos ni aportes.
function sanitizeData(data){
  if(!data||!data.members)return data;
  // Renombrados conocidos (cesiones de plaza, cambios de nombre): se aplican en
  // ALIAS_NOMBRES dentro de migrateData (que corre siempre, antes que esta función),
  // no aquí — un único sitio evita que dos mecanismos hagan lo mismo en lugares
  // distintos y que uno de los dos llegue tarde (así se creó el id 13 duplicado).
  const byName={};
  INITIAL.members.forEach(m=>{byName[m.name.toLowerCase().trim()]=m;});
  // Eliminar SOLO miembros fantasma (datos viejos que ya no existen en el archivo).
  // Se CONSERVAN: los del archivo (INITIAL) y los que tú creaste desde la app
  // (marcados con origen:"app" o con id que empieza por "m"+timestamp).
  // Antes este filtro borraba por error a los asociados nuevos y con ellos sus ayudas.
  const validNames=new Set(INITIAL.members.map(m=>m.name.toLowerCase().trim()));
  const validIds=new Set(INITIAL.members.map(m=>m.id));
  // v45.26: el archivo ya no trae personas → sin lista de referencia no se descarta a nadie
  if(INITIAL.members.length)data.members=data.members.filter(m=>{
    if(validNames.has((m.name||"").toLowerCase().trim()))return true; // está en el archivo
    if(validIds.has(m.id))return true;                                // está en el archivo (por id, aunque le hayan cambiado el nombre)
    if(m.origen==="app")return true;                                  // creado desde la app
    if(typeof m.id==="string" && m.id.charAt(0)==="m")return true;     // id de la app
    return false; // fantasma real: descartar
  });
  data.members.forEach(m=>{
    const ref=byName[(m.name||"").toLowerCase().trim()];
    if(ref){
      m.id=ref.id;          // id correcto del archivo (fuente de verdad)
      // tipo: por defecto lo fija el archivo (INITIAL); es la fuente de verdad y evita
      // que un dato viejo del navegador falsee el tipo (regla crítica). ÚNICA excepción:
      // una conversión tercero→asociado hecha DELIBERADAMENTE desde la app deja la marca
      // m.convertido===true. Esa sí persiste, porque no es un dato viejo sino un cambio
      // real, y solo la app puede escribirla (en Firestore solo escribe la app).
      // Fallo cerrado: sin la marca, manda el archivo. El anclaje de id no se toca nunca.
      if(m.convertido===true && ref.type==="tercero"){
        m.type="asociado";
      }else{
        m.type=ref.type;      // asociado / tercero
      }
      // avalista (ref = avalistaId): ahora EDITABLE desde la app (Fase 1B, "Cambiar
      // avalista"). Igual que loans/history, NO se sobrescribe con el de INITIAL si
      // el miembro ya lo trae guardado — si no, cada carga revertiría la edición del
      // admin. Solo se repone si faltase (primera sincronización de un alta nueva).
      if(m.ref===undefined)m.ref=ref.ref;
    }
  });
  // Fusionar referidos del archivo (INITIAL) sin pisar los ya registrados
  if(INITIAL.referidos){
    if(!data.referidos)data.referidos={};
    Object.keys(INITIAL.referidos).forEach(mid=>{
      if(!data.referidos[mid])data.referidos[mid]={};
      Object.keys(INITIAL.referidos[mid]).forEach(k=>{
        if(!data.referidos[mid][k])data.referidos[mid][k]=INITIAL.referidos[mid][k];
      });
    });
  }
  // Reponer el HISTORIAL FIJO de aportes mensuales desde el archivo (INITIAL).
  // Los meses cerrados (hasta junio 2026) son dato histórico que no debe perderse
  // aunque el navegador tenga datos viejos. El mes en curso y futuros se respetan.
  if(INITIAL.monthlyData){
    if(!data.monthlyData)data.monthlyData={};
    const CIERRE="2026-06"; // último mes del histórico fijo (inclusive)
    Object.keys(INITIAL.monthlyData).forEach(k=>{
      if(k<=CIERRE){
        // reponer/garantizar los aportes históricos de ese mes
        if(!data.monthlyData[k])data.monthlyData[k]={};
        if(!data.monthlyData[k].aportes)data.monthlyData[k].aportes={};
        const ini=INITIAL.monthlyData[k].aportes||{};
        Object.keys(ini).forEach(mid=>{
          if(ini[mid])data.monthlyData[k].aportes[mid]=true;
        });
      }
    });
  }
  // Vinculación automática del historial: para cada entrada de historial sin lid,
  // buscar su ayuda (loans o closedLoans) que coincida EXACTO en capital+mes+año y
  // asignarle el lid. Solo vincula cuando el emparejamiento es único (sin ambigüedad),
  // así el historial queda conectado a sus ayudas sin tocar importes ni borrar nada.
  if(data.members){
    data.members.forEach(m=>{
      if(!Array.isArray(m.history)||!m.history.length)return;
      const todas=[...(m.loans||[]),...(m.closedLoans||[])];
      m.history.forEach(h=>{
        if(h.lid)return;
        const matches=todas.filter(l=>l.capital===h.capital&&l.gMonth===h.gMonth&&l.gYear===h.gYear);
        if(matches.length===1) h.lid=matches[0].id;
      });
    });
  }
  parcheBonosReferidos2026(data); // v44.12: bonos de referido pendientes (una sola vez, idempotente)
  parcheAporteHuerfano2026(data); // v45.35: marca de aporte de una ficha que ya no existe (una sola vez)
  // v45.26: los parches puntuales de 2026 (ya aplicados y marcados en data.parches) se retiraron del archivo:
  // llevaban nombres e importes de personas y no hacen nada con los datos actuales.
  return data;
}

const URL_PARAMS=new URLSearchParams(window.location.search);

const INITIAL={_version:11,reportMonth:"Oct",reportYear:2026,monthlyFee:50,rate:5,
// v45.26: sin datos de personas. Los datos reales viven SOLO en la nube (Firestore) y en
// las copias locales del administrador; este archivo es público y no debe llevarlos.
monthlyData:{},referidos:{},members:[],aportesPuntuales:{}};

// Registra el año actual del sistema en la lista de años (sin tocar el mes/año elegido)
function setCurrentMonthYear(persistir){
  if(!DATA)return;
  const now=new Date();
  const curY=now.getFullYear();
  if(YEARS.indexOf(curY)===-1)YEARS.push(curY);
  // Opción A: respetar el mes/año que el usuario dejó guardado.
  // Solo se fija el mes actual si por algún motivo no hubiera ninguno guardado.
  if(!DATA.reportMonth)DATA.reportMonth=MONTHS[now.getMonth()];
  if(!DATA.reportYear)DATA.reportYear=curY;
  // v44.12: excepción declarada — cambio automático de mes en el día de aviso.
  avanceMesPorDiaAviso(now,!!persistir);
}
// Mes "operativo" según la fecha de hoy: desde el día de aviso (Configuración →
// "Día de aviso del próximo aporte", por defecto 25) ya es el mes siguiente.
function mesOperativoHoy(now){
  now=now||new Date();
  const dia=(DATA.diaAvisoProximo!=null?DATA.diaAvisoProximo:25);
  let mi=now.getMonth(), y=now.getFullYear();
  if(now.getDate()>=dia){mi++; if(mi>11){mi=0;y++;}}
  return {mes:MONTHS[mi],anio:y,key:y+"-"+String(mi+1).padStart(2,"0")};
}
// Desde el día de aviso la app pasa sola al mes siguiente (lo mismo que hacía el
// administrador a mano), para que asociados y administrador vean ya los aportes y
// cuotas del mes que viene. Reglas:
//  · Solo avanza, nunca retrocede, y solo si el mes guardado es anterior al operativo.
//  · UNA vez por mes (marca DATA.mesAutoAplicado): si después el administrador vuelve
//    a un mes anterior a mano, se respeta su decisión hasta el siguiente día de aviso.
//  · Solo se guarda (persistir) en modo administrador y tras la comprobación con la
//    nube; en los enlaces de asociados se aplica solo en pantalla, sin escribir nada,
//    para que vean el mes nuevo aunque el administrador aún no haya abierto la app.
//  · Se llama desde la carga de datos, nunca desde render() (regla crítica 7).
function avanceMesPorDiaAviso(now,persistir){
  const obj=mesOperativoHoy(now);
  // v45.23: en los enlaces de asociados el mes es SIEMPRE el operativo de hoy (no el que el
  // administrador tenga abierto para revisar). Solo en pantalla: no se guarda nada.
  if(READONLY_ID||ES_MODO_GRUPO){ DATA.reportMonth=obj.mes; DATA.reportYear=obj.anio; if(YEARS.indexOf(obj.anio)===-1)YEARS.push(obj.anio); return; }
  // v45.66: si el mes abierto es anterior y ya está CERRADO (no se puede tocar), se vuelve
  // igualmente al mes de hoy aunque ya se hubiera avanzado este mes (p. ej. tras ir a cerrar octubre).
  const _repCerrado=typeof mesCerrado==="function"&&mesCerrado(getMesKey(DATA.reportMonth,DATA.reportYear));
  if(DATA.mesAutoAplicado===obj.key&&!_repCerrado)return;
  const repKey=getMesKey(DATA.reportMonth,DATA.reportYear);
  if(repKey<obj.key){
    DATA.reportMonth=obj.mes; DATA.reportYear=obj.anio;
    if(YEARS.indexOf(obj.anio)===-1)YEARS.push(obj.anio);
  }
  if(persistir&&!READONLY_ID&&!ES_MODO_GRUPO){
    DATA.mesAutoAplicado=obj.key;
    save();
  }
}
// ¿Mostrar ya el mes siguiente al del reporte (aviso "Próximo", cascada de cuotas)?
// Solo si hoy es día de aviso o posterior Y el reporte sigue en un mes anterior al
// operativo. Si la app ya pasó al mes siguiente, no se adelanta un segundo mes.
function avisoSiguienteActivo(){
  const hoy=new Date();
  const dia=(DATA.diaAvisoProximo!=null?DATA.diaAvisoProximo:25);
  if(hoy.getDate()<dia)return false;
  return getMesKey(DATA.reportMonth,DATA.reportYear)<mesOperativoHoy(hoy).key;
}
function _esperarFirebase(){ return new Promise(res=>{ if(window._fbReady)return res(); const t=setTimeout(res,9000); window.addEventListener("firebase-ready",()=>{clearTimeout(t);res();},{once:true}); }); }
async function pedirSesionAdmin(){
  pintarLogin("cargando");
  await _esperarFirebase();
  const auth=window._fbAuth;
  if(!auth){ pintarLogin("sin-conexion"); return; }
  if(_SESION_ESCUCHA)return; _SESION_ESCUCHA=true;
  auth.onAuthStateChanged(u=>{
    if(u){ if(!SESION_OK){ SESION_OK=true; load(); } }
    else{ const habia=SESION_OK; SESION_OK=false; if(habia){ location.reload(); return; } pintarLogin(); }
  });
}
function pintarLogin(estado,msg){
  const app=document.getElementById("app"); if(!app)return;
  const caja=c=>`<div style="max-width:380px;margin:0 auto;padding:40px 22px">
      <div style="text-align:center;margin-bottom:22px"><div class="h-title" style="color:#1B4332;font-size:21px">NUEVOS HORIZONTES</div>
      <div style="font-size:13px;color:var(--muted);margin-top:4px">Acceso del administrador</div></div>${c}</div>`;
  if(estado==="cargando"){ app.innerHTML=caja(`<div style="text-align:center;color:var(--muted);font-size:14px">Comprobando tu acceso…</div>`); return; }
  if(estado==="sin-conexion"){ app.innerHTML=caja(`<div style="text-align:center;color:#8A4F12;background:#FFF4E5;border:1px solid #E0A040;border-radius:12px;padding:14px;font-size:14px;line-height:1.45">No se puede comprobar tu acceso sin conexión. Conéctate y vuelve a abrir la app.<br><button class="m-primary" style="margin-top:12px" onclick="location.reload()">Reintentar</button></div>`); return; }
  const ultimo=(()=>{try{return localStorage.getItem("nh-admin-email")||"";}catch{return "";}})();
  app.innerHTML=caja(`<form onsubmit="event.preventDefault();entrarAdmin()" style="background:#fff;border:1px solid var(--border);border-radius:16px;padding:18px">
      <label class="m-label">Correo</label>
      <input id="lg-mail" class="m-input" type="email" autocomplete="username" inputmode="email" value="${escH(ultimo)}" style="font-size:16px">
      <label class="m-label">Contraseña</label>
      <input id="lg-pass" class="m-input" type="password" autocomplete="current-password" style="font-size:16px">
      ${msg?`<div style="margin:4px 0 10px;color:#A63A20;font-size:13px;font-weight:700;line-height:1.4">${escH(msg)}</div>`:""}
      <button class="m-primary" type="submit" id="lg-btn">Entrar</button>
      <button type="button" onclick="recordarClave()" style="width:100%;margin-top:10px;background:none;border:none;color:#2D6A4F;font-size:13px;font-weight:700;text-decoration:underline;cursor:pointer">He olvidado la contraseña</button>
    </form>
    <div style="font-size:12px;color:var(--muted);text-align:center;margin-top:14px;line-height:1.4">Los asociados no necesitan entrar aquí: usan su enlace.</div>`);
}
function _msgLogin(code){
  if(/invalid-credential|wrong-password|user-not-found|invalid-login/.test(code||""))return "Correo o contraseña incorrectos.";
  if(/too-many-requests/.test(code||""))return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
  if(/network/.test(code||""))return "Sin conexión. Comprueba internet y vuelve a probar.";
  if(/invalid-email/.test(code||""))return "Ese correo no es válido.";
  return "No se ha podido entrar ("+(code||"error")+").";
}
async function entrarAdmin(){
  const e=(document.getElementById("lg-mail")?.value||"").trim(), c=document.getElementById("lg-pass")?.value||"";
  if(!e||!c){ pintarLogin(null,"Escribe tu correo y tu contraseña."); return; }
  const b=document.getElementById("lg-btn"); if(b){b.disabled=true;b.textContent="Entrando…";}
  try{ try{localStorage.setItem("nh-admin-email",e);}catch{} await window._fbAuth.signInWithEmailAndPassword(e,c); }
  catch(err){ pintarLogin(null,_msgLogin(err&&err.code)); }
}
async function recordarClave(){
  const e=(document.getElementById("lg-mail")?.value||"").trim();
  if(!e){ pintarLogin(null,"Escribe tu correo y vuelve a pulsar «He olvidado la contraseña»."); return; }
  try{ await window._fbAuth.sendPasswordResetEmail(e); pintarLogin(null,"Te hemos enviado un correo para cambiar la contraseña."); }
  catch(err){ pintarLogin(null,_msgLogin(err&&err.code)); }
}
async function cerrarSesion(){
  const k="cerrar-sesion"; if(!DESP[k]){ DESP[k]=true; render(); setTimeout(()=>{ if(DESP[k]){ delete DESP[k]; render(); } },4000); return; }
  delete DESP[k]; try{ await window._fbAuth.signOut(); }catch(e){} location.reload();
}
function sesionHTML(){
  if(NH_ES_DESARROLLO||!window._fbAuth||!window._fbAuth.currentUser)return "";
  const arm=!!DESP["cerrar-sesion"];
  return `<div style="background:#fff;border-radius:16px;padding:14px 16px;margin-top:14px;border:1px solid var(--border);display:flex;align-items:center;gap:10px">
    <div style="flex:1;min-width:0;font-size:13px;color:var(--muted);overflow-wrap:anywhere">🔐 Sesión iniciada como <b style="color:var(--dark)">${escH(window._fbAuth.currentUser.email||"")}</b></div>
    <button onclick="cerrarSesion()" style="padding:8px 12px;border-radius:10px;border:1.5px solid #C0492C;background:${arm?"#C0492C":"#fff"};color:${arm?"#fff":"#A63A20"};font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap">${arm?"¿Seguro?":"Cerrar sesión"}</button></div>`;
}

// v46.4 (Ángel 07/11/2026): los enlaces antiguos (?socio=, ?grupo=, ?grupoppal=) ya no muestran datos: en su lugar,
// un aviso para abrir la app NH o pedir el enlace nuevo. No se lee nada de la nube (los datos del fondo quedan
// solo para la cuenta del administrador). En modo desarrollo siguen funcionando (las pruebas los usan).
function pintarEnlaceRetirado(){
  window.NH_ENLACE_RETIRADO=true;
  const t=encodeURIComponent("Hola Angel 👋 Me sale que mi enlace antiguo de Nuevos Horizontes ya no se usa. ¿Me mandas el enlace de la app nueva? Gracias.");
  document.getElementById("app").innerHTML=`<div style="min-height:80vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px 24px;text-align:center">
    <div style="width:64px;height:64px;border-radius:18px;background:#1B4332;color:#F5F0EB;font-family:Georgia,serif;font-weight:800;font-size:26px;display:flex;align-items:center;justify-content:center">NH</div>
    <div style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:#1B4332">Este enlace ya no se usa</div>
    <div style="font-size:17px;line-height:1.5;color:#111;max-width:340px">Tus cuentas están ahora en la <b>app NH</b>: ábrela desde el icono <b>NH</b> de tu móvil.<br><br>Si no la tienes, pide tu enlace nuevo.</div>
    <a href="https://wa.me/?text=${t}" target="_blank" rel="noopener" style="display:block;box-sizing:border-box;width:100%;max-width:340px;padding:16px;border-radius:14px;background:#1A7F45;color:#fff;font-size:17px;font-weight:800;text-decoration:none">💬 Pedir mi enlace a Angel</a>
    <div style="font-size:14px;color:#111;max-width:320px;line-height:1.45">Se abre WhatsApp con el mensaje ya escrito: elige a Angel y envíalo.</div></div>`;
}
// ── v47.35 · GUARDAR SIN PERDER DATOS ─────────────────────────────────────────────────────────
// _nubeBase*: qué versión de la nube tiene este dispositivo (n) y las marcas de sus últimas subidas (m). Solo fechas, ningún dato.
function _nubeBaseLeer(){ try{ const o=JSON.parse(localStorage.getItem(KEY+"-nube")||"{}")||{}; if(typeof o.n==="number")window._nubeTs=o.n; (Array.isArray(o.m)?o.m:[]).forEach(t=>window._nubeTsMios.add(t)); }catch(e){} }
function _nubeBaseGuardar(){ try{ localStorage.setItem(KEY+"-nube",JSON.stringify({n:window._nubeTs,m:[...window._nubeTsMios].sort((a,b)=>a-b).slice(-20)})); }catch(e){} }
function _nubeVista(ts){ if(typeof ts==="number"){ window._nubeTs=ts; _nubeBaseGuardar(); } }
// Dos pestañas: _LOCAL_TS es la marca de los datos del navegador que ESTA pestaña leyó o escribió. Si en el navegador hay otra,
// los guardó otra pestaña: esta se queda antigua (OTRA_PESTANA), no guarda nada y pide recargar.
let _LOCAL_TS=null, OTRA_PESTANA=false;
function _tsLocal(){ try{ const s=localStorage.getItem(KEY); return s?(JSON.parse(s).updatedAt||0):null; }catch(e){ return null; } }
function _avisoOtraPestana(){ OTRA_PESTANA=true; MODAL={type:"otra_pestana"}; render(); }
function _guardarLocal(){ // true = se puede seguir (y subir a la nube)
  if(!READONLY_ID&&!ES_MODO_GRUPO){ const t=_tsLocal(); if(OTRA_PESTANA||(t!==null&&t!==_LOCAL_TS)){ _avisoOtraPestana(); return false; } }
  DATA.updatedAt=Math.max(Date.now(),(DATA.updatedAt||0)+1); // marca de tiempo: siempre mayor que la anterior
  if(_escribirLocal(KEY,JSON.stringify(DATA))){ _LOCAL_TS=DATA.updatedAt; LOCAL_LLENO=false; }
  else{ LOCAL_LLENO=true; _avisoMemoriaLlena(); } // v47.37: se sigue: queda subirlo a la nube
  return true;
}
// ── v47.37 · MEMORIA DEL MÓVIL LLENA ──────────────────────────────────────────────────────────
// Si algo no cabe, se quitan las copias de seguridad más antiguas de este dispositivo, de una en una, y siempre se deja la más
// reciente. Si aun así no cabe, se dice: antes no se guardaba y no avisaba.
let LOCAL_LLENO=false, _memAvisada=false;
function _escribirLocal(k,txt){
  for(;;){
    try{ localStorage.setItem(k,txt); return true; }catch(e){
      const l=listarRespaldosLocales(); if(k===KEY_BACKUPS||l.length<2)return false;
      l.shift(); try{ localStorage.setItem(KEY_BACKUPS,JSON.stringify(l)); }catch(x){ return false; }
    }
  }
}
function _avisoMemoriaLlena(){ // el aviso grande, una vez; el de arriba («memoria llena») se queda hasta que quepa
  if(_memAvisada)return; _memAvisada=true;
  const abrir=n=>setTimeout(()=>{ if(!LOCAL_LLENO)return; if(MODAL&&n<40){ abrir(n+1); return; } if(!MODAL){ MODAL={type:"memoria_llena"}; render(); } },900); abrir(0);
}
function memoriaLlenaModalHTML(){
  return `<div class="modal-title">⚠️ La memoria de la app está llena</div>
<div style="font-size:15px;line-height:1.6;color:var(--dark);margin-bottom:18px">Lo último que has anotado <b>no cabe en este dispositivo</b>. Si arriba pone «solo en la nube», está a salvo en la nube.<br><br>Descarga ahora una copia, por seguridad, y avisa para revisarlo.</div>
<button class="backup-btn" style="background:#2D6A4F;color:#fff;font-size:16px;padding:16px" onclick="_descargarCopia(DATA,'NH_backup_'+DATA.reportMonth+DATA.reportYear)">💾 Descargar una copia</button>
<button class="backup-btn" style="background:#fff;color:var(--dark);border:2px solid var(--border);font-size:15px;padding:14px" onclick="closeModal()">Cerrar</button>`;
}
function _descargarCopia(d,nombre){
  const url=URL.createObjectURL(new Blob([JSON.stringify(d,null,2)],{type:"application/json"}));
  const a=document.createElement("a"); a.href=url; a.download=nombre+".json"; a.click(); setTimeout(()=>URL.revokeObjectURL(url),4000);
  toast("💾 Copia descargada ✓");
}
// Antes de cambiar unos datos por otros se guarda una copia de los que se van. Si no cabe, el primer toque no cambia nada: ofrece
// descargarla (MODAL.sinCopia); el segundo sigue.
function _copiaAntesDeCambiar(data,origen,ts){
  if(guardarRespaldoLocal(data,origen,ts))return true;
  if(MODAL&&MODAL.sinCopia)return true;
  if(!MODAL)return false;
  MODAL.sinCopia=true; MODAL.descartar=data; render(); return false;
}
function _sinCopiaHTML(){
  return MODAL.sinCopia?`<div style="background:#FFF4E5;border:1.5px solid #E0A040;border-radius:12px;padding:12px;font-size:14px;color:#6B4210;line-height:1.5;margin-bottom:12px">⚠️ <b>No cabe la copia</b> de los datos que vas a cambiar. Descárgala antes y después toca otra vez.
<button class="backup-btn" style="background:#fff;color:var(--dark);border:2px solid #E0A040;font-size:15px;padding:12px;margin:10px 0 0" onclick="_descargarCopia(MODAL.descartar,'NH_antes_de_cambiar')">💾 Descargar esa copia</button></div>`:"";
}
// ── v47.37 · DATOS PERSONALES AL RECUPERAR UNA COPIA (Maestro GE-11, punto 5) ─────────────────
// De la copia vuelven las cuentas; el teléfono, la persona autorizada y el código de la app se quedan como están HOY. Así no vuelve
// nada que ya se había borrado ni se reactiva un enlace retirado. Devuelve los nombres de quienes tenían algo que no vuelve.
function _contactoDeHoy(copia,hoy){
  const hm=new Map(((hoy&&hoy.members)||[]).map(m=>[m.id,m])), hayTels=window._telsNube!=null; let tn={}; try{ tn=JSON.parse(window._telsNube||"{}")||{}; }catch(e){}
  const no=[]; if(!hm.size&&!hayTels)return {no,sinComprobar:true}; // no hay con qué comparar (dispositivo vacío y sin nube)
  const rev=[...new Set([...(((copia.appAsociados||{}).revocados)||[]),...(((hoy&&hoy.appAsociados||{}).revocados)||[])])];
  copia.members.forEach(m=>{ const h=hm.get(m.id), tel=m.phone, aut=m.autorizado;
    if(h){ ["autorizado","autorizadoUlt","codigoApp"].forEach(k=>{ if(h[k]===undefined)delete m[k]; else m[k]=JSON.parse(JSON.stringify(h[k])); }); m.phone=h.phone||""; }
    else{ m.phone=tn[m.id]||""; if(rev.includes(m.codigoApp))delete m.codigoApp; }
    if((tel&&!m.phone)||(aut&&!m.autorizado))no.push(m.name);
  });
  if(copia.appAsociados||(hoy&&hoy.appAsociados))copia.appAsociados=Object.assign({},copia.appAsociados,(hoy&&hoy.appAsociados)||{},{revocados:rev});
  return {no,sinComprobar:false};
}
function _contactoAvisoHTML(c){
  if(c.sinComprobar)return "No se puede comprobar si algún teléfono o persona autorizada de la copia ya se había borrado: revísalo después.";
  return c.no.length?`El teléfono o la persona autorizada de ${c.no.length===1?"":c.no.length+" personas: "}<b>${escH(c.no.slice(0,6).join(", "))}${c.no.length>6?"…":""}</b> no vuelve, por si se borró a propósito. Si hace falta, ponlo a mano.`:"";
}
function _vigilarPestanas(){ // el navegador avisa a las demás pestañas cuando una guarda
  window.addEventListener("storage",e=>{ if(e.key===KEY&&!OTRA_PESTANA){ const t=_tsLocal(); if(t!==null&&t!==_LOCAL_TS)_avisoOtraPestana(); } });
}
function otraPestanaModalHTML(){
  return `<div class="modal-title">📑 Hay otra pestaña más nueva</div>
<div style="font-size:15px;line-height:1.6;color:var(--dark);margin-bottom:18px">Has guardado cambios en <b>otra pestaña</b> de esta app. Para no borrarlos, <b>en esta ya no se guarda nada</b>.<br><br>Toca «Recargar» para ver los datos al día. Si acabas de anotar algo aquí, compruébalo después: puede que tengas que repetirlo.</div>
<button class="backup-btn" style="background:#2D6A4F;color:#fff;font-size:16px;padding:16px" onclick="location.reload()">🔄 Recargar</button>`;
}
function load(){
  if((READONLY_ID||ES_MODO_GRUPO)&&!window.NH_APP_ASOCIADOS&&!NH_ES_DESARROLLO){ pintarEnlaceRetirado(); return; } // v46.4
  if(READONLY_ID||ES_MODO_GRUPO){
    DATA=sanitizeData(migrateData(JSON.parse(JSON.stringify(INITIAL))));
    document.getElementById("app").innerHTML='<div style="text-align:center;padding:60px 20px"><div style="font-size:40px;margin-bottom:12px">⏳</div><div style="font-size:16px;font-weight:600;color:#2D6A4F">Cargando datos...</div></div>';
    const tryLoad=async()=>{
      if(!window._fbReady){
        await new Promise(res=>{
          const t=setTimeout(res,7000);
          window.addEventListener("firebase-ready",()=>{clearTimeout(t);res();},{once:true});
        });
      }
      try{
        const fbData=await window._fbLoad();
        if(fbData){DATA=sanitizeData(migrateData(fbData));if(DATA.members)DATA.members.forEach(m=>{if(!m.phone)m.phone="";if(!m.history)m.history=[];if(!m.joinMonth)m.joinMonth=null;if(!m.joinYear)m.joinYear=null;});}
        SYNC_STATUS="ok";
      }catch(e){console.error("Firebase readonly load failed:",e);SYNC_STATUS="error";}
      setCurrentMonthYear();
      render();
    };
    tryLoad();
    return;
  }

  // v45.27: el administrador entra con su cuenta (solo en producción; en desarrollo no hay sesión)
  if(!NH_ES_DESARROLLO&&!SESION_OK){ pedirSesionAdmin(); return; }

  // Modo administrador: localStorage primero (inmediato), Firebase después (en background)
  try{
    const s=localStorage.getItem(KEY);
    DATA=s?sanitizeData(migrateData(JSON.parse(s))):sanitizeData(migrateData(JSON.parse(JSON.stringify(INITIAL))));
    if(DATA.members)DATA.members.forEach(m=>{if(!m.phone)m.phone="";if(!m.history)m.history=[];if(!m.joinMonth)m.joinMonth=null;if(!m.joinYear)m.joinYear=null;});
    _LOCAL_TS=s?(DATA.updatedAt||0):null; _vigilarPestanas(); // v47.35
  }catch{DATA=sanitizeData(migrateData(JSON.parse(JSON.stringify(INITIAL))));}
  // Respetar el mes/año guardado (solo se fija el actual si no hubiera ninguno)
  setCurrentMonthYear();
  SYNC_STATUS="init";
  render(); // Renderizar con datos locales inmediatamente

  // FIX IPHONE: sincronizar con Firebase UNA SOLA VEZ al cargar
  // Sin onSnapshot — sin WebSocket persistente — sin congelados
  const tryFirebase=async()=>{
    if(!window._fbReady){
      await new Promise(res=>{
        const t=setTimeout(res,5000);
        window.addEventListener("firebase-ready",()=>{clearTimeout(t);res();},{once:true});
      });
    }
    try{
      const fbData=await window._fbLoad();
      const hayLocal = !!localStorage.getItem(KEY) && DATA && DATA.members && DATA.members.length>0;
      if(!hayLocal && fbData){
        // localStorage vacío (teléfono nuevo, app reinstalada o caché borrada):
        // recuperar los datos desde el respaldo de la nube.
        DATA=sanitizeData(migrateData(fbData));
        if(DATA.members)DATA.members.forEach(m=>{if(!m.phone)m.phone="";if(!m.history)m.history=[];if(!m.joinMonth)m.joinMonth=null;if(!m.joinYear)m.joinYear=null;});
        localStorage.setItem(KEY,JSON.stringify(DATA)); _LOCAL_TS=DATA.updatedAt||0; _nubeVista(fbData.updatedAt);
      }else if(hayLocal && fbData && typeof fbData.updatedAt==="number" && fbData.updatedAt!==(DATA.updatedAt||0) && (fbData.updatedAt>(DATA.updatedAt||0) || (fbData.updatedAt!==window._nubeTs && !window._nubeTsMios.has(fbData.updatedAt)))){
        // v47.35: se mira si la nube es una versión que este dispositivo NO tiene, no solo si es más nueva: si aquí se anotó
        // algo después (con el aviso sin contestar o sin conexión), antes se subía encima y se perdía lo del otro aparato.
        // La nube tiene datos MÁS RECIENTES que este dispositivo (editaste desde otro
        // aparato). No se decide en automático: se pregunta. Mientras esté pendiente,
        // save() no debe subir nada a Firebase (evitaría pisar lo reciente con esto viejo).
        SYNC_DECISION_PENDING=true;
        MODAL={type:"sync_conflict",cloudData:fbData,localUpdatedAt:DATA.updatedAt||null,cloudUpdatedAt:fbData.updatedAt,losDos:(DATA.updatedAt||0)>fbData.updatedAt};
        SYNC_STATUS="ok";
        render();
        return; // el flujo continúa en resolverConflictoSync() cuando se elija una opción
      }else{
        // CASO NORMAL (un solo dispositivo): lo LOCAL es la verdad. Firebase NUNCA
        // pisa lo local; solo se usa como respaldo, subiendo la copia local a la nube.
        // Así una ayuda recién registrada no puede desaparecer al reabrir.
        // v45.26: si no hay datos (ni locales ni de la nube) no se sube nada.
        if(_datosVacios()){ SYNC_STATUS="error"; render(); toast(_AVISO_SIN_DATOS,8000); return; }
        if(fbData&&fbData.updatedAt===DATA.updatedAt)_nubeVista(fbData.updatedAt);
        const ok=await window._fbSave(DATA);
        if(!ok){ if(_abrirConflictoNube())return; SYNC_STATUS="error"; } // v47.35: antes decía «Sincronizado» aunque no se hubiera subido
      }
      if(SYNC_STATUS!=="error")SYNC_STATUS="ok";
    }catch(e){
      console.error("Firebase load failed:",e);
      SYNC_STATUS="error";
    }
    setCurrentMonthYear(SYNC_STATUS==="ok"); // v44.12: guarda el cambio automático de mes solo si la nube respondió bien
    render();
    if(SYNC_STATUS==="ok")publicarFichasLuego(4000); // v45.52: fichas de la app de asociados al día (solo las que cambiaron)
    if(SYNC_STATUS==="ok")cargarTorreResumen(); // v46.50: resumen de la Torre de control (Inicio y Más › Torre de control)
    // FIX IPHONE: NO llamamos a _fbListen aquí — eliminado completamente
  };
  tryFirebase();
}

// Guarda una copia de `data` en los respaldos locales (máx 3, se descarta la más
// antigua). origen indica de dónde viene esa copia ("local" o "nube") y ts la fecha
// de esos datos (DATA.updatedAt), para mostrarla luego en Gestión.
function guardarRespaldoLocal(data,origen,ts){
  try{
    const raw=localStorage.getItem(KEY_BACKUPS);
    const arr=raw?JSON.parse(raw):[];
    arr.push({ts:ts||Date.now(),origen,guardadoEn:Date.now(),data});
    while(arr.length>3)arr.shift();
    // v47.37: si no cabe, se quitan las más antiguas; la nueva es la última en quitarse. true solo si la nueva queda guardada
    for(;arr.length;arr.shift()){ try{ localStorage.setItem(KEY_BACKUPS,JSON.stringify(arr)); return true; }catch(e){ if(arr.length===1)throw e; } }
  }catch(e){console.error("No se pudo guardar el respaldo local:",e);}
  return false;
}
function listarRespaldosLocales(){
  try{const raw=localStorage.getItem(KEY_BACKUPS);return raw?JSON.parse(raw):[];}catch{return[];}
}

// v45.35: la nube cambió desde otro aparato mientras esta app estaba abierta → no se ha subido
// nada; se abre el mismo aviso que al cargar para que el administrador elija. true si lo abrió.
function _abrirConflictoNube(){
  const nube=window._nubeConflicto; if(!nube)return false;
  window._nubeConflicto=null;
  SYNC_DECISION_PENDING=true; SYNC_STATUS="ok";
  MODAL={type:"sync_conflict",cloudData:nube,localUpdatedAt:DATA.updatedAt||null,cloudUpdatedAt:nube.updatedAt,enSesion:true};
  render();
  return true;
}
// El usuario decide qué hacer ante un conflicto de sincronización (modal "sync_conflict").
async function resolverConflictoSync(choice){
  if(!MODAL||MODAL.type!=="sync_conflict")return;
  const cloudData=MODAL.cloudData, vista=MODAL.cloudUpdatedAt;
  if(OTRA_PESTANA||(_tsLocal()!==null&&_tsLocal()!==_LOCAL_TS)){ _avisoOtraPestana(); return; } // v47.35
  if(choice==="cloud"){
    // Antes de reemplazar lo local por lo de la nube, respaldar lo local actual con su fecha.
    if(!_copiaAntesDeCambiar(DATA,"local",MODAL.localUpdatedAt))return; // v47.37
    DATA=sanitizeData(migrateData(cloudData));
    if(DATA.members)DATA.members.forEach(m=>{if(!m.phone)m.phone="";if(!m.history)m.history=[];if(!m.joinMonth)m.joinMonth=null;if(!m.joinYear)m.joinYear=null;});
    try{localStorage.setItem(KEY,JSON.stringify(DATA)); _LOCAL_TS=DATA.updatedAt||0;}catch{}
    _nubeVista(cloudData.updatedAt); // v45.35: esta es ya la versión de la nube
    toast("☁️ Datos de la nube cargados ✓");
  }else{
    // Mantener local: los de la nube van a quedar pisados por la subida de abajo, así
    // que primero se respaldan (con su propia fecha) para que no se destruyan sin copia.
    if(!_copiaAntesDeCambiar(cloudData,"nube",MODAL.cloudUpdatedAt))return; // v47.37
    toast("📱 Mantienes los datos de este dispositivo");
  }
  MODAL=null;
  SYNC_DECISION_PENDING=false; // se reanuda el flujo normal de save()
  render();
  if(choice==="local"){
    // Continúa el flujo normal (caso de siempre): lo local es la verdad, se sube como respaldo.
    // v45.35: el administrador ya eligió este dispositivo → se sube aunque la nube sea distinta
    try{ const ok=await window._fbSave(DATA,{forzar:typeof vista==="number"?vista:true}); SYNC_STATUS=ok?"ok":"error"; if(!ok&&_abrirConflictoNube())return; }catch(e){}
  }
  setCurrentMonthYear(true); // v44.12: conflicto resuelto → se puede guardar el cambio automático de mes
  render();
}

// Restaura una copia de respaldo (por índice en listarRespaldosLocales()). Antes de
// restaurar, guarda el estado actual como respaldo también: ninguna restauración
// puede destruir datos sin que quede su copia.
async function restaurarRespaldoLocal(idx){
  const arr=listarRespaldosLocales();
  const bk=arr[idx];
  if(!bk)return;
  if(OTRA_PESTANA||(_tsLocal()!==null&&_tsLocal()!==_LOCAL_TS)){ _avisoOtraPestana(); return; }
  if(!MODAL)MODAL={type:"restaurar_backups"};
  if(!_copiaAntesDeCambiar(DATA,"local",DATA.updatedAt||Date.now()))return; // v47.37
  const hoy=DATA;
  DATA=sanitizeData(migrateData(JSON.parse(JSON.stringify(bk.data))));
  const cont=_contactoDeHoy(DATA,hoy); // v47.37 (GE-11)
  if(DATA.members)DATA.members.forEach(m=>{if(!m.phone)m.phone="";if(!m.history)m.history=[];if(!m.joinMonth)m.joinMonth=null;if(!m.joinYear)m.joinYear=null;});
  closeModal();
  await save();
  toast("♻️ Copia de seguridad restaurada ✓"+(cont.no.length?` · ${cont.no.length} ${cont.no.length===1?"teléfono o persona autorizada no vuelve":"teléfonos o personas autorizadas no vuelven"} (se habían borrado)`:""),cont.no.length?7000:undefined);
  render();
}

// Diagnóstico: releer localStorage SIN tocar nada y comparar con memoria
function diagLeerLS(){
  let raw=""; try{raw=localStorage.getItem(KEY)||"";}catch(e){toast("No se puede leer localStorage: "+e.message);return;}
  if(!raw){toast("⚠️ localStorage VACÍO — el teléfono está borrando los datos");return;}
  let c=0; try{const o=JSON.parse(raw);(o.members||[]).forEach(m=>{c+=(m.loans||[]).length;});}catch(e){toast("localStorage corrupto");return;}
  let mem=0; DATA.members.forEach(m=>{mem+=(m.loans||[]).length;});
  toast("Teléfono: "+c+" ayudas · Memoria: "+mem+" ayudas");
}
async function subirAhoraNube(){
  if(_datosVacios()){ toast(_AVISO_SIN_DATOS,6000); return; }
  if(!NH_ES_DESARROLLO&&!SESION_OK){ toast("Inicia sesión para subir datos"); return; }
  if(!_guardarLocal())return; // v47.35: con otra pestaña más nueva no se guarda ni se sube
  if(!window._fbReady){toast("Conectando con la nube, espera un momento e inténtalo de nuevo");return;}
  toast("Subiendo a la nube...");
  try{
    const ok=await window._fbSave(DATA);
    if(ok){SYNC_STATUS="ok";toast("✓ Datos subidos a la nube ("+DATA.members.length+" miembros)");}
    else if(_abrirConflictoNube())return;
    else{SYNC_STATUS="error";toast("No se pudo subir. Revisa tu conexión.");}
  }catch(e){SYNC_STATUS="error";toast("Error al subir a la nube");}
  const dot=document.querySelector(".sync-indicator");
  if(dot)dot.innerHTML=syncHTML();
}

// v45.26: unos datos sin personas solo pueden venir de un arranque sin conexión (el archivo
// ya no trae la lista): NUNCA se guardan, ni en este dispositivo ni en la nube.
function _datosVacios(){ return !DATA||!Array.isArray(DATA.members)||DATA.members.length===0; }
const _AVISO_SIN_DATOS="⛔ No se han podido cargar los datos. No se guardará nada: cierra la app y vuelve a abrirla con conexión.";
async function save(){
  if(_datosVacios()){ toast(_AVISO_SIN_DATOS,6000); return; }
  if(!NH_ES_DESARROLLO&&!READONLY_ID&&!ES_MODO_GRUPO&&!SESION_OK)return; // v45.27: sin sesión no se guarda nada
  if(!READONLY_ID&&!ES_MODO_GRUPO)asegurarCodigosApp(); // v45.52: con la app de asociados en marcha, toda persona nueva lleva su código
  if(!_guardarLocal())return; // v47.35: pone la marca de tiempo y guarda en el navegador; con otra pestaña más nueva, no guarda
  const marca=DATA.updatedAt;
  invalidateAuditCache(); // los datos cambiaron: la próxima lectura del chip/tarjeta recalcula
  if(typeof _usoAnotar==="function")_usoAnotar(); // v46.51: protegido · v46.50: registro de uso (punto 5 del encargo) — solo cuenta, no guarda qué se anotó

  if(SYNC_DECISION_PENDING)return; // hay un conflicto de sync sin resolver: solo local, nada de Firebase

  if(!READONLY_ID&&!ES_MODO_GRUPO){
    SYNC_STATUS="saving";
    // FIX IPHONE: actualizar solo el indicador, sin re-renderizar todo
    const dot=document.querySelector(".sync-indicator");
    if(dot)dot.innerHTML=syncHTML();

    try{
      if(window._fbReady){
        const ok=await window._fbSave(DATA);
        if(!ok&&_abrirConflictoNube())return;
        if(marca!==DATA.updatedAt)return; // v47.35: ya hay un guardado más nuevo: el estado lo dice ese
        SYNC_STATUS=ok?"ok":"error";
        if(ok)publicarFichasLuego(); // v45.52
      }else{
        SYNC_STATUS="offline";
      }
    }catch{SYNC_STATUS="error";}

    // Actualizar solo el indicador de sync, no todo el render
    const dot2=document.querySelector(".sync-indicator");
    if(dot2)dot2.innerHTML=syncHTML();
  }
}

function syncHTML(){
  if(LOCAL_LLENO&&SYNC_STATUS==="ok")return'<span class="sync-dot sync-err"></span>Memoria llena · guardado solo en la nube'; // v47.37
  if(LOCAL_LLENO&&(SYNC_STATUS==="error"||SYNC_STATUS==="offline"))return'<span class="sync-dot sync-err"></span>⚠️ SIN GUARDAR: memoria llena y sin conexión. No cierres la app';
  if(SYNC_STATUS==="ok"){ // v47.03: «Sincronizado» solo cuando también las fichas de los asociados están al día
    const F=typeof FICHAS_ESTADO!=="undefined"?FICHAS_ESTADO:null;
    if(F&&(F.programada||F.enCurso))return'<span class="sync-dot sync-ing"></span>Guardado · actualizando fichas…';
    if(F&&F.pendientes)return`<span class="sync-dot sync-ing"></span>Guardado · ${F.pendientes} pendiente${F.pendientes>1?"s":""} de las fichas`;
    return'<span class="sync-dot sync-ok"></span>Sincronizado'; }
  if(SYNC_STATUS==="saving")return'<span class="sync-dot sync-ing"></span>Guardando...';
  if(SYNC_STATUS==="error")return'<span class="sync-dot sync-err"></span>Sin conexión — guardado local';
  if(SYNC_STATUS==="offline")return'<span class="sync-dot sync-err"></span>Offline — guardado local';
  return'<span class="sync-dot sync-ing"></span>Conectando...';
}

// Aviso de conflicto: hay datos más recientes en la nube que en este dispositivo.
// No se puede cerrar tocando fuera — hay que elegir una de las dos opciones.
function syncConflictModalHTML(){
  const localT=MODAL.localUpdatedAt?new Date(MODAL.localUpdatedAt).toLocaleString("es-ES"):"(sin fecha)";
  const cloudT=MODAL.cloudUpdatedAt?new Date(MODAL.cloudUpdatedAt).toLocaleString("es-ES"):"(sin fecha)";
  const enSesion=!!MODAL.enSesion; // v45.35: otro aparato guardó mientras esta app estaba abierta
  return`<div class="modal-title">☁️ ${MODAL.losDos?"Hay cambios en los dos sitios":enSesion?"Se guardó desde otro dispositivo":"Hay datos más recientes en la nube"}</div>
<div style="font-size:15px;line-height:1.6;color:var(--dark);margin-bottom:18px">
  ${MODAL.losDos?"En <b>este dispositivo</b> hay cambios que no se han subido y en <b>la nube</b> hay cambios de <b>otro dispositivo</b>. ¿Con cuáles te quedas? Los que no elijas se guardan como copia de seguridad.":enSesion?"Mientras tenías la app abierta se guardaron cambios desde <b>otro dispositivo</b>. Lo último que has hecho aquí <b>no se ha subido</b>, para no borrar lo del otro. ¿Con cuáles te quedas? Los que no elijas se guardan como copia de seguridad.":"Parece que se editaron los datos desde <b>otro dispositivo</b>. ¿Cuáles quieres usar?"}
</div>
<div style="background:#F5F0EB;border-radius:14px;padding:14px;margin-bottom:10px">
  <div style="font-size:13px;color:var(--muted);font-weight:600">📱 Este dispositivo</div>
  <div style="font-size:18px;font-weight:800;color:var(--dark)">${localT}</div>
</div>
<div style="background:#F5F0EB;border-radius:14px;padding:14px;margin-bottom:22px">
  <div style="font-size:13px;color:var(--muted);font-weight:600">☁️ La nube</div>
  <div style="font-size:18px;font-weight:800;color:var(--dark)">${cloudT}</div>
</div>
${_sinCopiaHTML()}<button class="backup-btn" style="background:#2D6A4F;color:#fff;font-size:16px;padding:16px" onclick="resolverConflictoSync('cloud')">☁️ Usar los de la nube${enSesion||MODAL.losDos?"":" (más recientes)"}</button>
<button class="backup-btn" style="background:#fff;color:var(--dark);border:2px solid var(--dark);font-size:16px;padding:16px" onclick="resolverConflictoSync('local')">📱 Mantener los de este dispositivo</button>`;
}
function armarRestaurar(idx){
  if(_restoreArmedIdx!==idx){
    _restoreArmedIdx=idx;
    render();
    toast("Toca de nuevo ♻️ Restaurar para confirmar");
    setTimeout(()=>{if(_restoreArmedIdx===idx){_restoreArmedIdx=null;render();}},4000);
    return;
  }
  _restoreArmedIdx=null;
  restaurarRespaldoLocal(idx);
}
function restaurarBackupsModalHTML(){
  const arr=listarRespaldosLocales();
  let h=`<div class="modal-title">🗄️ Restaurar copia de seguridad local</div>`+_sinCopiaHTML();
  if(!arr.length){
    h+=`<p style="font-size:14px;color:var(--muted);text-align:center;padding:12px 0">Todavía no hay copias de seguridad guardadas.</p>`;
  }else{
    h+=`<p style="font-size:13px;color:var(--muted);margin-bottom:14px;line-height:1.5">Se crean automáticamente al cerrar un mes y cuando se resuelve una diferencia entre este dispositivo y la nube. Restaurar una copia guarda antes el estado actual, así que nunca se pierde nada.</p>`;
    arr.forEach((bk,i)=>{
      const fecha=bk.ts?new Date(bk.ts).toLocaleString("es-ES"):"(sin fecha)";
      const origenTxt=bk.origen==="nube"?"☁️ Copia de la nube":bk.origen==="cierre"?"🔒 Copia al cerrar el mes":"📱 Copia de este dispositivo"; // v45.46
      const armed=_restoreArmedIdx===i;
      h+=`<div style="background:#F5F0EB;border-radius:14px;padding:14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div>
          <div style="font-size:12px;color:var(--muted);font-weight:600">${origenTxt}</div>
          <div style="font-size:15px;font-weight:700;color:var(--dark)">${fecha}</div>
        </div>
        <button style="padding:10px 14px;border:none;border-radius:12px;background:${armed?"#C75B0E":"var(--dark)"};color:#fff;font-size:13px;font-weight:700;white-space:nowrap" onclick="armarRestaurar(${i})">${armed?"♻️ Confirmar":"Restaurar"}</button>
      </div>`;
    });
  }
  h+=`<button style="width:100%;padding:12px;border:2px solid #ddd;border-radius:14px;background:transparent;color:#999;font-size:13px;font-weight:600;margin-top:6px" onclick="closeModal()">Cerrar</button>`;
  return h;
}

function saveCfg(){
  // El aporte mensual ya no se edita aquí (se gestiona por asociado en ⚙️ Nivel/Ciclo).
  // Se conserva DATA.monthlyFee como valor por defecto de seguridad.
  const _rEl=document.getElementById("cfg-rate"), _rV=_rEl?parseFloat(String(_rEl.value).replace(",",".")):NaN; // v45.43: si no se ha abierto «Cambiar el retorno», no se toca
  const rate=(_rV>=0)?_rV:DATA.rate;
  let dia=parseInt(document.getElementById("cfg-diaaviso")?.value);
  if(isNaN(dia)||dia<1||dia>28)dia=25; // rango seguro; 28 evita meses cortos
  DATA.rate=rate;DATA.diaAvisoProximo=dia;
  save();toast("Configuración guardada ✓");
}
// Si la auditoría interna encuentra errores, pide confirmación de dos toques antes de
// exportar (sin confirm() nativo, poco fiable en PWA/iPhone — regla crítica del proyecto).
function exportData(){
  const r=auditarNH();
  const btn=document.querySelector(".backup-export");
  if(r.errores.length>0&&!_exportArmed){
    _exportArmed=true;
    if(btn)btn.textContent=`⚠️ ${r.errores.length} error(es) en la auditoría — toca de nuevo para exportar igual`;
    toast("La auditoría interna encontró errores (ver Gestión → 🔍 Auditoría interna). Toca \"Exportar\" otra vez para exportar de todas formas",5000);
    setTimeout(()=>{_exportArmed=false;if(btn)btn.textContent="📤 Exportar datos (JSON)";},5000);
    return;
  }
  _exportArmed=false;
  if(btn)btn.textContent="📤 Exportar datos (JSON)";
  const json=JSON.stringify(DATA,null,2);
  const blob=new Blob([json],{type:"application/json"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download=`NH_backup_${DATA.reportMonth}${DATA.reportYear}.json`;a.click();URL.revokeObjectURL(url);
  toast("💾 Backup exportado ✓");
}
function importarModalHTML(){
  const p=MODAL.parsed, R=MODAL.rev; if(!p||!R)return "";
  const lista=(t,l,c)=>l.length?`<div style="background:${c};border-radius:12px;padding:12px;font-size:13.5px;line-height:1.5;margin-bottom:12px;color:var(--dark)"><b>${t}</b><br>${l.slice(0,8).map(x=>"· "+x).join("<br>")}${l.length>8?`<br>… y ${l.length-8} más`:""}</div>`:"";
  if(R.graves.length)return `<div class="modal-title">⛔ Esta copia no se puede importar</div>${lista("Qué le pasa:",R.graves.map(escH),"#FBE9E5")}
<div style="font-size:14px;line-height:1.5;margin-bottom:14px">Tus datos siguen como estaban. Prueba con otra copia.</div>
<button style="width:100%;padding:12px;border-radius:14px;background:var(--bg);color:var(--dark);font-size:14px;font-weight:700;border:2px solid var(--border);cursor:pointer" onclick="closeModal()">Cerrar</button>`;
  const cont=_contactoAvisoHTML(R.contacto);
  const nAsoc=x=>(x.members||[]).filter(m=>m.type==="asociado").length, nTerc=x=>(x.members||[]).filter(m=>m.type==="tercero").length;
  const fecha=p.updatedAt?new Date(p.updatedAt).toLocaleString("es-ES"):"sin fecha";
  return `<div class="modal-title">📂 Importar copia de seguridad</div>
<div style="background:#FFF4E5;border:1.5px solid #E0A040;border-radius:12px;padding:12px;font-size:13.5px;color:#6B4210;line-height:1.5;margin-bottom:12px">
  ⚠️ Esto <b>reemplaza todos los datos actuales</b> por los de la copia.</div>
<div style="font-size:13.5px;line-height:1.7;margin-bottom:14px">
  <div>Archivo: <b>${escH(MODAL.archivo||"")}</b></div>
  <div>Copia del: <b>${escH(fecha)}</b> · mes ${escH(p.reportMonth||"?")} ${escH(String(p.reportYear||""))}</div>
  <div>En la copia: <b>${nAsoc(p)}</b> asociados y <b>${nTerc(p)}</b> terceros</div>
  <div>Ahora tienes: <b>${nAsoc(DATA)}</b> asociados y <b>${nTerc(DATA)}</b> terceros</div>
</div>
${lista("Revisa esto antes:",R.avisos.map(escH).concat(cont?[cont]:[]),"#F5F0EB")}${_sinCopiaHTML()}
<button style="width:100%;padding:13px;border-radius:14px;background:#B42318;color:#fff;font-size:15px;font-weight:800;border:none;cursor:pointer;margin-bottom:8px" onclick="importarConfirmado()">Sí, reemplazar mis datos</button>
<button style="width:100%;padding:12px;border-radius:14px;background:var(--bg);color:var(--dark);font-size:14px;font-weight:700;border:2px solid var(--border);cursor:pointer" onclick="closeModal()">Cancelar</button>`;
}
function importarConfirmado(){
  const p=MODAL&&MODAL.parsed, R=MODAL&&MODAL.rev; if(!p||!R||R.graves.length)return;
  if(OTRA_PESTANA||(_tsLocal()!==null&&_tsLocal()!==_LOCAL_TS)){ _avisoOtraPestana(); return; }
  if(!_datosVacios()&&!_copiaAntesDeCambiar(DATA,"local",DATA.updatedAt||Date.now()))return; // v47.37: antes no se guardaba nada
  const hoy=DATA, nueva=JSON.parse(JSON.stringify(R.lista));
  _contactoDeHoy(nueva,hoy); // GE-11
  DATA=nueva; MODAL=null; invalidateAuditCache();
  save();toast("📂 Datos importados ✓ · Lo que había está en «Restaurar copia»",5000);render();
}
// v47.37: revisa la copia ANTES de preguntar. graves = no se puede importar; avisos = se puede, pero se dicen. lista = la copia
// ya puesta en el formato de hoy (migrateData + sanitizeData), sin tocar DATA.
function _revisarCopia(p){
  const graves=[], avisos=[], R={graves,avisos,lista:null,contacto:{no:[]}}, num=x=>typeof x==="number"&&isFinite(x);
  const ms=p&&p.members;
  if(!Array.isArray(ms)){ graves.push("No es una copia de Nuevos Horizontes."); return R; }
  if(!ms.length){ graves.push("La lista de personas está vacía."); return R; }
  if((p._version||0)>DATA_VERSION)graves.push("Es de una versión más nueva de la app: actualiza la app antes.");
  const ids=new Set(), nombres=new Map();
  ms.forEach((m,i)=>{
    if(!m||typeof m!=="object"||m.id==null||m.id===""||!m.name){ graves.push(`La persona n.º ${i+1} no tiene nombre o número.`); return; }
    if(ids.has(m.id))graves.push(`${m.name}: su número está repetido.`); ids.add(m.id);
    const n=_normNombre(m.name); nombres.set(n,(nombres.get(n)||0)+1); if(nombres.get(n)===2)avisos.push(`Hay dos personas que se llaman ${m.name}.`);
    ["loans","closedLoans","history"].forEach(k=>{ if(m[k]!=null&&!Array.isArray(m[k]))graves.push(`${m.name}: sus ayudas están dañadas.`); });
    [...(Array.isArray(m.loans)?m.loans:[]),...(Array.isArray(m.closedLoans)?m.closedLoans:[])].forEach(l=>{ if(!l||!num(l.capital)||l.capital<0||!Array.isArray(l.pays)||(l.total!=null&&!num(l.total)))graves.push(`${m.name}: tiene una ayuda con el importe o las cuotas dañados.`); });
    if(m.aporte!=null&&!num(m.aporte))graves.push(`${m.name}: su aporte no es un número.`);
  });
  const md=p.monthlyData; let sin=0;
  if(md!=null&&(typeof md!=="object"||Array.isArray(md)))graves.push("Los aportes de los meses están dañados.");
  else Object.values(md||{}).forEach(x=>Object.keys((x&&x.aportes)||{}).forEach(id=>{ if(x.aportes[id]&&!ids.has(id))sin++; }));
  if(sin)avisos.push(`${sin} ${sin===1?"aporte es":"aportes son"} de alguien que no está en la lista de personas.`);
  if(graves.length)return R;
  const antes=DATA;
  try{ const c=sanitizeData(migrateData(JSON.parse(JSON.stringify(p))));
    c.members.forEach(m=>{ if(!m.phone)m.phone=""; ["history","loans","closedLoans"].forEach(k=>{ if(!m[k])m[k]=[]; }); if(!m.joinMonth)m.joinMonth=null; if(!m.joinYear)m.joinYear=null; });
    if(!c.monthlyData)c.monthlyData={};
    DATA=c; const n=auditarNH().errores.length; if(n)avisos.push(`La auditoría de la copia tiene ${n} ${n===1?"error":"errores"}.`);
    R.lista=c;
  }catch(e){ console.error("[NH] copia:",e); graves.push("No se puede leer con la app de hoy."); }
  finally{ DATA=antes; invalidateAuditCache(); }
  if(R.lista&&!_datosVacios()){
    const faltan=DATA.members.filter(m=>!ids.has(m.id)); if(faltan.length)avisos.push(`Hoy tienes ${faltan.length} ${faltan.length===1?"persona que no está":"personas que no están"} en la copia: ${faltan.slice(0,4).map(m=>m.name).join(", ")}${faltan.length>4?"…":""}`);
    if((p.updatedAt||0)<(DATA.updatedAt||0))avisos.push("Es más antigua que los datos que tienes ahora.");
  }
  if(R.lista)R.contacto=_contactoDeHoy(JSON.parse(JSON.stringify(R.lista)),DATA);
  return R;
}
function importData(){
  const input=document.createElement("input");input.type="file";input.accept=".json,application/json";
  input.onchange=e=>{
    const file=e.target.files[0];if(!file)return;
    const reader=new FileReader();
    reader.onload=ev=>{
      try{
        const parsed=JSON.parse(ev.target.result);
        openModal('importar',{parsed,archivo:file.name,rev:_revisarCopia(parsed)}); // v45.21: sin confirm() (regla 5) · v47.37: revisada
      }catch(err){toast("Error al importar: el archivo no se puede leer",5000);}
    };
    reader.readAsText(file);
  };
  input.click();
}
