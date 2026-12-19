# Rutas que usan las pantallas

Todo pasa por `get(marca, ruta)` y `post(marca, ruta, cuerpo)` en `src/motor.ts`.
Para usar un servidor real, se reemplazan por `fetch('/api/' + marca + '/' + ruta)`.
Las fechas van como `AAAA-MM-DD HH:MM:SS` en UTC.

## Leer (GET)

| Ruta | Devuelve |
|---|---|
| `resumen` | `{ contactos, nuevos, activos, mensajes_in, mensajes_out, confirmadas, pendientes, ventas, por_cobrar, embudo[], por_dia[], por_anuncio[] }` |
| `crm` | `[{ id, nombre, etapa, total, anuncio, fechas, personas, bot_activo }]` |
| `chats` | `[{ id, telefono, canal, nombre, bot_activo, anuncio, ultimo, ultimo_msg, etiquetas }]` (etiquetas separadas por `\|`) |
| `mensajes?id=` | `[{ direccion: 'in'\|'out', texto, origen: 'bot'\|'humano'\|'accion'\|null, fecha }]` |
| `contacto?id=` | `{ campos: [{ clave, valor }], etiquetas: [], etapa }` |
| `contactos?q=` | igual que `chats`, filtrado por nombre o teléfono |
| `campos` | `[{ clave, tipo, alcance: 'cliente'\|'negocio' }]` |
| `etiquetas` | `[{ nombre, n }]` |
| `campanas` | `[{ id, nombre, plantilla, estado, destinos }]` |
| `config` | `{ modo: 'ia'\|'menu', hotel, asesor, precio, check_in, check_out, pago, numero }` |

## Escribir (POST)

| Ruta | Cuerpo | Qué hace |
|---|---|---|
| `simular` | `{ telefono, canal, nombre, texto }` | Entra un mensaje de cliente (en real: el webhook de WhatsApp) y el bot contesta |
| `responder` | `{ id, texto }` | Escribe una persona; el bot se pausa en ese chat |
| `bot` | `{ id, activo }` | Pausa o reactiva el bot en un chat |
| `etapa` | `{ id, etapa }` | Mueve la tarjeta del CRM. `confirmada` = pago recibido |
| `etiquetar` / `quitar-etiqueta` | `{ id, nombre }` | Etiquetas del contacto |
| `campo-def` | `{ clave }` | Crea un campo personalizado |
| `campana` | `{ nombre, plantilla, etiqueta }` | Borrador de mensaje masivo |
| `importar` | `{ csv, optin }` | Importa contactos (columnas: nombre, teléfono) |
| `anuncio` | `{ codigo, nombre }` | Registra un código de anuncio |
| `config` | cualquier clave de `config` | Guarda los datos del hotel y el modo |

## Etapas del CRM

`nuevo` → `cotizado` → `pago_pendiente` → `confirmada`, y `perdido`.

## Acciones del agente

Cuando el modelo debe hacer algo responde un JSON, por ejemplo
`{"accion":"set_field_value","campo":"checkin_date","valor":"2027-01-10"}`,
`{"accion":"add_tag","etiqueta":"Cliente no interesado"}` o `{"accion":"send_flow","flujo":"link_de_pago"}`.
En la maqueta el agente es de reglas (función `agente` en `src/motor.ts`) para que funcione sin llaves.
