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
  { ir: 'flujos', ic: 'fa-diagram-project', c: '#D4566A', t: 'Los flujos que cierran las ventas', d: 'Los 26 flujos que deben venir integrados, ordenados por momento: llegada, cotización, recuperación, pago, antes de llegar y salida.' },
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
// Los textos entre comillas largas son las plantillas reales; lo que va entre paréntesis describe el paso.
export type Flujo = FlujoDef & { carpeta: string; momento: string }
const f = (carpeta: string, momento: string, nombre: string, cuando: string, mensajes: string[], equipo?: string): Flujo =>
  ({ id: carpeta + nombre, carpeta, momento, nombre, cuando, mensajes, equipo, estado: 'activo' })

export const MOMENTOS: [string, string, string][] = [
  ['llega', 'Llega el cliente', 'fa-door-open'], ['conversa', 'Conversa y cotiza', 'fa-comments'], ['silencio', 'Si deja de responder', 'fa-hourglass-half'],
  ['paga', 'Paga', 'fa-credit-card'], ['antes', 'Antes de llegar', 'fa-calendar-check'], ['salida', 'Salida y después', 'fa-star'], ['equipo', 'Equipo y respaldo', 'fa-people-group'],
]

export const FLUJOS: Flujo[] = [
  f('Multimedia', 'llega', 'Bienvenida - LobbyPMS', 'Primer mensaje del cliente', ['(Paso 1) Enviar flujo: «Procesamiento de Respuesta - LobbyPMS»', '(Paso 2) Transferir conversación a bot: desde aquí contesta el agente de IA']),
  f('Multimedia', 'conversa', 'Pagos - LobbyPMS', 'La IA lo lanza cuando preguntan cómo pagar', ['(Espera 3 segundos y continúa)', '(Envía las imágenes de los medios de pago)']),
  f('Raíz', 'conversa', 'Fotos métodos de pago', 'Preguntan cómo pagar', ['(Envía las fotos de los métodos de pago)']),
  f('Raíz', 'conversa', 'Confirmación de reserva', 'El cliente confirma sus datos', ['(Envía el resumen y el link de pago del PMS)', '(Avisa a la persona encargada de reservas)'], 'pipeline'),
  f('Recordatorios', 'silencio', 'Recuperación - 2h sin responder', '2 horas sin respuesta', ['(Plantilla de WhatsApp para retomar la conversación)']),
  f('Inactividad', 'silencio', 'Mensaje de inactividad 1 - LobbyPMS', 'Sigue sin responder', ['(Condición) Solo si NO tiene las etiquetas: Cliente no interesado · Compra realizada · Contacto reprogramado · Inactividad 1 · Reserva generada', '(Condición) Y si no tiene la etiqueta «Error al responder»', '(Envía el mensaje de recuperación y pone la etiqueta «Inactividad 1»)']),
  f('Inactividad', 'silencio', 'Mensaje de inactividad 2 - LobbyPMS', 'Último intento', ['(Mismas condiciones del mensaje 1)', '(Envía el segundo mensaje de recuperación)']),
  f('Raíz', 'silencio', 'Seguimiento', 'Días después de cotizar', ['(Mensaje de seguimiento a quien cotizó y no reservó)']),
  f('Raíz', 'silencio', 'Reactivación 5%', 'Días después, a quien no reservó', ['Plantilla: reactivacion_descuento5', 'Hola {{1}}, te escribimos de {{HOTEL}}. Hace unos días nos escribiste para cotizar y queremos retomar tu solicitud. Todavía tenemos disponibilidad para temporada y te regalamos un 5% de descuento con el código *{{CODIGO_DESCUENTO}}*, úsalo al reservar. Si nos confirmas fechas y cuántas personas son, te cotizamos de una.', '[Botón] Reservar aquí']),
  f('Mensajes', 'paga', 'Mensaje - Pago exitoso - LobbyPMS', 'El PMS avisa que pagó', ['(Confirma la reserva al cliente y pone la etiqueta «Reserva generada»)'], 'pipeline'),
  f('Mensajes', 'paga', 'Mensaje - Pago fallido - LobbyPMS', 'El PMS avisa que falló', ['(Avisa al cliente y reenvía el link de pago)']),
  f('Plantillas de Mensajes', 'paga', 'Plantilla - Notificacion administrador - LobbyPMS', 'Reserva, cambio o pedido de asesor', ['Plantilla: notificacion_admin', '¡Hola {{1}}! 😊 Queremos informarte que se ha generado una actualización importante en tu sistema. 📌 Detalle: {{2}}. {{3}}. Por favor revisa esta notificación y confirma que recibiste la información correctamente.', 'Toca el botón para mantener la conexión con tu BOT', '[Botón] REVISADO']),
  f('Automatizaciones', 'paga', 'Google sheets - LobbyPMS', 'Reserva confirmada', ['(Sin mensaje: copia la reserva a Google Sheets. De esa hoja salen los reportes de ventas por anuncio)']),
  f('Recordatorios', 'antes', 'Agradecimiento', 'Al llegar el huésped', ['Plantilla: agradecimiento', '¡Bienvenid@ a {{1}}! 😊🏨✨ Gracias por elegirnos. Esperamos que disfrutes tu estadía y vivas una experiencia increíble 🌙🛏️🌴 Si necesitas algo, no dudes en escribirnos por aquí 💬🙌']),
  f('Plantillas de Mensajes', 'antes', 'CheckIn Online - LobbyPMS', 'Antes de la llegada', ['(Plantilla con el link de check-in en línea del PMS)']),
  f('Plantillas de Mensajes', 'antes', 'Recordatorio 1 día antes CheckIn- LobbyPMS', 'Un día antes', ['Plantilla: 1_dia', 'Hola {{1}} 😊🏨✨ Te recordamos que tu reserva es {{2}} 📅. Tu check-in es a las {{3}} ⏰. ¡Te esperamos para darte la bienvenida y que disfrutes una estadía increíble en Cartagena! 🌙🛏️🌴']),
  f('Plantillas de Mensajes', 'antes', 'Recordatorio 1 hora antes CheckIn- LobbyPMS', 'Una hora antes', ['Plantilla: 1_hora', 'Hola {{1}}😊⏰🏨 ¡En solo 1 hora te esperamos para tu check-in en {{2}}! Cartagena ya está lista para recibirte con su magia, su brisa y todo lo bueno que viene ✨🌴 Recuerda: {{3}} a las {{4}} 🙌 ¡Prepárate para disfrutar!']),
  f('Recordatorios', 'antes', '1 dia antes', 'Un día antes (envía la plantilla 1_dia)', ['Plantilla: 1_dia']),
  f('Recordatorios', 'antes', '1 hora antes', 'Una hora antes (envía la plantilla 1_hora)', ['Plantilla: 1_hora']),
  f('Plantillas de Mensajes', 'salida', 'Recordatorio 1 hora antes CheckOut - LobbyPMS', 'Día de salida', ['Plantilla: recordatorio_chk_out', '¡Gracias por hospedarte con nosotros en {{1}}! 😊🏨✨ Te recordamos que el check-out es a las {{2}} ⏰. ¡Que tengas un excelente viaje y esperamos verte pronto de nuevo! 🙌💛']),
  f('Recordatorios', 'salida', 'Recordatorio check out', 'Hora de salida (envía la plantilla recordatorio_chk_out)', ['Plantilla: recordatorio_chk_out']),
  f('Plantillas de Mensajes', 'salida', 'Solicitud de feedback - LobbyPMS', 'Después del check-out', ['(Plantilla para pedir la reseña)']),
  f('Lobby XAI', 'equipo', 'Atención Supervisor - LobbyPMS', 'Piden una persona', ['(Pausa el bot en ese chat y notifica al administrador)']),
  f('Automatizaciones', 'equipo', 'Solicitud asesor hospedado - LobbyPMSX', 'Un huésped alojado pide ayuda', ['(Avisa a recepción)']),
  f('Raíz', 'equipo', 'Reactivar bot', 'El humano termina de atender', ['(Sin mensaje: vuelve a encender el bot en ese chat)']),
  f('Raíz', 'equipo', 'Reporte de anuncios', 'Días 15 y 30', ['(Envía al dueño el reporte de ventas por anuncio)']),
]
