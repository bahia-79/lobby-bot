import { useCallback, useEffect, useState } from 'react'
import { ETAPAS, get, pesos, post, reiniciar } from './motor'
import { Ajustes, Campos, Contactos, Editor, Herramientas, Inbox, Logo, Masivos, type FlujoDef } from './Pantallas'
import { AGENTE, DISPARADORES, FLUJOS, GUIA, MOMENTOS } from './contenido'

const REPO = 'https://github.com/bahia-79/lobby-bot'
const ZIP = REPO + '/archive/refs/heads/main.zip'
const M = 'hotel'

type Pantalla = 'guia' | 'empezar' | 'reportes' | 'inbox' | 'flujos' | 'contactos' | 'disparadores' | 'centro' | 'campos' | 'masivos' | 'herramientas' | 'crm' | 'ajustes'
const MENU: [Pantalla, string, string][] = [
  ['guia', 'fa-star', 'Lo que más me sirve'],
  ['empezar', 'fa-wand-magic-sparkles', 'Empezar fácil'],
  ['reportes', 'fa-chart-pie', 'Reportes'],
  ['inbox', 'fa-inbox', 'Inbox'],
  ['crm', 'fa-table-columns', 'CRM de reservas'],
  ['flujos', 'fa-diagram-project', 'Flujos de trabajo'],
  ['contactos', 'fa-address-book', 'Contactos'],
  ['disparadores', 'fa-bolt', 'Disparadores IA'],
  ['centro', 'fa-microchip', 'Centro de IA'],
  ['campos', 'fa-clipboard', 'Campos Personalizados'],
  ['masivos', 'fa-bullhorn', 'Mensajes masivos'],
  ['herramientas', 'fa-screwdriver-wrench', 'Herramientas'],
  ['ajustes', 'fa-gear', 'Ajustes'],
]
const desdeHash = (): Pantalla => { const h = location.hash.replace('#/', '') as Pantalla; return MENU.some((m) => m[0] === h) ? h : 'guia' }

export default function App() {
  const [ver, setVer] = useState<Pantalla>(desdeHash)
  const [menu, setMenu] = useState(false)
  const [editando, setEditando] = useState<FlujoDef | null>(null)
  useEffect(() => { const f = () => { setVer(desdeHash()); setMenu(false); setEditando(null) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const ir = (p: Pantalla) => { history.replaceState(null, '', '#/' + p); setVer(p); setEditando(null); setMenu(false); scrollTo(0, 0) }

  if (editando) return <div className="bots lucid-on lb"><Editor flujo={editando} salir={() => setEditando(null)} /></div>
  return (
    <div className="bots lucid-on lb">
      <div className="lc">
        <div className="lc-top">
          <button className="lc-burger" onClick={() => setMenu(!menu)} aria-label="Menú"><i className="fa-solid fa-bars" /></button>
          <Logo />
          <span className="lc-estado">Hotel Demo · datos de ejemplo, nada sale a clientes</span>
          <a className="lb-bajar" href={ZIP}><i className="fa-solid fa-download" /> <span>Descargar repositorio</span></a>
        </div>
        {menu && <div className="lc-fondo" onClick={() => setMenu(false)} />}
        <aside className={`lc-menu ${menu ? 'abierto' : ''}`}>
          {MENU.map(([id, ic, n]) => <button key={id} className={ver === id ? 'on' : ''} onClick={() => ir(id)}><i className={`fa-solid ${ic}`} /><span>{n}</span></button>)}
        </aside>
        <main className={`lc-main ${ver}`}>
          {ver === 'guia' && <Guia ir={ir} />}
          {ver === 'empezar' && <Empezar ir={ir} />}
          {ver === 'reportes' && <Reportes />}
          {ver === 'inbox' && <Inbox marca={M} />}
          {ver === 'crm' && <Crm />}
          {ver === 'flujos' && <FlujosHotel abrir={setEditando} />}
          {ver === 'contactos' && <Contactos marca={M} />}
          {ver === 'disparadores' && <Disparadores />}
          {ver === 'centro' && <Centro />}
          {ver === 'campos' && <Campos marca={M} />}
          {ver === 'masivos' && <Masivos marca={M} />}
          {ver === 'herramientas' && <Herramientas marca={M} />}
          {ver === 'ajustes' && <Ajustes marca={M} />}
        </main>
      </div>
      <p className="lb-pie">Maqueta de propuesta hecha por el hotel Bahía 79 para conversar con el equipo de LobbyPMS. No es un producto oficial de LobbyPMS. Todos los clientes, teléfonos y cifras son inventados.</p>
    </div>
  )
}

// ── Guía: lo que más me sirve, con salto a cada pantalla ─────────────────────
function Guia({ ir }: { ir: (p: Pantalla) => void }) {
  return (
    <div className="gu">
      <div className="gu-hero">
        <img src="./logo-lobby.png" alt="" />
        <div>
          <h1>Lo que más me sirve de mi bot actual</h1>
          <p>Soy dueño de un hotel y vendo reservas por WhatsApp con un bot. Aquí está, pantalla por pantalla, lo que uso todos los días y no quisiera perder. Todo se puede tocar: son datos de ejemplo.</p>
          <div className="gu-btns">
            <a className="lc-morado" href={ZIP}><i className="fa-solid fa-download" /> Descargar repositorio</a>
            <a className="gu-sec" href={REPO} target="_blank" rel="noreferrer"><i className="fa-brands fa-github" /> Ver el código</a>
            <button className="gu-sec" onClick={() => { reiniciar(); location.reload() }}><i className="fa-solid fa-rotate-left" /> Reiniciar la demo</button>
          </div>
        </div>
      </div>
      <div className="gu-grid">
        {GUIA.map((g, i) => (
          <button key={g.t} className="gu-card" onClick={() => ir(g.ir as Pantalla)}>
            <span className="gu-ic" style={{ background: g.c }}><i className={`fa-solid ${g.ic}`} /></span>
            <small>{String(i + 1).padStart(2, '0')}</small>
            <b>{g.t}</b>
            <p>{g.d}</p>
            <em>Ver pantalla <i className="fa-solid fa-arrow-right" /></em>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Flujos: el recorrido completo y las carpetas tal como las usamos ──────────
function FlujosHotel({ abrir }: { abrir: (f: FlujoDef) => void }) {
  const [vista, setVista] = useState<'recorrido' | 'carpetas'>('recorrido')
  const [on, setOn] = useState<Record<string, boolean>>({})
  const carpetas = [...new Set(FLUJOS.map((f) => f.carpeta))]
  return (
    <div className="fh">
      <div className="lf-tit"><h2>Flujos de trabajo</h2><div className="lc-seg"><button className={vista === 'recorrido' ? 'on' : ''} onClick={() => setVista('recorrido')}>Recorrido</button><button className={vista === 'carpetas' ? 'on' : ''} onClick={() => setVista('carpetas')}>Carpetas</button></div></div>
      <p className="lc-mute">Estos {FLUJOS.length} flujos son los que hoy acompañan cada venta, de principio a fin. Deberían venir integrados y listos, sin que el hotel los arme. Toca uno para abrirlo.</p>
      {vista === 'recorrido' ? (
        <div className="fh-rec">
          {MOMENTOS.map(([id, n, ic], i) => (
            <div className="fh-mom" key={id}>
              <h4><span><i className={`fa-solid ${ic}`} /></span>{i + 1}. {n}</h4>
              {FLUJOS.filter((f) => f.momento === id).map((f) => (
                <button key={f.id} onClick={() => abrir(f)}><b>{f.nombre}</b><small>{f.cuando}</small><em>{f.carpeta}</em></button>
              ))}
            </div>
          ))}
        </div>
      ) : carpetas.map((c) => (
        <div className="lf-caja fh-caja" key={c}>
          <h4><i className="fa-regular fa-folder" /> {c}</h4>
          <div className="lb-scroll"><table className="lf-tabla">
            <thead><tr><th>Nombre</th><th>Se activa cuando</th><th>Estado</th></tr></thead>
            <tbody>{FLUJOS.filter((f) => f.carpeta === c).map((f) => (
              <tr key={f.id}><td className="nom" onClick={() => abrir(f)}><i className="pto" />{f.nombre}</td><td>{f.cuando}</td>
                <td><button className={`lf-tog ${on[f.id] ?? true ? 'on' : ''}`} onClick={() => setOn({ ...on, [f.id]: !(on[f.id] ?? true) })} aria-label="Activar"><i /></button></td></tr>
            ))}</tbody>
          </table></div>
        </div>
      ))}
    </div>
  )
}

// ── Empezar fácil: datos del hotel + con IA o sin IA + probar ─────────────────
const DATOS: [string, string][] = [['hotel', 'Nombre del hotel'], ['asesor', 'Nombre del asistente'], ['precio', 'Precio por noche desde (2 personas)'], ['check_in', 'Hora de entrada'], ['check_out', 'Hora de salida'], ['pago', 'Condición de pago']]
function Empezar({ ir }: { ir: (p: Pantalla) => void }) {
  const [k, setK] = useState<Record<string, string>>({})
  const [ok, setOk] = useState(false)
  useEffect(() => { get<Record<string, string>>(M, 'config').then(setK) }, [])
  const guardar = async (cambio: Record<string, string>) => { const n = { ...k, ...cambio }; setK(n); await post(M, 'config', n); setOk(true); setTimeout(() => setOk(false), 1800) }
  return (
    <div className="em">
      <div className="lf-tit"><h2>Empezar fácil</h2>{ok && <span className="lc-ok">Guardado</span>}</div>
      <div className="em-paso"><b>1</b><div>
        <h4>Pon la información de tu hotel</h4>
        <p>Con esto el bot ya sabe responder. Si el PMS está conectado, se llena solo.</p>
        <div className="em-form">{DATOS.map(([id, n]) => <label key={id}>{n}<input value={k[id] ?? ''} onChange={(e) => setK({ ...k, [id]: e.target.value })} onBlur={() => guardar({})} /></label>)}</div>
      </div></div>
      <div className="em-paso"><b>2</b><div>
        <h4>Elige cómo contesta</h4>
        <div className="em-modos">
          <button className={k.modo !== 'menu' ? 'on' : ''} onClick={() => guardar({ modo: 'ia' })}><i className="fa-solid fa-microchip" /><b>Con IA</b><span>Conversa natural, entiende lo que escriben y lleva al cliente hasta el pago.</span></button>
          <button className={k.modo === 'menu' ? 'on' : ''} onClick={() => guardar({ modo: 'menu' })}><i className="fa-solid fa-list-ol" /><b>Sin IA · chatbot de menú</b><span>Responde con opciones numeradas. Sin costo de IA y sin sorpresas.</span></button>
        </div>
      </div></div>
      <div className="em-paso"><b>3</b><div>
        <h4>Pruébalo como si fueras un cliente</h4>
        <p>En el Inbox, abajo a la izquierda, escribe un mensaje. El CRM y los reportes se mueven solos.</p>
        <button className="lc-morado" onClick={() => ir('inbox')}>Probar ahora</button>
      </div></div>
    </div>
  )
}

// ── Reportes: reservas confirmadas, por cobrar y de qué anuncio vino cada una ─
type Res = { contactos: number; nuevos: number; activos: number; mensajes_in: number; mensajes_out: number; confirmadas: number; pendientes: number; ventas: number; por_cobrar: number
  embudo: { id: string; n: string; cuantos: number }[]; por_dia: { dia: string; contactos: number; reservas: number }[]
  por_anuncio: { codigo: string; nombre: string; gasto: number; contactos: number; reservas: number; ventas: number }[] }
function Reportes() {
  const [r, setR] = useState<Res | null>(null)
  useEffect(() => { get<Res>(M, 'resumen').then(setR) }, [])
  if (!r) return <p className="lc-mute">Cargando…</p>
  const Met = ({ t, v, s, c }: { t: string; v: string | number; s?: string; c?: string }) => <div className={`rp-met ${c ?? ''}`}><span>{t}</span><b>{v}</b>{s && <small>{s}</small>}</div>
  const maxE = Math.max(1, ...r.embudo.map((e) => e.cuantos)), maxD = Math.max(1, ...r.por_dia.map((d) => d.contactos))
  const cierre = r.contactos ? Math.round((r.confirmadas / r.contactos) * 100) : 0
  const tot = r.por_anuncio.reduce((a, x) => ({ gasto: a.gasto + x.gasto, contactos: a.contactos + x.contactos, reservas: a.reservas + x.reservas, ventas: a.ventas + x.ventas }), { gasto: 0, contactos: 0, reservas: 0, ventas: 0 })
  return (
    <div className="rp">
      <div className="rp-fecha"><span><i className="fa-regular fa-calendar" /> Últimos 7 días <i className="fa-solid fa-chevron-down" /></span></div>
      <div className="rp-cuatro">
        <Met t="Reservas confirmadas" v={r.confirmadas} s={pesos(r.ventas) + ' vendidos'} c="ok" />
        <Met t="Esperando pago" v={r.pendientes} s={pesos(r.por_cobrar) + ' por cobrar'} c="warn" />
        <Met t="Contactos" v={r.contactos} s={r.nuevos + ' nuevos · ' + r.activos + ' activos hoy'} />
        <Met t="Cierre" v={cierre + ' %'} s="de contacto a reserva pagada" />
      </div>
      <div className="rp-dos">
        <div className="rp-graf"><h4>Embudo de reservas</h4>
          {r.embudo.map((e) => <div className="rp-barra" key={e.id}><span>{e.n}</span><i className={e.id} style={{ width: `${(e.cuantos / maxE) * 100}%` }} /><b>{e.cuantos}</b></div>)}
        </div>
        <div className="rp-graf"><h4>Contactos nuevos por día</h4>
          <div className="rp-dias">{r.por_dia.map((d) => <div key={d.dia}><b>{d.contactos}</b><i style={{ height: `${(d.contactos / maxD) * 100}%` }} /><span>{new Date(d.dia + 'T12:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}</span></div>)}</div>
        </div>
      </div>
      <div className="rp-graf"><h4>Ventas por anuncio (cada cliente llega con el código del anuncio)</h4>
        <div className="rp-scroll"><table className="lf-tabla rp-tabla">
          <thead><tr><th>Código</th><th>Anuncio</th><th>Gasto</th><th>Contactos</th><th>Reservas</th><th>Ventas</th><th>Retorno</th></tr></thead>
          <tbody>
            {r.por_anuncio.map((a) => <tr key={a.codigo}><td><b>{a.codigo}</b></td><td>{a.nombre}</td><td>{a.gasto ? pesos(a.gasto) : '—'}</td><td>{a.contactos}</td><td>{a.reservas}</td><td>{pesos(a.ventas)}</td><td>{a.gasto ? (a.ventas / a.gasto).toFixed(1) + 'x' : '—'}</td></tr>)}
            <tr className="total"><td><b>TOTAL</b></td><td /><td>{pesos(tot.gasto)}</td><td>{tot.contactos}</td><td>{tot.reservas}</td><td>{pesos(tot.ventas)}</td><td>{(tot.ventas / tot.gasto).toFixed(1)}x</td></tr>
          </tbody>
        </table></div>
      </div>
      <div className="rp-dos"><Met t="Mensajes recibidos" v={r.mensajes_in} /><Met t="Mensajes enviados por el bot" v={r.mensajes_out} /></div>
    </div>
  )
}

// ── CRM: se ve de un vistazo qué reserva está confirmada y cuál no ────────────
type Tarj = { id: number; nombre: string; etapa: string; total: number; anuncio: string | null; fechas: string; personas: string; bot_activo: number }
function Crm() {
  const [l, setL] = useState<Tarj[]>([])
  const cargar = useCallback(() => { get<Tarj[]>(M, 'crm').then(setL) }, [])
  useEffect(cargar, [cargar])
  const mover = async (id: number, etapa: string) => { await post(M, 'etapa', { id, etapa }); cargar() }
  return (
    <div className="kb">
      <div className="lf-tit"><h2>Pipeline de reservas</h2><span className="lc-mute">El bot mueve las tarjetas solo; también se pueden mover a mano.</span></div>
      <div className="kb-cols">
        {ETAPAS.map((e) => {
          const t = l.filter((x) => x.etapa === e.id), suma = t.reduce((s, x) => s + x.total, 0)
          return (
            <div key={e.id} className={`kb-col ${e.id}`}>
              <h4>{e.n} <b>{t.length}</b></h4>
              <small>{e.d}{suma ? ' · ' + pesos(suma) : ''}</small>
              {t.map((x) => (
                <div key={x.id} className="kb-t">
                  <b>{x.nombre}</b>
                  {x.fechas && <span><i className="fa-regular fa-calendar" /> {x.fechas}{x.personas ? ' · ' + x.personas + ' pers.' : ''}</span>}
                  <div className="kb-f">{x.total > 0 && <em>{pesos(x.total)}</em>}{x.anuncio && <u>{x.anuncio}</u>}{!x.bot_activo && <u className="h">Humano</u>}</div>
                  <span className={`kb-est ${e.id}`}><i className={`fa-solid ${e.id === 'confirmada' ? 'fa-circle-check' : e.id === 'perdido' ? 'fa-circle-xmark' : 'fa-clock'}`} /> {e.id === 'confirmada' ? 'Confirmada · pagó' : e.id === 'perdido' ? 'No reservó' : 'Sin confirmar'}</span>
                  {e.id === 'pago_pendiente' && <button className="kb-pago" onClick={() => mover(x.id, 'confirmada')}>Marcar pago recibido</button>}
                  <select value={x.etapa} onChange={(ev) => mover(x.id, ev.target.value)} aria-label="Mover de etapa">{ETAPAS.map((o) => <option key={o.id} value={o.id}>{o.n}</option>)}</select>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Disparadores IA: «cuando el cliente… → el bot hace…» ──────────────────────
function Disparadores() {
  return (
    <div className="lc-panel">
      <div className="lc-titulo"><h2>Disparadores IA</h2></div>
      <p className="lc-mute">Ejemplos que se le enseñan al agente. Con unos 40 de estos casi no se equivoca.</p>
      <div className="lb-scroll"><table className="lf-tabla ds-tabla">
        <thead><tr><th>Cuando el cliente…</th><th>El bot responde</th><th>Y hace</th></tr></thead>
        <tbody>{DISPARADORES.map((d) => <tr key={d[0]}><td><b>{d[0]}</b></td><td>{d[1]}</td><td>{d[2] ? <code>{d[2]}</code> : '—'}</td></tr>)}</tbody>
      </table></div>
    </div>
  )
}

// ── Centro de IA: el agente, sus reglas y las acciones que puede disparar ─────
function Centro() {
  return (
    <div className="ce">
      <div className="lc-panel">
        <div className="lc-titulo"><h2>Agente «{AGENTE.nombre}» · {AGENTE.rol}</h2></div>
        <p>{AGENTE.objetivo}</p>
        <h4>Secuencia de atención</h4>
        <div className="ce-seq">{AGENTE.secuencia.map((s, i) => <span key={s}><b>{i + 1}</b>{s}</span>)}</div>
      </div>
      <div className="ce-dos">
        <div className="lc-panel"><h4>Reglas de comunicación</h4><ul>{AGENTE.reglas.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <div className="lc-panel"><h4>Acciones que la IA puede disparar</h4>
          <p className="lc-mute">El modelo responde un JSON cuando debe HACER algo, no solo hablar.</p>
          {AGENTE.acciones.map(([n, d, j]) => <div className="ce-acc" key={n}><b>{n}</b><span>{d}</span><code>{j}</code></div>)}
          <h4>Información del negocio (variables)</h4>
          <div className="lc-chips">{AGENTE.variables.map((v) => <span key={v}>{`{{${v}}}`}</span>)}</div>
        </div>
      </div>
    </div>
  )
}
