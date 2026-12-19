import { useCallback, useEffect, useState } from 'react'
import { CLAVES_IA, ETAPAS, EVENTOS, get, nid, post, type Disparador, type Flujo, type Paso } from './motor'
import { MOMENTOS } from './contenido'
import { Logo } from './Pantallas'

// Flujos de trabajo: lista (carpetas, papelera, crear, duplicar, borrar) y editor de pasos.
// Un flujo es una lista de pasos; la Condición y Dividir tráfico tienen dos ramas con sus propios pasos.

const M = 'hotel'
const TIPOS: [Paso['tipo'], string, string, string][] = [
  ['mensaje', 'fa-regular fa-comment', 'Enviar mensaje', 'Texto, plantilla de WhatsApp y botones'],
  ['flujo', 'fa-solid fa-arrow-up-right-from-square', 'Iniciar Flujo', 'Lanza otro flujo y sigue'],
  ['accion', 'fa-solid fa-bolt', 'Acciones', 'Etiquetas, campos, CRM, avisos, bot'],
  ['condicion', 'fa-solid fa-filter', 'Condición', 'Dos caminos: cumple o no cumple'],
  ['esperar', 'fa-regular fa-clock', 'Esperar', 'Pausa antes del siguiente paso'],
  ['seguimiento', 'fa-solid fa-hourglass-half', 'Seguimiento', 'Si no responde, vuelve a escribir'],
  ['correo', 'fa-regular fa-envelope', 'Enviar Correo electrónico', 'Correo al cliente o al equipo'],
  ['dividir', 'fa-solid fa-shuffle', 'Dividir Tráfico', 'Prueba A/B por porcentaje'],
  ['pagina', 'fa-regular fa-window-maximize', 'Página de inicio', 'Envía un enlace'],
  ['nota', 'fa-solid fa-circle-info', 'Añadir Notas', 'Nota interna, no se envía'],
]
const ACCIONES: [NonNullable<Paso['accion']>, string][] = [['etiquetar', 'Añadir etiqueta'], ['quitar_etiqueta', 'Quitar etiqueta'], ['campo', 'Guardar campo personalizado'], ['etapa', 'Mover en el CRM (pipeline)'], ['avisar', 'Notificar al administrador'], ['pausar_bot', 'Transferir a humano (pausar bot)'], ['activar_bot', 'Transferir a bot (activar)'], ['hoja', 'Copiar a hoja de cálculo']]
const DISP: [Disparador['tipo'], string][] = [['manual', 'Manual / lo llama otro flujo'], ['primer_mensaje', 'Primer mensaje del cliente'], ['palabra', 'Palabra clave'], ['ia', 'Lo lanza la IA'], ['etiqueta', 'Al añadir una etiqueta'], ['evento', 'Evento del PMS'], ['tiempo', 'Por tiempo']]
const nuevoPaso = (tipo: Paso['tipo']): Paso => ({ id: nid(), tipo,
  ...(tipo === 'mensaje' ? { texto: '' } : tipo === 'accion' ? { accion: 'etiquetar', valor: '' } : tipo === 'condicion' ? { que: 'etiqueta', op: 'tiene', valor: '', si: [], no: [] }
    : tipo === 'esperar' ? { cantidad: 5, unidad: 'minutos' } : tipo === 'seguimiento' ? { cantidad: 2, unidad: 'horas', texto: '' } : tipo === 'dividir' ? { valor: '50', si: [], no: [] } : tipo === 'pagina' ? { valor: 'https://' } : { texto: '' }) } as Paso)
export const textoDisparador = (d: Disparador) => d.tipo === 'manual' ? 'Manual' : d.tipo === 'primer_mensaje' ? 'Primer mensaje' : d.tipo === 'palabra' ? `Palabra: ${d.valor ?? ''}` : d.tipo === 'ia' ? `IA: ${CLAVES_IA.find((k) => k[0] === d.valor)?.[1] ?? d.valor ?? ''}` : d.tipo === 'etiqueta' ? `Etiqueta: ${d.valor ?? ''}` : d.tipo === 'evento' ? `PMS: ${d.valor ?? ''}` : `Tiempo: ${d.valor ?? ''}`

// ── Lista ────────────────────────────────────────────────────────────────────
export function FlujosLista({ abrir }: { abrir: (id: string) => void }) {
  const [d, setD] = useState<{ flujos: Flujo[]; carpetas: string[] }>({ flujos: [], carpetas: [] })
  const [vista, setVista] = useState<'recorrido' | 'carpetas'>('carpetas')
  const [carpeta, setCarpeta] = useState<string | null>(null) // null = todas · '§' = papelera
  const [crear, setCrear] = useState(false)
  const [nombre, setNombre] = useState('')
  const [nc, setNc] = useState('')
  const [q, setQ] = useState('')
  const [menu, setMenu] = useState<string | null>(null)
  const cargar = useCallback(() => { get(M, 'flujos').then(setD) }, [])
  useEffect(cargar, [cargar])
  const hacer = async (ruta: string, cuerpo: unknown) => { setMenu(null); await post(M, ruta, cuerpo); cargar() }
  const vivos = d.flujos.filter((f) => !f.borrado), papelera = d.flujos.filter((f) => f.borrado)
  const lista = (carpeta === '§' ? papelera : vivos.filter((f) => !carpeta || f.carpeta === carpeta)).filter((f) => !q || f.nombre.toLowerCase().includes(q.toLowerCase()))
  const crearFlujo = async () => { const f = await post(M, 'flujo-crear', { nombre: nombre.trim(), carpeta: carpeta && carpeta !== '§' ? carpeta : 'Raíz' }); setNombre(''); setCrear(false); abrir(f.id) }

  return (
    <div className="fh">
      <div className="lf-tit"><h2>Flujos</h2>
        <div className="fh-der">
          <div className="lc-seg"><button className={vista === 'carpetas' ? 'on' : ''} onClick={() => setVista('carpetas')}>Carpetas</button><button className={vista === 'recorrido' ? 'on' : ''} onClick={() => setVista('recorrido')}>Recorrido</button></div>
          <button className="lc-morado" onClick={() => setCrear(!crear)}>Crear Nuevo</button>
        </div>
      </div>
      {crear && (
        <div className="fh-crear">
          <input autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && nombre.trim() && crearFlujo()} placeholder="Nombre del flujo (ej. Promoción de temporada)" />
          <button className="lc-morado" disabled={!nombre.trim()} onClick={crearFlujo}>Crear y abrir</button>
        </div>
      )}
      {vista === 'recorrido' ? (
        <>
          <p className="lc-mute">Los {vivos.length} flujos ordenados por el momento de la venta. Toca uno para editarlo.</p>
          <div className="fh-rec">
            {MOMENTOS.map(([id, n, ic], i) => (
              <div className="fh-mom" key={id}>
                <h4><span><i className={`fa-solid ${ic}`} /></span>{i + 1}. {n}</h4>
                {vivos.filter((f) => f.momento === id).map((f) => <button key={f.id} onClick={() => abrir(f.id)}><b>{f.nombre}</b><small>{textoDisparador(f.disparador)}</small><em>{f.carpeta}</em></button>)}
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="lf-caja">
          <div className="fh-carp">
            <button className={carpeta === '§' ? 'on' : ''} onClick={() => setCarpeta('§')}><i className="fa-solid fa-folder-minus" />Papelera <b>{papelera.length}</b></button>
            <button className={carpeta === null ? 'on' : ''} onClick={() => setCarpeta(null)}><i className="fa-regular fa-folder-open" />Todos <b>{vivos.length}</b></button>
            {d.carpetas.map((c) => <button key={c} className={carpeta === c ? 'on' : ''} onClick={() => setCarpeta(c)}><i className="fa-regular fa-folder" />{c} <b>{vivos.filter((f) => f.carpeta === c).length}</b></button>)}
            <span className="fh-nc"><i className="fa-solid fa-folder-plus" /><input value={nc} onChange={(e) => setNc(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && nc.trim()) { hacer('carpeta-crear', { nombre: nc }); setNc('') } }} placeholder="Nueva Carpeta" /></span>
          </div>
          <div className="lf-buscar fh-bus"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar flujo" /><i className="fa-solid fa-magnifying-glass" /></div>
          <div className="lb-scroll"><table className="lf-tabla fh-tabla">
            <thead><tr><th>Nombre</th><th>Se activa</th><th>Estado</th><th>Publicado</th><th>Modificado</th><th /></tr></thead>
            <tbody>
              {!lista.length && <tr><td colSpan={6} className="vacio">Ningún dato disponible en esta tabla</td></tr>}
              {lista.map((f) => (
                <tr key={f.id}>
                  <td className="nom" onClick={() => !f.borrado && abrir(f.id)}><i className="pto" style={{ background: f.publicado ? '#2e9e5b' : '#f5b800' }} />{f.nombre}</td>
                  <td>{textoDisparador(f.disparador)}</td>
                  <td><button className={`lf-tog ${f.activo ? 'on' : ''}`} disabled={!!f.borrado} onClick={() => hacer('flujo-estado', { id: f.id, cambio: { activo: !f.activo } })} aria-label="Activar o pausar"><i /></button></td>
                  <td>{f.publicado ? 'Sí' : 'Borrador'}</td>
                  <td>{f.modificado}</td>
                  <td className="mas fh-mas">
                    <button onClick={() => setMenu(menu === f.id ? null : f.id)} aria-label="Más opciones"><i className="fa-solid fa-ellipsis-vertical" /></button>
                    {menu === f.id && (
                      <div className="fh-menu">
                        {f.borrado ? <>
                          <button onClick={() => hacer('flujo-estado', { id: f.id, cambio: { borrado: false } })}><i className="fa-solid fa-rotate-left" />Restaurar</button>
                          <button onClick={() => hacer('flujo-borrar', { id: f.id })}><i className="fa-solid fa-trash" />Borrar para siempre</button>
                        </> : <>
                          <button onClick={() => abrir(f.id)}><i className="fa-solid fa-pen" />Editar</button>
                          <button onClick={() => hacer('flujo-duplicar', { id: f.id })}><i className="fa-regular fa-copy" />Duplicar</button>
                          <button onClick={() => hacer('flujo-borrar', { id: f.id })}><i className="fa-solid fa-trash" />Enviar a la papelera</button>
                        </>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      )}
    </div>
  )
}

// ── Editor ───────────────────────────────────────────────────────────────────
type Prueba = { id: number; nombre: string; traza: string[]; etiquetas: string[]; etapa: string; bot: number }
export function FlujoEditor({ id, salir, verInbox }: { id: string; salir: () => void; verInbox: () => void }) {
  const [f, setF] = useState<Flujo | null>(null)
  const [todos, setTodos] = useState<Flujo[]>([])
  const [carpetas, setCarpetas] = useState<string[]>([])
  const [hist, setHist] = useState<Flujo[]>([])
  const [fut, setFut] = useState<Flujo[]>([])
  const [sucio, setSucio] = useState(false)
  const [aviso, setAviso] = useState('')
  const [zoom, setZoom] = useState(1)
  const [panel, setPanel] = useState(false)
  const [tel, setTel] = useState('573000000097')
  const [pr, setPr] = useState<Prueba | null>(null)
  useEffect(() => { get(M, `flujo?id=${id}`).then(setF); get(M, 'flujos').then((d) => { setTodos(d.flujos.filter((x: Flujo) => !x.borrado && x.id !== id)); setCarpetas(d.carpetas) }) }, [id])
  if (!f) return <p className="lc-mute" style={{ padding: 30 }}>Cargando…</p>

  const cambiar = (n: Flujo) => { setHist([...hist.slice(-40), f]); setFut([]); setF(n); setSucio(true) }
  const deshacer = () => { const a = hist[hist.length - 1]; if (!a) return; setHist(hist.slice(0, -1)); setFut([f, ...fut]); setF(a); setSucio(true) }
  const rehacer = () => { const a = fut[0]; if (!a) return; setFut(fut.slice(1)); setHist([...hist, f]); setF(a); setSucio(true) }
  const decir = (t: string) => { setAviso(t); setTimeout(() => setAviso(''), 2200) }
  const guardar = async (publicar: boolean) => { const n = { ...f, publicado: publicar ? true : f.publicado }; await post(M, 'flujo-guardar', { flujo: n }); setF(n); setSucio(false); decir(publicar ? 'Publicado: ya está funcionando' : 'Borrador guardado') }
  const probar = async () => { setPr(await post(M, 'flujo-probar', { flujo: f, telefono: tel })) }

  return (
    <div className="le fe">
      <div className="le-top fe-top">
        <Logo chico />
        <button className="le-vol" onClick={salir}><i className="fa-solid fa-chevron-left" /> Flujos</button>
        <input className="fe-nombre" value={f.nombre} onChange={(e) => cambiar({ ...f, nombre: e.target.value })} aria-label="Nombre del flujo" />
        <span className="le-ur"><button onClick={deshacer} disabled={!hist.length} aria-label="Deshacer"><i className="fa-solid fa-rotate-left" /></button><button onClick={rehacer} disabled={!fut.length} aria-label="Rehacer"><i className="fa-solid fa-rotate-right" /></button></span>
        <span className={`fe-estado ${sucio ? 's' : ''}`}>{aviso || (sucio ? 'Cambios sin guardar' : f.publicado ? 'Publicado' : 'Borrador')}</span>
        <button className="fe-sec" onClick={() => setPanel(!panel)}><i className="fa-solid fa-play" /> Probar</button>
        <button className="fe-sec" onClick={() => guardar(false)}>Guardar</button>
        <button className="lc-morado" onClick={() => guardar(true)}>Publicar</button>
      </div>
      <div className="fe-cuerpo">
        <div className="le-lienzo fe-lienzo">
          <div className="fe-cont" style={{ zoom }}>
            <div className="fe-ini">
              <b><i className="fa-solid fa-circle-play" /> Paso Inicial</b>
              <label>Se activa<select value={f.disparador.tipo} onChange={(e) => cambiar({ ...f, disparador: { tipo: e.target.value as Disparador['tipo'], valor: e.target.value === 'evento' ? EVENTOS[0] : e.target.value === 'ia' ? CLAVES_IA[0][0] : '' } })}>{DISP.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
              {f.disparador.tipo === 'evento' && <select value={f.disparador.valor} onChange={(e) => cambiar({ ...f, disparador: { ...f.disparador, valor: e.target.value } })}>{EVENTOS.map((x) => <option key={x}>{x}</option>)}</select>}
              {f.disparador.tipo === 'ia' && <select value={f.disparador.valor} onChange={(e) => cambiar({ ...f, disparador: { ...f.disparador, valor: e.target.value } })}>{CLAVES_IA.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>}
              {['palabra', 'etiqueta', 'tiempo'].includes(f.disparador.tipo) && <input value={f.disparador.valor ?? ''} onChange={(e) => cambiar({ ...f, disparador: { ...f.disparador, valor: e.target.value } })} placeholder={f.disparador.tipo === 'palabra' ? 'Palabras separadas por coma (ej. promo, descuento)' : f.disparador.tipo === 'etiqueta' ? 'Nombre de la etiqueta' : 'Ej. 2 horas sin responder'} />}
              <div className="fe-fila">
                <label>Carpeta<select value={f.carpeta} onChange={(e) => cambiar({ ...f, carpeta: e.target.value })}>{[...new Set([...carpetas, f.carpeta])].map((c) => <option key={c}>{c}</option>)}</select></label>
                <label>Momento<select value={f.momento} onChange={(e) => cambiar({ ...f, momento: e.target.value })}>{MOMENTOS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
              </div>
            </div>
            <Lista pasos={f.pasos} cambiar={(pasos) => cambiar({ ...f, pasos })} todos={todos} />
          </div>
          <div className="le-barra fe-barra">
            <button onClick={() => setZoom(Math.min(1.4, zoom + 0.1))} aria-label="Acercar"><i className="fa-solid fa-magnifying-glass-plus" /></button>
            <button onClick={() => setZoom(Math.max(0.6, zoom - 0.1))} aria-label="Alejar"><i className="fa-solid fa-magnifying-glass-minus" /></button>
          </div>
        </div>
        {panel && (
          <aside className="fe-panel">
            <h4>Probar este flujo</h4>
            <p>Se ejecuta sobre un cliente de prueba, con los cambios que tienes en pantalla.</p>
            <input value={tel} onChange={(e) => setTel(e.target.value)} aria-label="Teléfono de prueba" />
            <button className="lc-morado" onClick={probar}><i className="fa-solid fa-play" /> Ejecutar</button>
            {pr && (
              <div className="fe-res">
                <b>{pr.nombre}</b>
                <ol>{pr.traza.map((t, i) => <li key={i} className={t.startsWith('▶') ? 'f' : ''}>{t}</li>)}</ol>
                {!pr.traza.length && <p>El flujo no tiene pasos.</p>}
                <small>CRM: {pr.etapa} · Bot: {pr.bot ? 'activo' : 'en pausa'}</small>
                <div className="lc-chips">{pr.etiquetas.map((e) => <span key={e}>{e}</span>)}</div>
                <button className="fe-sec" onClick={verInbox}>Ver la conversación en el Inbox</button>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}

// Lista de pasos (se usa también dentro de las ramas de una condición)
function Lista({ pasos, cambiar, todos, rama }: { pasos: Paso[]; cambiar: (p: Paso[]) => void; todos: Flujo[]; rama?: boolean }) {
  const [menu, setMenu] = useState<number | null>(null)
  const poner = (i: number, tipo: Paso['tipo']) => { const n = [...pasos]; n.splice(i, 0, nuevoPaso(tipo)); cambiar(n); setMenu(null) }
  const mover = (i: number, d: number) => { const n = [...pasos]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); cambiar(n) }
  const Mas = ({ i }: { i: number }) => (
    <div className="fe-mas">
      <button onClick={() => setMenu(menu === i ? null : i)} aria-label="Añadir paso"><i className="fa-solid fa-circle-plus" />{pasos.length === 0 && <span>{rama ? 'Añadir paso' : 'Añadir el primer paso'}</span>}</button>
      {menu === i && <div className="le-menu fe-menu">{TIPOS.map(([t, ic, n, d]) => <button key={t} onClick={() => poner(i, t)}><i className={ic} /><span><b>{n}</b><small>{d}</small></span></button>)}</div>}
    </div>
  )
  return (
    <div className={`fe-lista ${rama ? 'rama' : ''}`}>
      {pasos.map((p, i) => (
        <div key={p.id} className="fe-item">
          <Mas i={i} />
          <Tarjeta p={p} todos={todos} cambiar={(n) => cambiar(pasos.map((x, j) => (j === i ? n : x)))}
            borrar={() => cambiar(pasos.filter((_, j) => j !== i))} duplicar={() => { const n = [...pasos]; n.splice(i + 1, 0, JSON.parse(JSON.stringify({ ...p, id: nid() }))); cambiar(n) }}
            subir={i > 0 ? () => mover(i, -1) : undefined} bajar={i < pasos.length - 1 ? () => mover(i, 1) : undefined} />
        </div>
      ))}
      <Mas i={pasos.length} />
    </div>
  )
}

function Tarjeta({ p, cambiar, borrar, duplicar, subir, bajar, todos }: { p: Paso; cambiar: (p: Paso) => void; borrar: () => void; duplicar: () => void; subir?: () => void; bajar?: () => void; todos: Flujo[] }) {
  const t = TIPOS.find((x) => x[0] === p.tipo)!
  const set = (c: Partial<Paso>) => cambiar({ ...p, ...c })
  const Tiempo = () => <div className="fe-fila"><input type="number" min={1} value={p.cantidad ?? 1} onChange={(e) => set({ cantidad: Number(e.target.value) })} aria-label="Cantidad" /><select value={p.unidad} onChange={(e) => set({ unidad: e.target.value as Paso['unidad'] })}>{['segundos', 'minutos', 'horas', 'días'].map((u) => <option key={u}>{u}</option>)}</select></div>
  return (
    <div className={`fe-paso ${p.tipo}`}>
      <div className="fe-cab"><i className={t[1]} /><b>{t[2]}</b>
        <span>{subir && <button onClick={subir} aria-label="Subir"><i className="fa-solid fa-arrow-up" /></button>}{bajar && <button onClick={bajar} aria-label="Bajar"><i className="fa-solid fa-arrow-down" /></button>}
          <button onClick={duplicar} aria-label="Duplicar paso"><i className="fa-regular fa-copy" /></button><button onClick={borrar} aria-label="Borrar paso"><i className="fa-solid fa-trash" /></button></span>
      </div>
      {p.tipo === 'mensaje' && <>
        <textarea value={p.texto ?? ''} onChange={(e) => set({ texto: e.target.value })} placeholder="Escribe el mensaje. Variables: {{nombre}} {{HOTEL}} {{link_pago}} {{total}}" rows={3} />
        <input value={p.plantilla ?? ''} onChange={(e) => set({ plantilla: e.target.value || undefined })} placeholder="Plantilla de WhatsApp (opcional, ej. 1_dia)" />
        <div className="fe-bots">{(p.botones ?? []).map((b, i) => <span key={i}><input value={b} onChange={(e) => set({ botones: p.botones!.map((x, j) => (j === i ? e.target.value : x)) })} aria-label="Texto del botón" /><button onClick={() => set({ botones: p.botones!.filter((_, j) => j !== i) })} aria-label="Quitar botón">×</button></span>)}
          {(p.botones?.length ?? 0) < 3 && <button className="fe-add" onClick={() => set({ botones: [...(p.botones ?? []), 'Botón'] })}>+ Botón</button>}</div>
      </>}
      {p.tipo === 'flujo' && <select value={p.flujo ?? ''} onChange={(e) => set({ flujo: e.target.value })}><option value="">Elige un flujo…</option>{todos.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}</select>}
      {p.tipo === 'accion' && <>
        <select value={p.accion} onChange={(e) => set({ accion: e.target.value as Paso['accion'], valor: e.target.value === 'etapa' ? 'cotizado' : '' })}>{ACCIONES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
        {p.accion === 'campo' && <input value={p.campo ?? ''} onChange={(e) => set({ campo: e.target.value })} placeholder="Campo (ej. estado_pago)" />}
        {p.accion === 'etapa' ? <select value={p.valor} onChange={(e) => set({ valor: e.target.value })}>{ETAPAS.map((e) => <option key={e.id} value={e.id}>{e.n}</option>)}</select>
          : !['pausar_bot', 'activar_bot'].includes(p.accion ?? '') && <input value={p.valor ?? ''} onChange={(e) => set({ valor: e.target.value })} placeholder={p.accion === 'avisar' ? 'Texto del aviso' : p.accion === 'hoja' ? 'Nombre de la hoja' : p.accion === 'campo' ? 'Valor' : 'Nombre de la etiqueta'} />}
      </>}
      {p.tipo === 'condicion' && <>
        <div className="fe-fila"><select value={p.que} onChange={(e) => set({ que: e.target.value as Paso['que'] })}><option value="etiqueta">Etiquetas</option><option value="campo">Campo</option><option value="etapa">Etapa del CRM</option></select>
          <select value={p.op} onChange={(e) => set({ op: e.target.value as Paso['op'] })}><option value="tiene">Es / tiene</option><option value="no_tiene">No es / no tiene</option></select></div>
        {p.que === 'campo' && <input value={p.campo ?? ''} onChange={(e) => set({ campo: e.target.value })} placeholder="Campo (ej. checkin_date)" />}
        <input value={p.valor ?? ''} onChange={(e) => set({ valor: e.target.value })} placeholder={p.que === 'etiqueta' ? 'Etiquetas separadas por coma' : p.que === 'etapa' ? 'nuevo, cotizado, pago_pendiente, confirmada, perdido' : 'Valor (vacío = tiene algún valor)'} />
        <div className="fe-ramas">
          <div><h5 className="si">Sí cumple</h5><Lista rama pasos={p.si ?? []} cambiar={(si) => set({ si })} todos={todos} /></div>
          <div><h5 className="no">No cumple</h5><Lista rama pasos={p.no ?? []} cambiar={(no) => set({ no })} todos={todos} /></div>
        </div>
      </>}
      {p.tipo === 'esperar' && <Tiempo />}
      {p.tipo === 'seguimiento' && <><p className="fe-ay">Si el cliente no responde en:</p><Tiempo /><textarea value={p.texto ?? ''} onChange={(e) => set({ texto: e.target.value })} placeholder="Mensaje de seguimiento" rows={2} /></>}
      {p.tipo === 'correo' && <textarea value={p.texto ?? ''} onChange={(e) => set({ texto: e.target.value })} placeholder="Asunto y texto del correo" rows={2} />}
      {p.tipo === 'pagina' && <input value={p.valor ?? ''} onChange={(e) => set({ valor: e.target.value })} placeholder="https://" />}
      {p.tipo === 'nota' && <textarea value={p.texto ?? ''} onChange={(e) => set({ texto: e.target.value })} placeholder="Nota interna (no se envía al cliente)" rows={2} />}
      {p.tipo === 'dividir' && <>
        <label className="fe-ay">Porcentaje que va por A<input type="number" min={1} max={99} value={p.valor} onChange={(e) => set({ valor: e.target.value })} /></label>
        <div className="fe-ramas">
          <div><h5 className="si">Rama A</h5><Lista rama pasos={p.si ?? []} cambiar={(si) => set({ si })} todos={todos} /></div>
          <div><h5 className="no">Rama B</h5><Lista rama pasos={p.no ?? []} cambiar={(no) => set({ no })} todos={todos} /></div>
        </div>
      </>}
    </div>
  )
}
