import { useCallback, useEffect, useRef, useState } from 'react'
import { get, post } from './motor'

// Pantallas del bot. Todas leen y escriben por get()/post() de ./motor (ver API.md):
// para conectarlo a un servidor real solo se cambia ese archivo.

export type FlujoDef = { id: string; nombre: string; cuando: string; mensajes: string[]; equipo?: string; estado: string; nota?: string }
const hora = (f: string) => { const d = new Date(f.replace(' ', 'T') + 'Z'); return d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) }

export function Logo({ chico }: { chico?: boolean }) {
  return <span className={`lc-logo ${chico ? 'chico' : ''}`}><img className="lb-logo" src="./logo-lobby.png" alt="" /><b>Lobby bot</b></span>
}

// ── Flujos de trabajo: lista con carpetas ───────────────────
export function Flujos({ marca, nombre, flujos, abrir }: { marca: string; nombre: string; flujos: FlujoDef[]; abrir: (f: FlujoDef) => void }) {
  const [sub, setSub] = useState<'flujos' | 'etiquetas' | 'campos' | 'errores'>('flujos')
  const [carpeta, setCarpeta] = useState(false)
  const [on, setOn] = useState<Record<string, boolean>>({})
  const [tags, setTags] = useState<{ nombre: string; n: number }[]>([])
  useEffect(() => { get<typeof tags>(marca, 'etiquetas').then(setTags).catch(() => {}) }, [marca])
  return (
    <div className="lf">
      <div className="lf-tabs">
        <button className={sub === 'etiquetas' ? 'on' : ''} onClick={() => setSub(sub === 'etiquetas' ? 'flujos' : 'etiquetas')}>Etiquetas</button>
        <button className={sub === 'campos' ? 'on' : ''} onClick={() => setSub(sub === 'campos' ? 'flujos' : 'campos')}>Campos Personalizados</button>
        <button className={sub === 'errores' ? 'on' : ''} onClick={() => setSub(sub === 'errores' ? 'flujos' : 'errores')}>Registro de errores</button>
      </div>
      {sub === 'etiquetas' && <div className="lf-caja"><h2>Etiquetas</h2><div className="lc-chips">{tags.map((t) => <span key={t.nombre}>{t.nombre} · {t.n}</span>)}{!tags.length && <p className="lc-mute">Sin etiquetas todavía.</p>}</div></div>}
      {sub === 'campos' && <div className="lf-caja"><Campos marca={marca} /></div>}
      {sub === 'errores' && <div className="lf-caja"><h2>Registro de errores</h2><p className="lc-mute">Ningún dato disponible en esta tabla</p></div>}
      {sub === 'flujos' && (
        <div className="lf-caja">
          <div className="lf-tit"><h2>Flujos</h2><button className="lc-morado">Crear Nuevo</button></div>
          {!carpeta ? (
            <div className="lf-carpetas">
              <div><i className="fa-solid fa-folder-minus" />Papelera</div>
              <div onClick={() => setCarpeta(true)} className="clic"><i className="fa-regular fa-folder" />{nombre}</div>
              <div className="nueva"><i className="fa-solid fa-folder-plus" />Nueva Carpeta</div>
            </div>
          ) : (
            <>
              <div className="lf-mig"><a onClick={() => setCarpeta(false)}>Flujos</a> <span>/</span> <em>{nombre}</em></div>
              <div className="lf-carpetas"><div className="nueva"><i className="fa-solid fa-folder-plus" />Nueva Carpeta</div></div>
            </>
          )}
          <div className="lf-buscar"><i className="fa-solid fa-magnifying-glass" /></div>
          <table className="lf-tabla">
            <thead><tr><th><span className="lf-chk" /></th><th>Nombre</th><th>Estado</th><th>Bandeja de Entrada <i className="fa-solid fa-circle-info" /></th><th>Modificado</th><th /></tr></thead>
            <tbody>
              {!carpeta && <tr><td colSpan={6} className="vacio">Ningún dato disponible en esta tabla</td></tr>}
              {carpeta && flujos.map((f) => (
                <tr key={f.id}>
                  <td><span className="lf-chk" /></td>
                  <td className="nom" onClick={() => abrir(f)}><i className="pto" />{f.nombre}</td>
                  <td><Tog v={on[f.id] ?? f.estado !== 'pausado'} c={(v) => setOn({ ...on, [f.id]: v })} /></td>
                  <td><Tog v={on['b' + f.id] ?? true} c={(v) => setOn({ ...on, ['b' + f.id]: v })} /></td>
                  <td>2026-12-18</td>
                  <td className="mas"><i className="fa-solid fa-ellipsis-vertical" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
const Tog = ({ v, c }: { v: boolean; c: (v: boolean) => void }) => <button className={`lf-tog ${v ? 'on' : ''}`} onClick={() => c(!v)}><i /></button>

// ── Editor de flujo: lienzo con pasos ──────────────────────
const PASOS: [string, string][] = [
  ['fa-regular fa-comment', 'Enviar mensaje'], ['fa-solid fa-arrow-up-right-from-square', 'Iniciar Flujo'], ['fa-solid fa-bolt', 'Acciones'],
  ['fa-solid fa-filter', 'Condición'], ['fa-regular fa-clock', 'Esperar'], ['fa-solid fa-hourglass-half', 'Seguimiento'],
  ['fa-regular fa-envelope', 'Enviar Correo electrónico'], ['fa-solid fa-shuffle', 'Dividir Tráfico'], ['fa-regular fa-window-maximize', 'Página de inicio'], ['fa-solid fa-circle-info', 'Añadir Notas'],
]
export function Editor({ flujo, salir }: { flujo: FlujoDef; salir: () => void }) {
  const [menu, setMenu] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [msgs, setMsgs] = useState(flujo.mensajes)
  const [pasos, setPasos] = useState<string[]>([])
  return (
    <div className="le">
      <div className="le-top">
        <Logo chico />
        <button className="le-vol" onClick={salir}><i className="fa-solid fa-chevron-left" /> Volver</button>
        <span className="le-ur"><i className="fa-solid fa-rotate-left" /><i className="fa-solid fa-rotate-right" /></span>
        <button className="lc-morado" title="Aquí es simulado: se guarda solo al editar el bot">Publicar</button>
        <button className="le-mas"><i className="fa-solid fa-ellipsis" /></button>
      </div>
      <div className="le-lienzo">
        <div className="le-cont" style={{ transform: `scale(${zoom})` }}>
          <div className="le-ini"><i className="fa-solid fa-circle-play" />Paso Inicial</div>
          <div className="le-paso">
            <div className="le-cab"><i className="fa-solid fa-hexagon-nodes" /><span>Enviar mensaje</span></div>
            {msgs.map((m, i) => <div className="le-burb" key={i} contentEditable suppressContentEditableWarning onBlur={(e) => setMsgs(msgs.map((x, j) => (j === i ? e.currentTarget.innerText : x)))}>{m}</div>)}
            {flujo.equipo && <div className="le-pipe"><b><i className="fa-solid fa-table-columns" />Pipelines</b><span>Agregar contacto al pipeline</span></div>}
            <div className="le-cont2">Continuar <i /></div>
          </div>
          {pasos.map((p, i) => <div className="le-paso chico" key={i}><div className="le-cab"><span>{p}</span></div></div>)}
        </div>
        <div className="le-barra">
          <button className="ojo"><i className="fa-regular fa-eye" /></button>
          <button onClick={() => setZoom(Math.min(1.6, zoom + 0.15))}><i className="fa-solid fa-magnifying-glass-plus" /></button>
          <button onClick={() => setZoom(Math.max(0.5, zoom - 0.15))}><i className="fa-solid fa-magnifying-glass-minus" /></button>
          <button><i className="fa-solid fa-wand-magic-sparkles" /></button>
          <button className="mas" onClick={() => setMenu(!menu)}><i className="fa-solid fa-circle-plus" /></button>
          {menu && <div className="le-menu">{PASOS.map(([ic, n]) => <button key={n} onClick={() => { setPasos([...pasos, n]); setMenu(false) }}><i className={ic} />{n}</button>)}</div>}
        </div>
      </div>
    </div>
  )
}

// ── Inbox: 3 columnas ───────────────────────────────────────────
type Chat = { id: number; telefono: string; canal?: string; nombre: string | null; bot_activo: number; anuncio: string | null; ultimo: string | null; ultimo_msg: string; etiquetas: string | null }
type Msg = { direccion: 'in' | 'out'; texto: string; origen: string | null; estado: string | null; fecha: string }
export function Inbox({ marca }: { marca: string }) {
  const [chats, setChats] = useState<Chat[]>([])
  const [modo, setModo] = useState<'humano' | 'bot'>('bot')
  const [sel, setSel] = useState<Chat | null>(null)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [det, setDet] = useState<{ campos: { clave: string; valor: string }[]; etiquetas: string[]; etapa?: string }>({ campos: [], etiquetas: [] })
  const [texto, setTexto] = useState('')
  const [simTel, setSimTel] = useState('573000000099')
  const [simTxt, setSimTxt] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const fin = useRef<HTMLDivElement>(null)

  const cargar = useCallback(async () => {
    setChats(await get<Chat[]>(marca, 'chats'))
    if (sel) {
      setMsgs(await get<Msg[]>(marca, `mensajes?id=${sel.id}`))
      setDet(await get(marca, `contacto?id=${sel.id}`))
    }
  }, [marca, sel])
  useEffect(() => { cargar().catch(() => {}); const t = setInterval(() => cargar().catch(() => {}), 4000); return () => clearInterval(t) }, [cargar])
  useEffect(() => { fin.current?.scrollIntoView({ block: 'end' }) }, [msgs])

  const lista = chats.filter((c) => (modo === 'bot' ? c.bot_activo : !c.bot_activo))
  const enviar = async () => { if (!sel || !texto.trim()) return; await post(marca, 'responder', { id: sel.id, texto }); setTexto(''); setSel({ ...sel, bot_activo: 0 }); cargar() }
  const [simCanal, setSimCanal] = useState('whatsapp')
  const simular = async () => {
    if (!simTxt.trim() || ocupado) return
    setOcupado(true)
    const t = simTxt; setSimTxt(''); await post(marca, 'simular', { telefono: simTel, canal: simCanal, nombre: 'Cliente de prueba ' + simTel.slice(-2), texto: t })
    setSimTxt(''); setOcupado(false); const ch = await get<Chat[]>(marca, 'chats'); const mio = ch.find((c) => c.telefono === simTel.replace(/\D/g, '')); if (mio) { setModo(mio.bot_activo ? 'bot' : 'humano'); setSel(mio) }
  }
  const apagar = async () => { if (!sel) return; await post(marca, 'bot', { id: sel.id, activo: !sel.bot_activo }); setSel({ ...sel, bot_activo: sel.bot_activo ? 0 : 1 }); cargar() }

  return (
    <div className={`lc-inbox ${sel ? "con-chat" : ""}`}>
      <section className="lc-col1">
        <div className="lc-fila1">
          <div className="lc-seg"><button className={modo === 'humano' ? 'on' : ''} onClick={() => setModo('humano')}>Humano</button><button className={modo === 'bot' ? 'on' : ''} onClick={() => setModo('bot')}>Bot</button></div>
          <i className="fa-solid fa-magnifying-glass" /><i className="fa-solid fa-user-plus" /><i className="fa-solid fa-filter" />
        </div>
        <div className="lc-chats">
          {lista.length === 0 && <p className="lc-mute" style={{ padding: 14 }}>Sin conversaciones aquí.</p>}
          {lista.map((c) => (
            <button key={c.id} className={sel?.id === c.id ? 'on' : ''} onClick={() => setSel(c)}>
              <span className="av"><i className="fa-solid fa-user" /><em className={c.canal ?? "whatsapp"}><i className={`fa-brands fa-${c.canal === "instagram" ? "instagram" : c.canal === "messenger" ? "facebook-messenger" : "whatsapp"}`} /></em></span>
              <div><b>{c.nombre ?? c.telefono}</b><small>{c.ultimo?.slice(0, 40)}</small></div>
              <time>{hora(c.ultimo_msg)}</time>
            </button>
          ))}
        </div>
        <div className="lc-sim">
          <small>Probar como cliente (simulado)</small>
          <select value={simCanal} onChange={(e) => setSimCanal(e.target.value)}><option value="whatsapp">WhatsApp</option><option value="instagram">Instagram</option></select>
          <input value={simTel} onChange={(e) => setSimTel(e.target.value)} placeholder="Teléfono" />
          <input value={simTxt} onChange={(e) => setSimTxt(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && simular()} placeholder={ocupado ? 'El bot está escribiendo…' : 'Escribe aquí como si fueras el cliente y Enter'} />
        </div>
        <button className="lc-notif">Habilitar Notificaciones</button>
      </section>
      <section className="lc-col2">
        {!sel ? <p className="lc-mute" style={{ padding: 20 }}>Elige una conversación.</p> : (
          <>
            <div className="lc-cab"><button className="lb-volver" onClick={() => setSel(null)} aria-label="Volver a la lista"><i className="fa-solid fa-chevron-left" /></button><div><b>{sel.nombre ?? sel.telefono}</b><small>Asignar Conversación <i className="fa-solid fa-chevron-down" /></small></div><i className="fa-regular fa-star" /><i className="fa-solid fa-ellipsis-vertical" /></div>
            <div className={`lc-botbar ${sel.bot_activo ? '' : 'humano'}`} onClick={apagar} title="Clic para cambiar"><i className="fa-solid fa-robot" /> {sel.bot_activo ? 'El bot está activo' : 'Atiende un humano · bot en pausa'}</div>
            <div className="lc-msgs">
              {msgs.map((m, i) => <div key={i} className={`lc-m ${m.origen === "accion" ? "nota" : m.direccion}`}><div>{m.texto}</div></div>)}
              <div ref={fin} />
            </div>
            <div className="lc-escribir">
              <input value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && enviar()} placeholder="Mensaje..." />
              <div className="lc-ico"><i className="fa-brands fa-whatsapp" /><span /><i className="fa-solid fa-bars" /><i className="fa-solid fa-wand-magic-sparkles" /><i className="fa-solid fa-microphone" /><i className="fa-solid fa-paperclip" /><button onClick={enviar}>Enviar</button></div>
            </div>
          </>
        )}
      </section>
      <section className="lc-col3">
        {sel && (
          <>
            <div className="lc-perfil"><span className="av grande"><i className="fa-solid fa-user" /></span><b>{sel.nombre ?? '—'}</b><small>+{sel.telefono}</small></div>
            <dl>
              <dt>ID de Cont...</dt><dd>{sel.id}</dd>
              <dt>Número de...</dt><dd>+{sel.telefono}</dd>
              <dt>Hora Local</dt><dd>{new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</dd>
              <dt>Anuncio</dt><dd>{sel.anuncio ?? '---- Editar ----'}</dd>
              <dt>Idioma</dt><dd>Español</dd>
              {det.campos.map((c) => <><dt key={c.clave}>{c.clave.replace(/_/g, ' ')}</dt><dd key={c.clave + 'v'}>{c.valor}</dd></>)}
            </dl>
            <div className="lc-verde"><i className="fa-solid fa-circle-plus" /> Añadir Nuevo</div>
            <h4>Etiquetas ({det.etiquetas.length})</h4>
            <input className="lb-tag" placeholder="Añadir etiqueta y Enter" onKeyDown={async (e) => { const v = e.currentTarget.value.trim(); if (e.key === 'Enter' && v) { e.currentTarget.value = ''; await post(marca, 'etiquetar', { id: sel.id, nombre: v }); cargar() } }} />
            <div className="lc-chips">{det.etiquetas.map((e) => <span key={e}>{e}<button onClick={async () => { await post(marca, 'quitar-etiqueta', { id: sel.id, nombre: e }); cargar() }}>×</button></span>)}</div>
            <h4>Pipelines</h4><p className="lb-etapa">{det.etapa}</p>
          </>
        )}
      </section>
    </div>
  )
}

// ── Contactos ────────────────────────────────────────────────────────────────
type Contacto = { id: number; telefono: string; nombre: string | null; optin: number; bot_activo: number; etiquetas: string | null; creado?: string; ultimo_msg?: string }
const hace = (f?: string) => {
  if (!f) return '—'
  const m = Math.max(1, Math.round((Date.now() - new Date(f.replace(' ', 'T') + 'Z').getTime()) / 60000))
  if (m < 60) return `hace ${m} minutos`
  if (m < 1440) return `hace ${Math.round(m / 60)} horas`
  return `hace ${Math.round(m / 1440)} días`
}
export function Contactos({ marca }: { marca: string }) {
  const [lista, setLista] = useState<Contacto[]>([])
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')
  const [permiso, setPermiso] = useState(false)
  const [acc, setAcc] = useState(false)
  const cargar = useCallback(() => { get<Contacto[]>(marca, `contactos?q=${encodeURIComponent(q)}`).then(setLista) }, [marca, q])
  useEffect(cargar, [cargar])
  const importar = async (f: File | undefined) => {
    if (!f) return
    const r = await post(marca, 'importar', { csv: await f.text(), optin: permiso, fuente: `csv ${f.name}` })
    setMsg(`Importados ${r.importados}${r.saltados ? ` · saltados ${r.saltados}` : ''}`)
    cargar()
  }
  return (
    <div className="ct">
      <div className="lf-tit"><h2>Contactos</h2>
        <label className="lc-morado">Añadir Nuevo<input type="file" accept=".csv" hidden onChange={(e) => importar(e.target.files?.[0])} /></label></div>
      <label className="lc-check"><input type="checkbox" checked={permiso} onChange={(e) => setPermiso(e.target.checked)} /> Los que importe ya dieron permiso de recibir mensajes (reservaron / me escribieron)</label>
      {msg && <p className="lc-ok">{msg}</p>}
      <div className="ct-barra">
        <div className="ct-buscar"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" /><i className="fa-solid fa-magnifying-glass" /></div>
        <span className="ct-filtro"><i className="fa-solid fa-filter" /> Filtro</span>
        <span className="ct-acc" onClick={() => setAcc(!acc)}><i className="fa-solid fa-bars" /> Acciones</span>
      </div>
      <small className="ct-sel">0 seleccionados de {lista.length}</small>
      <table className="lf-tabla ct-tabla">
        <thead><tr><th><span className="lf-chk" /></th><th /><th>Nombre</th><th>Origen</th><th>Asignada a</th><th>Última Vez Visto</th><th>Fecha</th></tr></thead>
        <tbody>{lista.map((c) => (
          <tr key={c.id}>
            <td><span className="lf-chk" /></td>
            <td><span className="av gr"><i className="fa-solid fa-user" /><em><i className="fa-brands fa-whatsapp" /></em></span></td>
            <td>{c.nombre ?? '+' + c.telefono}</td><td>Directo</td>
            <td><span className="ct-asig">Sin asignar <i className="fa-solid fa-chevron-down" /></span></td>
            <td>{hace(c.ultimo_msg)}</td><td>{hace(c.creado)}</td>
          </tr>))}
        </tbody>
      </table>
      {!lista.length && <p className="lc-mute" style={{ textAlign: 'center' }}>Sin contactos todavía. Importa un CSV con "Añadir Nuevo".</p>}
    </div>
  )
}

// ── Campos personalizados ────────────────────────────────────────────────────
export function Campos({ marca }: { marca: string }) {
  const [l, setL] = useState<{ clave: string; tipo: string; alcance: string }[]>([])
  const [n, setN] = useState('')
  const cargar = useCallback(() => { get<typeof l>(marca, 'campos').then(setL) }, [marca])
  useEffect(cargar, [cargar])
  return (
    <div className="lc-panel">
      <div className="lc-titulo"><h2>Campos Personalizados</h2></div>
      <div className="lc-add"><input value={n} onChange={(e) => setN(e.target.value)} placeholder="Nuevo campo (ej. habitacion)" /><button disabled={!n.trim()} onClick={async () => { await post(marca, 'campo-def', { clave: n.trim().toLowerCase().replace(/\s+/g, '_') }); setN(''); cargar() }}>Crear</button></div>
      <table className="lc-tabla"><thead><tr><th>Campo</th><th>Tipo</th><th>Alcance</th></tr></thead>
        <tbody>{l.map((c) => <tr key={c.clave}><td>{c.clave}</td><td>{c.tipo}</td><td>{c.alcance}</td></tr>)}</tbody></table>
      {!l.length && <p className="lc-mute">Los campos aparecen cuando el bot o tú guardan un dato (habitación, nombre, anuncio…).</p>}
    </div>
  )
}

// ── Mensajes masivos ─────────────────────────────────────────────────────────
type Campana = { id: number; nombre: string; plantilla: string; estado: string; destinos: number; creada: string }
export function Masivos({ marca }: { marca: string }) {
  const [lista, setLista] = useState<Campana[]>([])
  const [tags, setTags] = useState<{ nombre: string; n: number }[]>([])
  const [nuevo, setNuevo] = useState(false)
  const [nombre, setNombre] = useState('')
  const [plantilla, setPlantilla] = useState('')
  const [etiqueta, setEtiqueta] = useState('')
  const [res, setRes] = useState('')
  const cargar = useCallback(() => { get<Campana[]>(marca, 'campanas').then(setLista); get<typeof tags>(marca, 'etiquetas').then(setTags) }, [marca])
  useEffect(cargar, [cargar])
  return (
    <div>
      <div className="lc-panel centro">
        <h2 style={{ fontSize: 26, fontWeight: 500 }}>Llega a todos tus clientes fácilmente</h2>
        <p>Enviar un mensaje masivo como promociones, anuncio de lanzamiento de productos y mucho más</p>
        <button className="lc-btn" onClick={() => setNuevo(!nuevo)}>Enviar</button>
      </div>
      {nuevo && (
        <div className="lc-panel">
          <h3>Nuevo mensaje masivo</h3>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre (ej. Reactivación 5 %)" />
          <input value={plantilla} onChange={(e) => setPlantilla(e.target.value)} placeholder="Plantilla aprobada por Meta (ej. reactivacion_5)" />
          <select value={etiqueta} onChange={(e) => setEtiqueta(e.target.value)}><option value="">¿A quién? (etiqueta)</option>{tags.map((t) => <option key={t.nombre} value={t.nombre}>{t.nombre} · {t.n}</option>)}</select>
          <button className="lc-btn" disabled={!nombre || !plantilla || !etiqueta} onClick={async () => { const r = await post(marca, 'campana', { nombre, plantilla, etiqueta }); setRes(`Borrador: ${r.destinos} destinatarios con permiso${r.sin_permiso ? ` · ${r.sin_permiso} sin permiso (no se les escribe)` : ''}`); cargar() }}>Crear borrador</button>
          {res && <p className="lc-ok">{res}</p>}
          <p className="lc-mute">No se envía nada hasta que el número esté conectado, la plantilla aprobada y tú des el sí.</p>
        </div>
      )}
      {lista.length > 0 && (
        <div className="lc-panel"><table className="lc-tabla"><thead><tr><th>Nombre</th><th>Plantilla</th><th>Destinatarios</th><th>Estado</th></tr></thead>
          <tbody>{lista.map((c) => <tr key={c.id}><td>{c.nombre}</td><td>{c.plantilla}</td><td>{c.destinos}</td><td className="falta">{c.estado}</td></tr>)}</tbody></table></div>
      )}
    </div>
  )
}

// ── Herramientas ─────────────────────────────────────────────────────────────
export function Herramientas({ marca }: { marca: string }) {
  return (
    <div className="lc-panel">
      <div className="lc-titulo"><h2>Herramientas</h2></div>
      <div className="lc-herr">
        <a href="#" onClick={(e) => e.preventDefault()}><b>Enlaces de WhatsApp</b><small>Link wa.me con mensaje prellenado y código de anuncio</small></a>
        <div className="lc-card"><b>Mensaje prellenado para anuncios</b>
          <code>https://wa.me/{'<número>'}?text=Hola%20{'<CÓDIGO>'}</code>
          <small>Usa el código del anuncio (ej. LB01) para anclar de dónde viene cada cliente. Marca: {marca}.</small></div>
      </div>
    </div>
  )
}

// ── Ajustes: General / Canales / Integraciones / Administradores / Facturación ─
export function Ajustes({ marca }: { marca: string }) {
  const [t, setT] = useState<'general' | 'canales' | 'integraciones' | 'admins' | 'facturacion'>('general')
  const [numero, setNumero] = useState('')
  const [pid, setPid] = useState('')
  const [igUsu, setIgUsu] = useState('')
  const [igId, setIgId] = useState('')
  const [codigo, setCodigo] = useState('')
  const [nom, setNom] = useState('')
  const [ok, setOk] = useState('')
  useEffect(() => { get<{ numero: string }>(marca, 'estado').then((x) => setNumero(x.numero)) }, [marca])
  const TABS = [['general', 'General'], ['canales', 'Canales'], ['integraciones', 'Integraciones'], ['admins', 'Administradores'], ['facturacion', 'Facturación']] as const
  return (
    <div className="lc-panel">
      <div className="lc-tabs">{TABS.map(([id, n]) => <button key={id} className={t === id ? 'on' : ''} onClick={() => setT(id)}>{n}</button>)}</div>
      {t === 'general' && (
        <div className="aj">
          {([
            ['Flujo de respaldo', ['Ninguno'], 'Si el mensaje del usuario no coincide con ninguna palabra clave y la IA falla, se activará este flujo.'],
            ['Retraso de respuesta del bot', ['Ninguno', '5 segundos', '10 segundos'], 'Define cuánto tiempo espera el bot antes de responder después del último mensaje del usuario. Si el usuario envía otro mensaje, el temporizador se reinicia y los mensajes se agrupan en una sola respuesta.'],
            ['País', ['Colombia'], 'El país donde viven la mayoría de tus contactos. El bot agrega automáticamente el código de país a un número de teléfono compartido por tus contactos para convertirlo en un contacto válido de WhatsApp o SMS.'],
            ['Zona horaria de la cuenta', ['America/Bogota (GMT-05:00)'], 'A los contactos se les asigna esta zona horaria cuando la zona horaria del contacto es desconocida.'],
          ] as [string, string[], string][]).map(([n, o, d]) => (
            <div className="aj-fila" key={n}><b>{n}</b><select>{o.map((x) => <option key={x}>{x}</option>)}</select><p>{d}</p></div>
          ))}
        </div>
      )}
      {t === 'canales' && (
        <div className="lc-ajustes">
          <div className="cn-grid">
            {[['whatsapp', 'WhatsApp', 'fa-whatsapp', 'API oficial de Meta · número ' + (numero || 'sin definir'), 'Falta: token y verificar el número en Meta'],
              ['instagram', 'Instagram', 'fa-instagram', 'Mensajes directos · ' + (igUsu || 'sin cuenta'), 'Falta: app en Meta Developers, cuenta profesional y token'],
              ['messenger', 'Messenger', 'fa-facebook-messenger', 'Página de Facebook', 'Falta: vincular la página a la app de Meta'],
              ['tiktok', 'TikTok', 'fa-tiktok', 'Sin API abierta para mensajes directos', 'No disponible por ahora']].map(([id, n, ic, d, falta]) => (
              <div className="cn-card" key={id}><span className={`cn-ic ${id}`}><i className={`fa-brands ${ic}`} /></span><div><b>{n}</b><p>{d}</p><small>{falta}</small></div><em>Por conectar</em></div>
            ))}
          </div>
          <div><b>WhatsApp (API oficial de Meta)</b><p>El token va en la variable WA_TOKEN_{marca.toUpperCase()} del puente; aquí no se guarda.</p></div>
          <input value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="Número (ej. 573000000000)" />
          <input value={pid} onChange={(e) => setPid(e.target.value)} placeholder="Phone number ID (de Meta)" />
          <div><b>Instagram y Messenger</b><p>Mismo webhook de Meta. El token va en la variable IG_TOKEN_{marca.toUpperCase()} del puente.</p></div>
          <input value={igUsu} onChange={(e) => setIgUsu(e.target.value)} placeholder="Usuario de Instagram (ej. @mihotel)" />
          <input value={igId} onChange={(e) => setIgId(e.target.value)} placeholder="Instagram account ID (de Meta)" />
          <button className="lc-btn" onClick={async () => { await post(marca, 'config', { numero, phone_number_id: pid || undefined, ig_usuario: igUsu || undefined, ig_id: igId || undefined }); setOk('Guardado') }}>Guardar</button>
          {ok && <span className="lc-ok"> {ok}</span>}
          <div><b>Webchat</b><p>Canal de prueba.</p></div>
        </div>
      )}
      {t === 'integraciones' && (
        <div className="lc-integ">
          {['Token de acceso a la API', 'Claude AI', 'xAI (Grok)', 'OpenAI ChatGPT', 'Google Gemini', 'Seguimiento de conversiones de Facebook', 'Google Sheets'].map((n) => <div key={n}>{n}<small>{/Claude/.test(n) ? 'activa (cerebro del agente)' : 'por conectar'}</small></div>)}
          <h4>Anuncios de Meta (anclaje)</h4>
          <input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Código (2 letras + 2 números, ej. LB01)" />
          <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nombre del anuncio" />
          <button className="lc-btn" disabled={!/^[A-Za-z]{2}\d{2}$/.test(codigo)} onClick={async () => { await post(marca, 'anuncio', { codigo, nombre: nom }); setCodigo(''); setNom(''); setOk('Anuncio agregado') }}>Agregar anuncio</button>
        </div>
      )}
      {t === 'admins' && <p className="lc-mute">Administradores: el dueño recibe el aviso de cada reserva; recepción recibe cambios y pedidos de asesor humano. Los avisos al equipo se configuran en cada flujo.</p>}
      {t === 'facturacion' && <p className="lc-mute">Aquí iría el plan y el consumo del mes (mensajes de IA y plantillas de Meta).</p>}
    </div>
  )
}
