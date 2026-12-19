import type { FlujoDef } from './Pantallas'

// Contenido de ejemplo. Es la estructura del bot de un hotel real, con textos de muestra.

export const GUIA = [
  { ir: 'empezar', ic: 'fa-wand-magic-sparkles', c: '#1F9E97', t: 'Fácil: pones la información y ya', d: 'Así lo quisiera: lleno los datos del hotel en una sola pantalla, conecto la IA y el bot queda listo. Sin armar flujos a mano.' },
  { ir: 'empezar', ic: 'fa-toggle-on', c: '#34495E', t: 'Funciona con IA o sin IA', d: 'Un interruptor: agente con IA que conversa, o chatbot de menú con números para quien no quiere IA. El CRM y los reportes son los mismos.' },
  { ir: 'crm', ic: 'fa-table-columns', c: '#2E9E5B', t: 'CRM: sé qué reserva está confirmada y cuál no', d: 'Un tablero por etapas. El bot mueve al cliente solo: interesado, cotizado, link de pago enviado, confirmada. De un vistazo sé a quién falta cobrarle.' },
  { ir: 'reportes', ic: 'fa-chart-pie', c: '#34495E', t: 'Reportes empaquetados', d: 'Reservas confirmadas, plata por cobrar, cierre y, lo más importante, qué anuncio trajo cada venta. Sin exportar ni cruzar hojas a mano.' },
  { ir: 'centro', ic: 'fa-microchip', c: '#E0803A', t: 'Cómo contesta el agente', d: 'Una pregunta por mensaje, no da precio sin fechas, recomienda una opción y cierra con «¿La reservo ahora?». Nunca inventa precios ni cuentas.' },
  { ir: 'inbox', ic: 'fa-inbox', c: '#4A7FD4', t: 'Inbox: entra un humano y el bot calla', d: 'Bandejas separadas Humano / Bot. Si recepción escribe, el bot se pausa en ese chat y se puede volver a activar con un clic.' },
  { ir: 'disparadores', ic: 'fa-bolt', c: '#8E5CC9', t: 'Disparadores: la IA hace cosas, no solo habla', d: 'Guarda datos, pone etiquetas, lanza flujos y avisa al equipo. Cada situación tiene su ejemplo: «cuando el cliente… → tú haces…».' },
  { ir: 'flujos', ic: 'fa-diagram-project', c: '#D4566A', t: 'Los flujos que cierran las ventas', d: 'Los 25 flujos que deben venir integrados, ordenados por momento: llegada, cotización, recuperación, pago, antes de llegar y salida.' },
  { ir: 'campos', ic: 'fa-clipboard', c: '#3BA55D', t: 'Campos: la memoria de cada cliente', d: 'Fechas, personas, anuncio de origen, estado de pago. Y campos del negocio (hora de check-in, condición de pago) que el agente usa como variables.' },
  { ir: 'herramientas', ic: 'fa-screwdriver-wrench', c: '#C79A2B', t: 'Código de anuncio en el primer mensaje', d: 'Cada anuncio trae un código (LB01). El bot lo lee, lo guarda y así el reporte dice cuánta plata dejó cada anuncio.' },
  { ir: 'masivos', ic: 'fa-bullhorn', c: '#2E9BC7', t: 'Mensajes masivos por etiqueta', d: 'Reactivar a los que no reservaron con un descuento, solo a quienes dieron permiso y con plantilla aprobada por Meta.' },
]

export const AGENTE = {
  nombre: 'Victoria', rol: 'Agente de reservas',
  objetivo: 'Atender al cliente y llevarlo por etapas hasta la reserva pagada: resolver dudas, pedir fechas, recomendar la mejor opción, tomar los datos y confirmar. Convierte sin presionar.',
  secuencia: ['Saludo', 'Fechas', 'Personas', 'Mejor opción', 'Datos', 'Resumen', 'Link de pago', 'Confirmación'],
  reglas: [
    'Escribe en formato WhatsApp (*negrita*, _cursiva_), nunca Markdown.',
    'Una sola pregunta por mensaje. Mensajes de máximo 3 líneas.',
    'No saluda en cada mensaje.',
    'No da precios sin tener las fechas.',
    'No inventa precios, servicios ni cuentas bancarias.',
    'Una recomendación y máximo 2 o 3 alternativas.',
    'Cierra con opción por defecto: «¿La reservo ahora o prefieres otra fecha?».',
    'El pago es solo por el link del PMS.',
    'Detecta el idioma del cliente y responde en ese idioma.',
    'Si piden una persona: pregunta el motivo y deriva. El bot se pausa en ese chat.',
    'El resumen siempre termina en «¿Confirmas que tus datos son correctos?».',
    'Si algo se sale del tema, vuelve con amabilidad a la reserva.',
  ],
  acciones: [
    ['Guardar un dato', 'Fechas, personas, correo, habitación de interés.', '{"accion":"set_field_value","campo":"checkin_date","valor":"2027-01-10"}'],
    ['Consultar disponibilidad', 'Pregunta al PMS antes de ofrecer.', '{"accion":"send_flow","flujo":"consultar_disponibilidad"}'],
    ['Enviar fotos', 'Lanza el flujo de fotos de la habitación.', '{"accion":"send_flow","flujo":"fotos_habitaciones"}'],
    ['Confirmar reserva', 'Envía el link de pago y mueve el CRM.', '{"accion":"send_flow","flujo":"link_de_pago"}'],
    ['Cliente no interesado', 'Etiqueta y programa el seguimiento.', '{"accion":"add_tag","etiqueta":"Cliente no interesado"}'],
    ['Pasar a un humano', 'Pausa el bot y avisa a recepción.', '{"accion":"send_flow","flujo":"atencion_supervisor"}'],
  ] as [string, string, string][],
  variables: ['ASESOR', 'DESCRIPCION_HOTEL', 'HORA_CHECK_IN', 'HORA_CHECK_OUT', 'CONDICION_PAGO', 'SERVICIOS', 'IMPUESTOS', 'TERMINOS', 'CODIGO_DESCUENTO'],
}

export const DISPARADORES: [string, string, string][] = [
  ['Saluda', 'Se presenta y pregunta las fechas.', ''],
  ['Pregunta el precio sin dar fechas', 'Explica que el valor depende de la fecha y la pide.', ''],
  ['Da las fechas', 'Confirma que hay cupo y pregunta cuántas personas.', 'set_field_value + consultar_disponibilidad'],
  ['Dice cuántas personas son', 'Recomienda una opción con el total y pregunta si la reserva.', 'set_field_value · CRM → Cotizado'],
  ['Pide fotos', 'Envía las fotos y retoma la pregunta pendiente.', 'send_flow fotos_habitaciones'],
  ['Pide descuento', 'Ofrece solo el descuento autorizado en el campo del negocio.', 'usa {{CODIGO_DESCUENTO}}'],
  ['Quiere reservar', 'Pide nombre completo y correo.', ''],
  ['Entrega sus datos', 'Envía el resumen y pregunta si son correctos.', 'set_field_value'],
  ['Confirma los datos', 'Envía el link de pago.', 'send_flow link_de_pago · CRM → Link de pago enviado'],
  ['Paga', 'Confirma la reserva y avisa al administrador.', 'add_tag Reserva confirmada · CRM → Confirmada'],
  ['El pago falla', 'Avisa con calma y reenvía el link.', 'send_flow pago_fallido'],
  ['Manda un comprobante', 'Agradece y pasa a una persona para validarlo.', 'send_flow atencion_supervisor'],
  ['Pide hablar con una persona', 'Pregunta el motivo y deriva.', 'bot en pausa · aviso a recepción'],
  ['Dice que no le interesa', 'Se despide sin insistir.', 'add_tag Cliente no interesado · CRM → Sin concretar'],
  ['Deja de responder 2 horas', 'Un mensaje corto de recuperación.', 'flujo Inactividad 1'],
  ['Pide entrar antes de la hora', 'Explica la hora de check-in; no promete entrada anticipada.', 'usa {{HORA_CHECK_IN}}'],
  ['Pregunta algo fuera del tema', 'Responde breve y vuelve a la reserva.', ''],
  ['Escribe en otro idioma', 'Responde en ese idioma.', ''],
]

// Los flujos que hoy cierran las ventas del hotel: mismas carpetas y mismos nombres que usamos.
// Los textos de los mensajes son de muestra.
export type Flujo = FlujoDef & { carpeta: string; momento: string }
const f = (carpeta: string, momento: string, nombre: string, cuando: string, mensajes: string[], equipo?: string): Flujo =>
  ({ id: carpeta + nombre, carpeta, momento, nombre, cuando, mensajes, equipo, estado: 'activo' })

export const MOMENTOS: [string, string, string][] = [
  ['llega', 'Llega el cliente', 'fa-door-open'], ['conversa', 'Conversa y cotiza', 'fa-comments'], ['silencio', 'Si deja de responder', 'fa-hourglass-half'],
  ['paga', 'Paga', 'fa-credit-card'], ['antes', 'Antes de llegar', 'fa-calendar-check'], ['salida', 'Salida y después', 'fa-star'], ['equipo', 'Equipo y respaldo', 'fa-people-group'],
]

export const FLUJOS: Flujo[] = [
  f('Multimedia', 'llega', 'Bienvenida', 'Primer mensaje del cliente', ['¡Hola! Soy {{ASESOR}}, de {{HOTEL}}.', '¿Para qué fechas te gustaría hospedarte?']),
  f('Multimedia', 'conversa', 'Fotos de habitaciones', 'La IA lo lanza cuando piden fotos', ['Te comparto las fotos de la habitación.']),
  f('Multimedia', 'conversa', 'Fotos métodos de pago', 'Preguntan cómo pagar', ['Estos son nuestros medios de pago. El pago se hace por el link seguro.']),
  f('Sueltos', 'conversa', 'Confirmación de reserva', 'El cliente confirma sus datos', ['Aquí tienes tu link de pago seguro: {{link_pago}}', 'Tu reserva queda confirmada al recibir el pago.'], 'pipeline'),
  f('Recordatorios', 'silencio', 'Recuperación a las 2 h sin responder', '2 horas sin respuesta', ['¿Sigues ahí? Te guardo la opción un rato más.']),
  f('Inactividad', 'silencio', 'Mensaje 1', 'Sigue sin responder', ['Hola de nuevo. ¿Quieres que te reserve para esas fechas?']),
  f('Inactividad', 'silencio', 'Mensaje 2', 'Último intento', ['Te escribo por última vez para no molestarte. Aquí estoy si te animas.']),
  f('Sueltos', 'silencio', 'Seguimiento', 'Días después de cotizar', ['¿Pudiste revisar la opción que te envié?']),
  f('Sueltos', 'silencio', 'Reactivación 5 %', 'No interesado, días después', ['Tengo un 5 % de descuento para ti si reservas esta semana.']),
  f('Mensajes', 'paga', 'Pago exitoso', 'El PMS avisa que pagó', ['Recibimos tu pago. ¡Tu reserva está confirmada!'], 'pipeline'),
  f('Mensajes', 'paga', 'Pago fallido', 'El PMS avisa que falló', ['El pago no pasó. Puedes intentarlo de nuevo aquí: {{link_pago}}']),
  f('Plantillas', 'paga', 'Aviso al administrador', 'Reserva confirmada', ['Nueva reserva confirmada: {{nombre}} · {{checkin_date}} · {{total}}']),
  f('Automatizaciones', 'paga', 'Copiar cliente a Google Sheets', 'Reserva confirmada', ['(Sin mensaje: copia la reserva a la hoja de cálculo para los reportes)']),
  f('Recordatorios', 'paga', 'Agradecimiento', 'Después de pagar', ['Gracias por elegirnos. Cualquier cosa que necesites, escríbeme por aquí.']),
  f('Plantillas', 'antes', 'Check-in online', 'Antes de la llegada', ['Adelanta tu registro aquí y llega directo a tu habitación: {{link_checkin}}']),
  f('Plantillas', 'antes', 'Recordatorio 1 día antes del check-in', 'Un día antes', ['¡Mañana te esperamos! La entrada es desde las {{HORA_CHECK_IN}}.']),
  f('Plantillas', 'antes', 'Recordatorio 1 hora antes del check-in', 'Una hora antes', ['Ya casi es hora. Te esperamos en recepción.']),
  f('Recordatorios', 'antes', '1 día antes', 'Un día antes (dentro de 24 h)', ['¡Mañana te esperamos!']),
  f('Recordatorios', 'antes', '1 hora antes', 'Una hora antes (dentro de 24 h)', ['Te esperamos en una hora.']),
  f('Plantillas', 'salida', '1 hora antes del check-out', 'Día de salida', ['Tu salida es a las {{HORA_CHECK_OUT}}. ¿Necesitas algo?']),
  f('Recordatorios', 'salida', 'Check-out', 'Hora de salida', ['Gracias por tu visita. ¡Buen viaje!']),
  f('Plantillas', 'salida', 'Pedir reseña', 'Después del check-out', ['Gracias por quedarte con nosotros. ¿Nos regalas una reseña?']),
  f('Principal', 'equipo', 'Atención Supervisor', 'Piden una persona', ['Ya le aviso a una persona del equipo para que continúe contigo.']),
  f('Automatizaciones', 'equipo', 'Solicitud de asesor (huésped)', 'Un huésped alojado pide ayuda', ['Ya le aviso a recepción.']),
  f('Sueltos', 'equipo', 'Reactivar bot', 'El humano termina de atender', ['(Sin mensaje: vuelve a encender el bot en ese chat)']),
]
