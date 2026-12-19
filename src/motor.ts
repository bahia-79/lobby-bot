// Motor de demostración: hace de servidor dentro del navegador.
// Las pantallas solo conocen get(marca, ruta) y post(marca, ruta, cuerpo). Para conectarlo a un
// servidor real se reemplazan esas dos funciones por fetch() a las mismas rutas (ver API.md).
// TODOS los datos de aquí son inventados: ningún cliente, teléfono ni venta es real.

import { FLUJOS as FLUJOS_BASE } from './contenido'

// ── Flujos: modelo de datos ──────────────────────────────────────────────────
export type Paso = {
  id: string
  tipo: 'mensaje' | 'flujo' | 'accion' | 'condicion' | 'esperar' | 'seguimiento' | 'correo' | 'dividir' | 'pagina' | 'nota'
  texto?: string; plantilla?: string; botones?: string[]      // mensaje · seguimiento · correo · nota
  flujo?: string                                              // iniciar otro flujo (id)
  accion?: 'etiquetar' | 'quitar_etiqueta' | 'campo' | 'etapa' | 'avisar' | 'pausar_bot' | 'activar_bot' | 'hoja'
  campo?: string; valor?: string                              // acción · condición · página
  que?: 'etiqueta' | 'campo' | 'etapa'; op?: 'tiene' | 'no_tiene'
  si?: Paso[]; no?: Paso[]                                    // ramas de condición / dividir tráfico (A y B)
  cantidad?: number; unidad?: 'segundos' | 'minutos' | 'horas' | 'días'
}
export type Disparador = { tipo: 'manual' | 'primer_mensaje' | 'palabra' | 'ia' | 'etiqueta' | 'evento' | 'tiempo'; valor?: string }
export type Flujo = { id: string; nombre: string; carpeta: string; momento: string; disparador: Disparador; activo: boolean; publicado: boolean; pasos: Paso[]; modificado: string; borrado?: boolean }
export const EVENTOS = ['Pago exitoso', 'Pago fallido', 'Check-in online pendiente', '1 día antes del check-in', '1 hora antes del check-in', 'Llegada del huésped', '1 hora antes del check-out', 'Check-out', 'Después del check-out']
export const CLAVES_IA = [['link_pago', 'El cliente confirma sus datos'], ['pagos', 'Pregunta cómo pagar'], ['supervisor', 'Pide una persona'], ['no_interesado', 'Dice que no le interesa']]
let sec = 0
export const nid = () => 'p' + Date.now().toString(36) + (sec++).toString(36)

export const ETAPAS = [
  { id: 'nuevo', n: 'Nuevo interesado', d: 'Escribió, aún sin fechas' },
  { id: 'cotizado', n: 'Cotizado', d: 'Ya tiene fechas, personas y precio' },
  { id: 'pago_pendiente', n: 'Link de pago enviado', d: 'Confirmó datos, falta pagar' },
  { id: 'confirmada', n: 'Reserva confirmada', d: 'Pago recibido' },
  { id: 'perdido', n: 'Sin concretar', d: 'No interesado o dejó de responder' },
] as const
export type EtapaId = (typeof ETAPAS)[number]['id']

type Contacto = {
  id: number; telefono: string; canal: string; nombre: string | null; bot_activo: number; optin: number
  anuncio: string | null; creado: string; ultimo_msg: string; etiquetas: string[]; campos: Record<string, string>
  etapa: EtapaId; total: number; paso: number
}
type Mensaje = { contacto_id: number; direccion: 'in' | 'out'; texto: string; origen: string | null; estado: string | null; fecha: string }
type Estado = {
  v: number; contactos: Contacto[]; mensajes: Mensaje[]
  campos_def: { clave: string; tipo: string; alcance: string }[]
  campanas: { id: number; nombre: string; plantilla: string; estado: string; destinos: number; creada: string }[]
  anuncios: { codigo: string; nombre: string; gasto: number }[]
  config: Record<string, string>
  flujos: Flujo[]; carpetas: string[]; avisos: { fecha: string; texto: string }[]
}

const CLAVE = 'lobbybot_demo_v3'
const sql = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ')
const hace = (min: number) => sql(new Date(Date.now() - min * 60000))
const dia = (n: number) => { const d = new Date(Date.now() + n * 864e5); return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }) }
export const pesos = (n: number) => '$' + Math.round(n).toLocaleString('es-CO')

// Convierte la lista de contenido.ts en flujos con pasos reales.
function semillaFlujos(): Flujo[] {
  const P = (p: Omit<Paso, 'id'>): Paso => ({ id: nid(), ...p })
  const id = (n: string) => 'f_' + n.toLowerCase().replace(/[^a-z0-9]+/g, '_')
  const lista: Flujo[] = FLUJOS_BASE.map((f) => {
    const pasos: Paso[] = []; let plantilla: string | undefined
    f.mensajes.forEach((m) => {
      if (m.startsWith('Plantilla: ')) { plantilla = m.slice(11); return }
      const ult = pasos[pasos.length - 1]
      if (m.startsWith('[Botón] ') && ult?.tipo === 'mensaje') { ult.botones = [...(ult.botones ?? []), m.slice(8)]; return }
      if (m.startsWith('(')) pasos.push(P({ tipo: 'nota', texto: m.replace(/^\(|\)$/g, '') }))
      else { pasos.push(P({ tipo: 'mensaje', texto: m, plantilla })); plantilla = undefined }
    })
    if (plantilla) pasos.push(P({ tipo: 'mensaje', plantilla, texto: '' }))
    return { id: id(f.nombre), nombre: f.nombre, carpeta: f.carpeta, momento: f.momento, disparador: { tipo: 'manual' }, activo: true, publicado: true, pasos, modificado: '2026-12-18' }
  })
  const de = (n: string) => lista.find((f) => f.nombre.startsWith(n))!
  const set = (n: string, d: Disparador, pasos?: Paso[]) => { const f = de(n); f.disparador = d; if (pasos) f.pasos = pasos }
  const admin = de('Plantilla - Notificacion').id, hoja = de('Google sheets').id
  const NO = 'Cliente no interesado, Compra realizada, Contacto reprogramado, Reserva generada'
  set('Bienvenida', { tipo: 'primer_mensaje' }, [P({ tipo: 'nota', texto: 'Procesa la respuesta y lee el código del anuncio (ej. LB01)' }), P({ tipo: 'accion', accion: 'activar_bot' })])
  set('Pagos - LobbyPMS', { tipo: 'ia', valor: 'pagos' }, [P({ tipo: 'esperar', cantidad: 3, unidad: 'segundos' }), P({ tipo: 'mensaje', texto: 'Estos son nuestros medios de pago. El pago se hace por el link seguro del hotel.' })])
  set('Confirmación de reserva', { tipo: 'ia', valor: 'link_pago' }, [
    P({ tipo: 'mensaje', texto: 'Listo, {{nombre}}. Aquí tienes tu link de pago seguro: {{link_pago}}\nTu reserva queda confirmada al recibir el pago.' }),
    P({ tipo: 'accion', accion: 'etiquetar', valor: 'Link de pago enviado' }), P({ tipo: 'accion', accion: 'etapa', valor: 'pago_pendiente' })])
  set('Mensaje - Pago exitoso', { tipo: 'evento', valor: 'Pago exitoso' }, [
    P({ tipo: 'mensaje', texto: 'Recibimos tu pago, {{nombre}}. ¡Tu reserva en {{HOTEL}} está confirmada!' }),
    P({ tipo: 'accion', accion: 'etiquetar', valor: 'Reserva generada' }), P({ tipo: 'accion', accion: 'campo', campo: 'estado_pago', valor: 'Pagado' }),
    P({ tipo: 'flujo', flujo: admin }), P({ tipo: 'flujo', flujo: hoja })])
  set('Mensaje - Pago fallido', { tipo: 'evento', valor: 'Pago fallido' }, [P({ tipo: 'mensaje', texto: 'El pago no pasó. Puedes intentarlo de nuevo aquí: {{link_pago}}', botones: ['Intentar de nuevo'] })])
  set('Plantilla - Notificacion', { tipo: 'manual' }, [P({ tipo: 'accion', accion: 'avisar', valor: 'Actualización: {{nombre}} · {{etapa}} · {{total}}' })])
  set('Google sheets', { tipo: 'manual' }, [P({ tipo: 'accion', accion: 'hoja', valor: 'Reservas' })])
  set('Atención Supervisor', { tipo: 'ia', valor: 'supervisor' }, [
    P({ tipo: 'accion', accion: 'etiquetar', valor: 'Solicita asesor' }), P({ tipo: 'accion', accion: 'pausar_bot' }), P({ tipo: 'flujo', flujo: admin }),
    P({ tipo: 'mensaje', texto: 'Claro, ya le aviso a una persona del equipo para que continúe contigo por aquí.' })])
  set('Reactivar bot', { tipo: 'palabra', valor: '/bot' }, [P({ tipo: 'accion', accion: 'activar_bot' }), P({ tipo: 'accion', accion: 'quitar_etiqueta', valor: 'Solicita asesor' })])
  set('Recuperación - 2h', { tipo: 'tiempo', valor: '2 horas sin responder' }, [P({ tipo: 'condicion', que: 'etiqueta', op: 'no_tiene', valor: NO, si: [P({ tipo: 'mensaje', plantilla: 'recuperacion_2h', texto: 'Hola {{nombre}}, ¿sigues ahí? Te guardo la opción un rato más.' })], no: [] })])
  set('Mensaje de inactividad 1', { tipo: 'tiempo', valor: '24 horas sin responder' }, [P({ tipo: 'condicion', que: 'etiqueta', op: 'no_tiene', valor: NO + ', Inactividad 1, Error al responder', si: [P({ tipo: 'mensaje', texto: 'Hola de nuevo, {{nombre}}. ¿Quieres que te reserve para esas fechas?' }), P({ tipo: 'accion', accion: 'etiquetar', valor: 'Inactividad 1' })], no: [] })])
  set('Mensaje de inactividad 2', { tipo: 'tiempo', valor: '48 horas sin responder' }, [P({ tipo: 'condicion', que: 'etiqueta', op: 'tiene', valor: 'Inactividad 1', si: [P({ tipo: 'mensaje', texto: 'Te escribo por última vez para no molestarte. Aquí estoy si te animas.' }), P({ tipo: 'accion', accion: 'etapa', valor: 'perdido' })], no: [] })])
  set('Seguimiento', { tipo: 'tiempo', valor: '2 días después de cotizar' }, [P({ tipo: 'seguimiento', cantidad: 2, unidad: 'días', texto: '¿Pudiste revisar la opción que te envié, {{nombre}}?' })])
  set('Reactivación 5%', { tipo: 'etiqueta', valor: 'Cliente no interesado' })
  ;[['Agradecimiento', 'Llegada del huésped'], ['CheckIn Online', 'Check-in online pendiente'], ['Recordatorio 1 día antes CheckIn', '1 día antes del check-in'], ['Recordatorio 1 hora antes CheckIn', '1 hora antes del check-in'],
    ['Recordatorio 1 hora antes CheckOut', '1 hora antes del check-out'], ['Recordatorio check out', 'Check-out'], ['Solicitud de feedback', 'Después del check-out'], ['1 dia antes', '1 día antes del check-in'], ['1 hora antes', '1 hora antes del check-in']]
    .forEach(([n, e]) => { de(n).disparador = { tipo: 'evento', valor: e } })
  de('1 dia antes').pasos = [P({ tipo: 'flujo', flujo: de('Recordatorio 1 día antes CheckIn').id })]
  de('1 hora antes').pasos = [P({ tipo: 'flujo', flujo: de('Recordatorio 1 hora antes CheckIn').id })]
  de('Recordatorio check out').pasos = [P({ tipo: 'flujo', flujo: de('Recordatorio 1 hora antes CheckOut').id })]
  de('Reporte de anuncios').disparador = { tipo: 'tiempo', valor: 'Días 15 y 30 de cada mes' }
  return lista
}

function semilla(): Estado {
  const A = [
    { codigo: 'LB01', nombre: 'Video recorrido de la suite', gasto: 420000 },
    { codigo: 'LB02', nombre: 'Video piscina al atardecer', gasto: 310000 },
    { codigo: 'LB03', nombre: 'Foto desayuno en el balcón', gasto: 180000 },
  ]
  // nombre, etapa, anuncio, total, hace (minutos), personas
  const G: [string, EtapaId, string | null, number, number, number][] = [
    ['Laura Ejemplo', 'confirmada', 'LB01', 1140000, 60 * 26, 2], ['Andrés Muestra', 'confirmada', 'LB01', 760000, 60 * 50, 2],
    ['Camila Prueba', 'confirmada', 'LB02', 1520000, 60 * 75, 4], ['Jorge Demo', 'confirmada', null, 380000, 60 * 98, 1],
    ['Sofía Ficticia', 'confirmada', 'LB01', 950000, 60 * 120, 3], ['Mateo Inventado', 'pago_pendiente', 'LB02', 760000, 35, 2],
    ['Valentina Ejemplo', 'pago_pendiente', 'LB01', 1140000, 60 * 5, 2], ['Daniel Muestra', 'pago_pendiente', null, 380000, 60 * 22, 2],
    ['Diana Prueba', 'cotizado', 'LB03', 760000, 12, 2], ['Ricardo Demo', 'cotizado', 'LB01', 1900000, 60 * 3, 5],
    ['Natalia Ficticia', 'cotizado', 'LB02', 380000, 60 * 9, 1], ['Felipe Inventado', 'cotizado', null, 760000, 60 * 30, 2],
    ['Juliana Ejemplo', 'nuevo', 'LB03', 0, 4, 0], ['Sebastián Muestra', 'nuevo', 'LB01', 0, 48, 0],
    ['Carolina Prueba', 'nuevo', null, 0, 60 * 2, 0], ['Tomás Demo', 'perdido', 'LB03', 0, 60 * 44, 2],
    ['Isabela Ficticia', 'perdido', 'LB02', 0, 60 * 70, 3], ['Emilio Inventado', 'perdido', null, 0, 60 * 110, 2],
  ]
  const contactos: Contacto[] = [], mensajes: Mensaje[] = []
  G.forEach(([nombre, etapa, anuncio, total, min, pers], i) => {
    const id = i + 1, tel = '5730000000' + String(id).padStart(2, '0')
    const tags: string[] = [], campos: Record<string, string> = {}
    const m = (dir: 'in' | 'out', texto: string, antes: number, origen: string | null = null) =>
      mensajes.push({ contacto_id: id, direccion: dir, texto, origen: origen ?? (dir === 'out' ? 'bot' : null), estado: null, fecha: hace(min + antes) })
    m('in', `Hola${anuncio ? ' ' + anuncio : ''}, quiero información`, 40)
    m('out', '¡Hola! Soy Victoria, del Hotel Demo. ¿Para qué fechas te gustaría hospedarte?', 39)
    if (etapa !== 'nuevo') {
      campos.checkin_date = dia(5 + i); campos.checkout_date = dia(7 + i); campos.personas = String(pers)
      m('in', `Del ${campos.checkin_date} al ${campos.checkout_date}, somos ${pers}`, 30)
      m('out', 'Acción: guardar checkin_date, checkout_date y personas · consultar disponibilidad', 29, 'accion')
      m('out', `Para esas fechas te recomiendo la *Suite con balcón*: ${pesos(total || 760000)} en total, con desayuno. ¿La reservo ahora o prefieres ver otra opción?`, 28)
    }
    if (etapa === 'pago_pendiente' || etapa === 'confirmada') {
      campos.correo = nombre.split(' ')[0].toLowerCase() + '@ejemplo.com'
      m('in', 'Sí, resérvala', 20); m('out', 'Resumen de tu reserva enviado. ¿Confirmas que tus datos son correctos?', 19); m('in', 'Sí, confirmo', 10)
      m('out', 'Acción: enviar flujo «Link de pago» · etiqueta «Link de pago enviado» · CRM → Link de pago enviado', 9, 'accion')
      m('out', 'Perfecto. Aquí tienes tu link de pago seguro: (link del PMS). Tu reserva queda confirmada al recibir el pago.', 8)
      tags.push('Link de pago enviado')
    }
    if (etapa === 'confirmada') {
      m('out', 'Acción: pago recibido · etiqueta «Reserva confirmada» · aviso al administrador · copiar a la hoja de cálculo', 1, 'accion')
      m('out', 'Recibimos tu pago. ¡Tu reserva está confirmada! Un día antes te escribo con el check-in en línea.', 0)
      tags.push('Reserva confirmada'); campos.estado_pago = 'Pagado'
    }
    if (etapa === 'perdido') { m('in', 'Gracias, lo voy a pensar', 5); m('out', 'Acción: etiqueta «Cliente no interesado» · programar seguimiento con 5 % de descuento', 4, 'accion'); tags.push('Cliente no interesado') }
    if (anuncio) campos.anuncio_facebook = anuncio
    contactos.push({ id, telefono: tel, canal: i % 7 === 3 ? 'instagram' : 'whatsapp', nombre, bot_activo: i === 7 ? 0 : 1, optin: 1, anuncio, creado: hace(min + 40), ultimo_msg: hace(min), etiquetas: tags, campos, etapa, total, paso: 9 })
  })
  contactos[7].etiquetas.push('Solicita asesor')
  return {
    v: 1, contactos, mensajes, anuncios: A, config: { numero: '573000000000', modo: 'ia', hotel: 'Hotel Demo', asesor: 'Victoria', check_in: '3:00 p. m.', check_out: '12:00 m.', precio: '380000', pago: 'Pago total por link para confirmar' },
    campos_def: ['checkin_date', 'checkout_date', 'personas', 'correo', 'estado_pago', 'anuncio_facebook', 'habitacion_de_interes'].map((clave) => ({ clave, tipo: 'texto', alcance: 'cliente' }))
      .concat(['asesor', 'hora_check_in', 'condicion_pago', 'codigo_descuento', 'administradores_a_notificar'].map((clave) => ({ clave, tipo: 'texto', alcance: 'negocio' }))),
    flujos: semillaFlujos(), carpetas: [...new Set(FLUJOS_BASE.map((f) => f.carpeta))], avisos: [],
    campanas: [{ id: 1, nombre: 'Reactivación 5 % (no interesados)', plantilla: 'reactivacion_5', estado: 'borrador', destinos: 3, creada: hace(600) }],
  }
}

let E: Estado
try { E = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') ?? semilla() } catch { E = semilla() }
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(E)) } catch { /* sin almacenamiento: sigue en memoria */ } }
export const reiniciar = () => { E = semilla(); guardar() }

const de = (id: number) => E.contactos.find((c) => c.id === id)!
const msg = (c: Contacto, direccion: 'in' | 'out', texto: string, origen: string | null = null) => {
  const fecha = sql(new Date()); c.ultimo_msg = fecha
  E.mensajes.push({ contacto_id: c.id, direccion, texto, origen: origen ?? (direccion === 'out' ? 'bot' : null), estado: null, fecha })
}
const etiquetar = (c: Contacto, n: string) => {
  if (c.etiquetas.includes(n)) return
  c.etiquetas.push(n)
  if (enVivo) E.flujos.filter((f) => vivo(f) && f.disparador.tipo === 'etiqueta' && f.disparador.valor === n).forEach((f) => ejecutar(c, f))
}
const accion = (c: Contacto, t: string) => msg(c, 'out', 'Acción: ' + t, 'accion')

// ── Motor de flujos: ejecuta los pasos de un flujo sobre un contacto ──────────
let enVivo = false, hondo = 0
let traza: string[] = []
const vivo = (f: Flujo) => f.activo && f.publicado && !f.borrado
const llenar = (t: string, c: Contacto) => {
  const K = E.config, v: Record<string, string> = { '1': c.nombre ?? '', nombre: c.nombre ?? '', HOTEL: K.hotel, '2': K.hotel, ASESOR: K.asesor, HORA_CHECK_IN: K.check_in, '3': K.check_in, HORA_CHECK_OUT: K.check_out, '4': K.check_in,
    CODIGO_DESCUENTO: 'DEMO5', link_pago: '(link de pago del PMS)', link_checkin: '(link de check-in del PMS)', total: pesos(c.total), etapa: ETAPAS.find((e) => e.id === c.etapa)?.n ?? '', checkin_date: c.campos.checkin_date ?? c.campos.fechas ?? '' }
  return t.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (m, k) => v[k] ?? c.campos[k] ?? m)
}
function ejecutar(c: Contacto, f: Flujo) {
  if (hondo > 6) { traza.push('Se detuvo: demasiados flujos encadenados'); return }
  hondo++; traza.push(`▶ Flujo «${f.nombre}»`)
  const correr = (pasos: Paso[]) => pasos.forEach((p) => {
    if (p.tipo === 'mensaje') {
      const t = llenar(p.texto ?? '', c) + (p.botones?.length ? '\n' + p.botones.map((b) => `[ ${b} ]`).join('  ') : '')
      msg(c, 'out', t || `(plantilla ${p.plantilla})`); traza.push('Mensaje' + (p.plantilla ? ` (plantilla ${p.plantilla})` : '') + ': ' + t.slice(0, 70))
    } else if (p.tipo === 'flujo') { const o = E.flujos.find((x) => x.id === p.flujo); if (o && !o.borrado) ejecutar(c, o); else traza.push('Iniciar flujo: no existe') }
    else if (p.tipo === 'accion') {
      const v = llenar(p.valor ?? '', c); let t = ''
      if (p.accion === 'etiquetar') { etiquetar(c, v); t = `etiqueta «${v}»` }
      else if (p.accion === 'quitar_etiqueta') { c.etiquetas = c.etiquetas.filter((e) => e !== v); t = `quitar etiqueta «${v}»` }
      else if (p.accion === 'campo') { c.campos[p.campo ?? 'dato'] = v; t = `guardar ${p.campo} = ${v}` }
      else if (p.accion === 'etapa') { c.etapa = v as EtapaId; t = 'CRM → ' + (ETAPAS.find((e) => e.id === v)?.n ?? v) }
      else if (p.accion === 'avisar') { E.avisos.unshift({ fecha: sql(new Date()), texto: v }); t = 'aviso al administrador: ' + v }
      else if (p.accion === 'pausar_bot') { c.bot_activo = 0; t = 'bot en pausa (atiende un humano)' }
      else if (p.accion === 'activar_bot') { c.bot_activo = 1; t = 'bot activo' }
      else if (p.accion === 'hoja') t = `copiar el contacto a la hoja «${v}»`
      accion(c, t); traza.push('Acción: ' + t)
    } else if (p.tipo === 'condicion') {
      const l = (p.valor ?? '').split(',').map((x) => x.trim()).filter(Boolean)
      const tiene = p.que === 'campo' ? !!c.campos[p.campo ?? ''] && (!l.length || l.includes(c.campos[p.campo ?? ''])) : p.que === 'etapa' ? l.includes(c.etapa) : l.some((e) => c.etiquetas.includes(e))
      const ok = p.op === 'no_tiene' ? !tiene : tiene
      traza.push(`Condición: ${ok ? 'SÍ cumple' : 'NO cumple'}`); correr((ok ? p.si : p.no) ?? [])
    } else if (p.tipo === 'dividir') { const a = Math.random() * 100 < Number(p.valor ?? 50); traza.push('Dividir tráfico: rama ' + (a ? 'A' : 'B')); correr((a ? p.si : p.no) ?? []) }
    else if (p.tipo === 'esperar') traza.push(`Esperar ${p.cantidad} ${p.unidad} (en la demo no se espera)`)
    else if (p.tipo === 'seguimiento') { traza.push(`Seguimiento: si no responde en ${p.cantidad} ${p.unidad}, envía el mensaje`); msg(c, 'out', llenar(p.texto ?? '', c)) }
    else if (p.tipo === 'correo') { accion(c, 'enviar correo: ' + llenar(p.texto ?? '', c).slice(0, 60)); traza.push('Correo enviado') }
    else if (p.tipo === 'pagina') { msg(c, 'out', p.valor ?? ''); traza.push('Página de inicio: ' + p.valor) }
    else traza.push('Nota: ' + (p.texto ?? ''))
  })
  correr(f.pasos); hondo--
}
// Flujo que el agente de IA puede lanzar (send_flow). Devuelve false si no hay uno publicado.
const flujoIA = (c: Contacto, clave: string) => { const f = E.flujos.find((x) => vivo(x) && x.disparador.tipo === 'ia' && x.disparador.valor === clave); if (f) ejecutar(c, f); return !!f }

// Cómo contesta el agente: una pregunta por mensaje, sin precio hasta tener fechas, cierre con opción por defecto.
function agente(c: Contacto, t: string) {
  const x = t.toLowerCase().replace(/\b[a-z]{2}\d{2}\b/g, ' '), K = E.config, noche = Number(K.precio) || 380000
  const hola = `¡Hola! Soy ${K.asesor}, de ${K.hotel}. ¿Para qué fechas te gustaría hospedarte?`
  if (/asesor|humano|persona real|supervisor/.test(x)) {
    if (flujoIA(c, 'supervisor')) return
    etiquetar(c, 'Solicita asesor'); c.bot_activo = 0
    accion(c, 'etiqueta «Solicita asesor» · bot en pausa · aviso a recepción')
    return msg(c, 'out', 'Claro, ya le aviso a una persona del equipo para que continúe contigo por aquí.')
  }
  if (/c[oó]mo (se )?pag|medios? de pago|transferencia|nequi|tarjeta/.test(x) && flujoIA(c, 'pagos')) return
  if (/foto|im[aá]gen/.test(x)) { accion(c, 'enviar flujo «Fotos de habitaciones»'); return msg(c, 'out', 'Te comparto las fotos de la suite. ¿Para qué fechas la estás pensando?') }
  if (c.paso >= 2 && c.paso <= 3 && /caro|no gracias|lo pienso|pensar|despu[eé]s|no me interesa/.test(x)) {
    c.etapa = 'perdido'; c.paso = 9; etiquetar(c, 'Cliente no interesado')
    accion(c, 'etiqueta «Cliente no interesado» · CRM → Sin concretar · seguimiento con 5 % programado')
    return msg(c, 'out', 'Entiendo, sin problema. Te dejo la opción guardada por si cambias de idea.')
  }
  if (c.paso <= 1) {
    if (!/\d/.test(x)) { c.paso = 1; return msg(c, 'out', c.etiquetas.includes('saludado') ? 'Con gusto te doy el valor exacto. ¿Para qué fechas sería?' : (etiquetar(c, 'saludado'), hola)) }
    c.campos.fechas = t.slice(0, 60); c.paso = 2
    accion(c, 'guardar fechas · consultar disponibilidad')
    return msg(c, 'out', 'Tengo disponibilidad para esas fechas. ¿Cuántas personas serían?')
  }
  if (c.paso === 2) {
    const n = Number((x.match(/\d+/) ?? ['2'])[0]) || 2
    c.campos.personas = String(n); c.total = noche * Math.max(1, Math.ceil(n / 2)) * 2; c.etapa = 'cotizado'; c.paso = 3
    accion(c, 'guardar personas · CRM → Cotizado')
    return msg(c, 'out', `Para ${n} ${n === 1 ? 'persona' : 'personas'} te recomiendo la *Suite con balcón*: ${pesos(c.total)} en total, con desayuno. ¿La reservo ahora o prefieres ver otra opción?`)
  }
  if (c.paso === 3) { c.paso = 4; return msg(c, 'out', 'Perfecto. ¿Me regalas tu nombre completo y tu correo para la reserva?') }
  if (c.paso === 4) {
    c.campos.datos = t.slice(0, 80); c.paso = 5; accion(c, 'guardar nombre y correo')
    return msg(c, 'out', `*Resumen de tu reserva*\nFechas: ${c.campos.fechas}\nPersonas: ${c.campos.personas}\nSuite con balcón · ${pesos(c.total)}\n\n¿Confirmas que tus datos son correctos?`)
  }
  if (c.paso === 5) {
    c.paso = 6
    if (flujoIA(c, 'link_pago')) return
    c.etapa = 'pago_pendiente'; etiquetar(c, 'Link de pago enviado')
    accion(c, 'enviar flujo «Link de pago» · etiqueta «Link de pago enviado» · CRM → Link de pago enviado')
    return msg(c, 'out', 'Listo. Aquí tienes tu link de pago seguro: (link del PMS). Tu reserva queda confirmada al recibir el pago.')
  }
  return msg(c, 'out', c.etapa === 'confirmada' ? 'Tu reserva está confirmada. ¿Te ayudo con algo más?' : 'Quedo atenta. Cuando hagas el pago te confirmo de inmediato.')
}

// Modo sin IA: chatbot de menú con números. Cuando el cliente elige reservar, sigue el mismo camino guiado.
function chatbot(c: Contacto, t: string) {
  const x = t.trim().toLowerCase(), K = E.config
  const menu = `Hola, soy el asistente de ${K.hotel}. Escribe el número de lo que necesitas:\n1. Reservar\n2. Precios\n3. Fotos\n4. Horarios de entrada y salida\n5. Hablar con una persona`
  if (c.paso >= 1 && c.paso <= 6) return agente(c, t)
  if (x === '1' || /reserv/.test(x)) { c.paso = 1; etiquetar(c, 'saludado'); return msg(c, 'out', '¿Para qué fechas sería? Por ejemplo: del 10 al 12 de enero.') }
  if (x === '2' || /precio|vale|cu[aá]nto/.test(x)) return msg(c, 'out', `La noche está desde ${pesos(Number(K.precio) || 380000)} para 2 personas, con desayuno.\nEscribe 1 para reservar.`)
  if (x === '3' || /foto/.test(x)) { accion(c, 'enviar flujo «Fotos de habitaciones»'); return msg(c, 'out', 'Te comparto las fotos. Escribe 1 para reservar.') }
  if (x === '4' || /hora|check/.test(x)) return msg(c, 'out', `Entrada: ${K.check_in}\nSalida: ${K.check_out}\nEscribe 1 para reservar.`)
  if (x === '5' || /asesor|humano|persona/.test(x)) return agente(c, 'asesor')
  return msg(c, 'out', menu)
}

function resumen() {
  const C = E.contactos, hoy = Date.now()
  const t = (f: string) => new Date(f.replace(' ', 'T') + 'Z').getTime()
  const por = (et: EtapaId) => C.filter((c) => c.etapa === et)
  const conf = por('confirmada'), pend = por('pago_pendiente')
  const dias = Array.from({ length: 7 }, (_, i) => new Date(hoy - (6 - i) * 864e5).toISOString().slice(0, 10))
  const codigos = [...E.anuncios.map((a) => a.codigo), null]
  return {
    contactos: C.length, nuevos: C.filter((c) => hoy - t(c.creado) < 7 * 864e5).length, activos: C.filter((c) => hoy - t(c.ultimo_msg) < 864e5).length,
    mensajes_in: E.mensajes.filter((m) => m.direccion === 'in').length, mensajes_out: E.mensajes.filter((m) => m.direccion === 'out' && m.origen !== 'accion').length,
    confirmadas: conf.length, pendientes: pend.length, ventas: conf.reduce((s, c) => s + c.total, 0), por_cobrar: pend.reduce((s, c) => s + c.total, 0),
    embudo: ETAPAS.map((e) => ({ ...e, cuantos: por(e.id).length })),
    por_dia: dias.map((d) => ({ dia: d, contactos: C.filter((c) => c.creado.slice(0, 10) === d).length, reservas: conf.filter((c) => c.ultimo_msg.slice(0, 10) === d).length })),
    por_anuncio: codigos.map((cod) => {
      const a = E.anuncios.find((z) => z.codigo === cod), g = C.filter((c) => c.anuncio === cod), r = g.filter((c) => c.etapa === 'confirmada')
      return { codigo: cod ?? 'Sin anuncio', nombre: a?.nombre ?? 'Perfil, recomendados y otros', gasto: a?.gasto ?? 0, contactos: g.length, reservas: r.length, ventas: r.reduce((s, c) => s + c.total, 0) }
    }),
  }
}

const tarjeta = (c: Contacto) => ({ id: c.id, nombre: c.nombre ?? '+' + c.telefono, etapa: c.etapa, total: c.total, anuncio: c.anuncio, fechas: c.campos.checkin_date ? `${c.campos.checkin_date} → ${c.campos.checkout_date}` : c.campos.fechas ?? '', personas: c.campos.personas ?? '', ultimo_msg: c.ultimo_msg, bot_activo: c.bot_activo })
const ultimo = (id: number) => { const m = E.mensajes.filter((x) => x.contacto_id === id && x.origen !== 'accion'); return m[m.length - 1]?.texto ?? null }
const fila = (c: Contacto) => ({ ...c, etiquetas: c.etiquetas.join('|') || null, ultimo: ultimo(c.id) })

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function get<T = any>(_marca: string, ruta: string): Promise<T> {
  const [r, qs] = ruta.split('?'), q = new URLSearchParams(qs ?? ''), id = Number(q.get('id'))
  const sal = (v: unknown) => JSON.parse(JSON.stringify(v)) as T
  if (r === 'estado') return sal({ numero: E.config.numero ?? '' })
  if (r === 'config') return sal(E.config)
  if (r === 'flujos') return sal({ flujos: E.flujos, carpetas: E.carpetas })
  if (r === 'flujo') return sal(E.flujos.find((f) => f.id === q.get('id')) ?? null)
  if (r === 'avisos') return sal(E.avisos)
  if (r === 'chats') return sal([...E.contactos].sort((a, b) => (a.ultimo_msg < b.ultimo_msg ? 1 : -1)).map(fila))
  if (r === 'contactos') { const b = (q.get('q') ?? '').toLowerCase(); return sal(E.contactos.filter((c) => !b || (c.nombre ?? '').toLowerCase().includes(b) || c.telefono.includes(b)).map(fila)) }
  if (r === 'mensajes') return sal(E.mensajes.filter((m) => m.contacto_id === id))
  if (r === 'contacto') { const c = de(id); return sal({ campos: Object.entries(c.campos).map(([clave, valor]) => ({ clave, valor })), etiquetas: c.etiquetas.filter((e) => e !== 'saludado'), etapa: ETAPAS.find((e) => e.id === c.etapa)?.n }) }
  if (r === 'campos') return sal(E.campos_def)
  if (r === 'etiquetas') { const n: Record<string, number> = {}; E.contactos.forEach((c) => c.etiquetas.forEach((e) => { if (e !== 'saludado') n[e] = (n[e] ?? 0) + 1 })); return sal(Object.entries(n).map(([nombre, k]) => ({ nombre, n: k })).sort((a, b) => b.n - a.n)) }
  if (r === 'campanas') return sal(E.campanas)
  if (r === 'resumen') return sal(resumen())
  if (r === 'crm') return sal(E.contactos.map(tarjeta))
  return sal(null)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function post(_marca: string, r: string, b: any): Promise<any> {
  let sal: unknown = { ok: true }
  if (r === 'simular') {
    const tel = String(b.telefono).replace(/\D/g, '') || '573000000099'
    let c = E.contactos.find((x) => x.telefono === tel)
    if (!c) {
      const cod = String(b.texto).toUpperCase().match(/\b[A-Z]{2}\d{2}\b/)?.[0] ?? null
      c = { id: Math.max(0, ...E.contactos.map((x) => x.id)) + 1, telefono: tel, canal: b.canal ?? 'whatsapp', nombre: b.nombre ?? null, bot_activo: 1, optin: 1, anuncio: cod, creado: sql(new Date()), ultimo_msg: sql(new Date()), etiquetas: [], campos: cod ? { anuncio_facebook: cod } : {}, etapa: 'nuevo', total: 0, paso: 0 }
      E.contactos.push(c)
    }
    const nuevo = !E.mensajes.some((m) => m.contacto_id === c!.id)
    msg(c, 'in', String(b.texto)); enVivo = true; traza = []
    const txt = String(b.texto).toLowerCase()
    const porPalabra = E.flujos.filter((f) => vivo(f) && f.disparador.tipo === 'palabra' && f.disparador.valor && (f.disparador.valor ?? '').split(',').some((k) => k.trim() && txt.includes(k.trim().toLowerCase())))
    if (nuevo) E.flujos.filter((f) => vivo(f) && f.disparador.tipo === 'primer_mensaje').forEach((f) => ejecutar(c!, f))
    if (porPalabra.length) porPalabra.forEach((f) => ejecutar(c!, f))
    else if (c.bot_activo) { await new Promise((ok) => setTimeout(ok, 700)); (E.config.modo === 'menu' ? chatbot : agente)(c, String(b.texto)) }
    sal = { id: c.id }
  } else if (r === 'responder') { const c = de(Number(b.id)); c.bot_activo = 0; msg(c, 'out', String(b.texto), 'humano') }
  else if (r === 'bot') de(Number(b.id)).bot_activo = b.activo ? 1 : 0
  else if (r === 'etiquetar') etiquetar(de(Number(b.id)), String(b.nombre).slice(0, 40))
  else if (r === 'quitar-etiqueta') { const c = de(Number(b.id)); c.etiquetas = c.etiquetas.filter((e) => e !== b.nombre) }
  else if (r === 'campo-def') { if (!E.campos_def.some((x) => x.clave === b.clave)) E.campos_def.push({ clave: String(b.clave).slice(0, 40), tipo: 'texto', alcance: 'cliente' }) }
  else if (r === 'etapa') {
    const c = de(Number(b.id)), a = b.etapa as EtapaId; c.etapa = a
    enVivo = true; traza = []
    const ev = E.flujos.filter((f) => vivo(f) && f.disparador.tipo === 'evento' && f.disparador.valor === 'Pago exitoso')
    if (a === 'confirmada' && ev.length) { etiquetar(c, 'Reserva confirmada'); if (!c.total) c.total = 760000; ev.forEach((f) => ejecutar(c, f)); c.etapa = 'confirmada' }
    else if (a === 'confirmada') { etiquetar(c, 'Reserva confirmada'); c.campos.estado_pago = 'Pagado'; if (!c.total) c.total = 760000; accion(c, 'pago recibido · etiqueta «Reserva confirmada» · aviso al administrador · copiar a la hoja de cálculo'); msg(c, 'out', 'Recibimos tu pago. ¡Tu reserva está confirmada!') }
    else c.etiquetas = c.etiquetas.filter((e) => e !== 'Reserva confirmada')
  } else if (r === 'flujo-guardar') {
    const f = b.flujo as Flujo, i = E.flujos.findIndex((x) => x.id === f.id); f.modificado = sql(new Date()).slice(0, 10)
    if (i >= 0) E.flujos[i] = f; else E.flujos.unshift(f)
    if (!E.carpetas.includes(f.carpeta)) E.carpetas.push(f.carpeta)
  } else if (r === 'flujo-crear') {
    const f: Flujo = { id: 'f_' + nid(), nombre: String(b.nombre || 'Flujo sin nombre').slice(0, 80), carpeta: b.carpeta || 'Raíz', momento: 'equipo', disparador: { tipo: 'manual' }, activo: true, publicado: false, pasos: [], modificado: sql(new Date()).slice(0, 10) }
    E.flujos.unshift(f); if (!E.carpetas.includes(f.carpeta)) E.carpetas.push(f.carpeta); sal = f
  } else if (r === 'flujo-duplicar') {
    const o = E.flujos.find((x) => x.id === b.id)!, f: Flujo = JSON.parse(JSON.stringify(o)); f.id = 'f_' + nid(); f.nombre = o.nombre + ' (copia)'; f.publicado = false
    E.flujos.splice(E.flujos.indexOf(o) + 1, 0, f); sal = f
  } else if (r === 'flujo-estado') { const f = E.flujos.find((x) => x.id === b.id)!; Object.assign(f, b.cambio) }
  else if (r === 'flujo-borrar') { const f = E.flujos.find((x) => x.id === b.id)!; if (f.borrado) E.flujos = E.flujos.filter((x) => x !== f); else f.borrado = true }
  else if (r === 'carpeta-crear') { const n = String(b.nombre).trim().slice(0, 40); if (n && !E.carpetas.includes(n)) E.carpetas.push(n) }
  else if (r === 'flujo-probar') {
    const tel = String(b.telefono).replace(/\D/g, '') || '573000000097'
    let c = E.contactos.find((x) => x.telefono === tel)
    if (!c) { c = { id: Math.max(0, ...E.contactos.map((x) => x.id)) + 1, telefono: tel, canal: 'whatsapp', nombre: 'Cliente de prueba ' + tel.slice(-2), bot_activo: 1, optin: 1, anuncio: null, creado: sql(new Date()), ultimo_msg: sql(new Date()), etiquetas: [], campos: {}, etapa: 'nuevo', total: 0, paso: 0 }; E.contactos.push(c) }
    enVivo = true; traza = []; ejecutar(c, b.flujo as Flujo)
    sal = { id: c.id, nombre: c.nombre, traza, etiquetas: c.etiquetas.filter((e) => e !== 'saludado'), etapa: ETAPAS.find((e) => e.id === c!.etapa)?.n, bot: c.bot_activo }
  } else if (r === 'campana') {
    const dest = E.contactos.filter((c) => c.etiquetas.includes(b.etiqueta))
    E.campanas.unshift({ id: E.campanas.length + 1, nombre: b.nombre, plantilla: b.plantilla, estado: 'borrador', destinos: dest.filter((c) => c.optin).length, creada: sql(new Date()) })
    sal = { destinos: dest.filter((c) => c.optin).length, sin_permiso: dest.filter((c) => !c.optin).length }
  } else if (r === 'importar') {
    const filas = String(b.csv ?? '').split(/\r?\n/).slice(1).map((l) => l.split(',')).filter((f) => f[0]?.trim()); let n = 0
    filas.forEach((f) => { const tel = (f[1] ?? '').replace(/\D/g, ''); if (!tel || E.contactos.some((c) => c.telefono === tel)) return; n++; E.contactos.push({ id: Math.max(0, ...E.contactos.map((x) => x.id)) + 1, telefono: tel, canal: 'whatsapp', nombre: f[0].trim(), bot_activo: 1, optin: b.optin ? 1 : 0, anuncio: null, creado: sql(new Date()), ultimo_msg: sql(new Date()), etiquetas: [], campos: {}, etapa: 'nuevo', total: 0, paso: 0 }) })
    sal = { importados: n, saltados: filas.length - n }
  } else if (r === 'anuncio') E.anuncios.push({ codigo: String(b.codigo).toUpperCase(), nombre: String(b.nombre ?? ''), gasto: 0 })
  else if (r === 'config') Object.assign(E.config, b)
  guardar()
  return sal
}
