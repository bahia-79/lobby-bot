# Lobby bot · maqueta funcional

Lo que más me sirve de mi bot de reservas por WhatsApp, armado como una maqueta que se puede tocar.
La hice desde mi hotel (Bahía 79, Cartagena) para conversar con el equipo de LobbyPMS.

**Verla funcionando:** https://bahia-79.github.io/lobby-bot/

> No es un producto oficial de LobbyPMS. Todos los clientes, teléfonos y cifras son inventados.
> No hay ninguna llave, token ni dato real en este repositorio.

## Qué trae

| Pantalla | Para qué me sirve |
|---|---|
| Empezar fácil | Pongo los datos del hotel, elijo con IA o sin IA, y pruebo. Así de simple lo quisiera. |
| CRM de reservas | Veo de un vistazo qué reserva está confirmada (pagó) y cuál no. El bot mueve las tarjetas solo. |
| Reportes | Reservas confirmadas, plata por cobrar, cierre y ventas por anuncio, todo en una pantalla. |
| Inbox | Bandejas Humano / Bot. Si una persona escribe, el bot se calla en ese chat. |
| Centro de IA | Cómo contesta el agente: reglas, secuencia y acciones que puede disparar. |
| Disparadores IA | Ejemplos «cuando el cliente… → el bot hace…». |
| Flujos | Los 26 flujos del hotel y un editor que funciona: crear, añadir pasos, condiciones, publicar y probar. El bot ejecuta lo que se publica. |
| Campos, etiquetas, masivos, herramientas | La memoria de cada cliente y el código de anuncio. |

El detalle, escrito por mí, está en [LO_QUE_ME_SIRVE.md](LO_QUE_ME_SIRVE.md).

## Correrlo en un computador

Necesita Node 20 o más nuevo.

```bash
npm install
npm run dev      # abre http://localhost:5173
npm run build    # deja la versión publicable en docs/
```

## Cómo está hecho

- React + Vite + TypeScript. Sin servidor: todo corre en el navegador.
- `src/motor.ts` hace de servidor de mentira (datos de ejemplo guardados en el navegador).
  Las pantallas solo llaman `get(marca, ruta)` y `post(marca, ruta, cuerpo)`.
- **Para conectarlo a un servidor real se cambia solo `src/motor.ts`.** Las rutas y la forma de
  los datos están en [API.md](API.md).
- `src/Flujos.tsx`: lista y editor de flujos. `src/Pantallas.tsx` y `src/App.tsx`: las demás pantallas. `src/contenido.ts`: textos del agente, disparadores y flujos.

## Licencia

MIT para el código de este repositorio. El logo de LobbyPMS pertenece a LobbyPMS y se usa solo
para presentarles esta propuesta.
