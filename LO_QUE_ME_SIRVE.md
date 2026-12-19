# Lo que más me sirve de mi bot actual

Escrito desde el lado del dueño del hotel. Vendo reservas por WhatsApp con anuncios de Meta.

## Lo que quisiera (lo que me pidieron tener en cuenta)

1. **Fácil.** Pongo la información del hotel en una pantalla, conecto la IA y ya. Sin armar flujos a mano.
2. **Con IA o sin IA.** Un interruptor. Sin IA responde como chatbot de menú con números.
3. **Conectado al hotel.** Disponibilidad, precios y link de pago salen del PMS, no los escribo dos veces.

## Lo que hoy me funciona y no quisiera perder

### 1. CRM: sé cuándo una reserva está confirmada y cuándo no
- Etapas: Nuevo interesado → Cotizado → Link de pago enviado → Reserva confirmada → Sin concretar.
- El bot mueve al cliente solo. Yo solo miro a quién le falta pagar.
- Cuando entra el pago: etiqueta, aviso al administrador y copia a una hoja de cálculo.

### 2. Reportes empaquetados
- Reservas confirmadas y plata vendida. Reservas esperando pago y plata por cobrar.
- Cierre: de cada 100 que escriben, cuántos pagan.
- **Ventas por anuncio:** cada anuncio trae un código en el primer mensaje (ej. `LB01`). El bot lo
  guarda y el reporte dice gasto, contactos, reservas, ventas y retorno de cada anuncio.
- Cerca de la mitad de mis reservas llegan sin anuncio (perfil, recomendados): eso también debe verse.

### 3. Cómo contesta
- Una sola pregunta por mensaje. Mensajes cortos, en formato WhatsApp.
- No da precios sin fechas. No inventa precios, servicios ni cuentas bancarias.
- Recomienda una opción y máximo 2 o 3 alternativas.
- Cierra con opción por defecto: «¿La reservo ahora o prefieres otra fecha?».
- El resumen termina en «¿Confirmas que tus datos son correctos?».
- El pago es solo por el link del PMS.
- Responde en el idioma del cliente.

### 4. Cosas que hace (no solo habla)
- Guarda datos en campos: fechas, personas, correo, anuncio de origen.
- Pone etiquetas: «Link de pago enviado», «Reserva confirmada», «Cliente no interesado», «Solicita asesor».
- Lanza flujos: fotos, link de pago, pago exitoso, pago fallido.
- Avisa al equipo: al dueño cada reserva; a recepción los cambios y los pedidos de persona.

### 5. Inbox con humano
- Bandejas separadas Humano / Bot. Si alguien del equipo escribe, el bot se pausa en ese chat.
- Se reactiva con un clic.

### 6. Los flujos que cierran las ventas (deben venir integrados)
Son los mismos que usamos hoy, con sus carpetas. En la maqueta están en «Flujos de trabajo», ordenados por momento.

| Momento | Flujos |
|---|---|
| Llega el cliente | Bienvenida |
| Conversa y cotiza | Fotos de habitaciones · Fotos métodos de pago · Confirmación de reserva (link de pago) |
| Si deja de responder | Recuperación a las 2 h · Inactividad mensaje 1 y 2 · Seguimiento · Reactivación 5 % |
| Paga | Pago exitoso · Pago fallido · Aviso al administrador · Copiar cliente a Google Sheets · Agradecimiento |
| Antes de llegar | Check-in online · Recordatorio 1 día antes · Recordatorio 1 hora antes |
| Salida y después | 1 hora antes del check-out · Check-out · Pedir reseña |
| Equipo y respaldo | Atención Supervisor · Solicitud de asesor (huésped) · Reactivar bot |

Los nombres, las carpetas y las plantillas de WhatsApp de la maqueta son los reales (sin datos del hotel). Lo que va entre paréntesis describe el paso.

Etiquetas que usan los flujos para decidir: `Cliente no interesado` · `Reserva generada` · `Compra realizada` · `Contacto reprogramado` · `Inactividad 1` · `Error al responder`.

### 7. Mensajes masivos por etiqueta
- Solo a quienes dieron permiso y con plantilla aprobada por Meta.

## Lo que me cuesta hoy (para que salga mejor)
- Armar y mantener los flujos es difícil para alguien que no es técnico.
- Los reportes los termino cruzando a mano con una hoja de cálculo.
- Un error al exportar o importar contactos puede dañar la base: hace falta respaldo y deshacer.
