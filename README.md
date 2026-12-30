# Mango · De la foto del ticket al presupuesto mensual

**Proyecto individual de Ingeniería Web II · Fabricio Bustos**

Una aplicación para registrar gastos sin transcribir cada comprobante. El usuario sube una foto, revisa el comercio, la fecha, la categoría y el importe propuestos y decide qué guardar. También puede registrar un gasto a mano.

[Interfaz](frontend/) · [API](backend/) · [Modelo de datos](backend/prisma/schema.prisma) · [Pruebas](tests/)

## Un recorrido por el código

| Necesidad | Implementación |
| --- | --- |
| Cargar uno o varios tickets | [Vista de revisión](frontend/js/views/ticketUpload.js) y [procesamiento de imágenes](backend/src/tickets/tickets.service.ts) |
| Comparar gastos entre meses | [Cálculo de totales, variaciones y gastos atípicos](frontend/js/utils/analytics.js) |
| Definir límites y metas de ahorro | [Presupuestos](backend/src/budgets/) y [metas](backend/src/goals/) |
| Separar la vista de cliente y asesor | [Autenticación](backend/src/auth/), [roles](backend/src/common/guards/) y [consultas](backend/src/consultations/) |

La interfaz usa HTML, CSS y JavaScript sin framework. Se comunica por HTTP con una API REST en TypeScript y NestJS. Prisma gestiona la persistencia en PostgreSQL.

## Ejecutar en local

Requisitos: Node.js 22, npm, PostgreSQL con una base vacía de desarrollo y Python 3 para servir la interfaz.

1. Cloná este repositorio y creá `backend/.env` siguiendo [la configuración](backend/README.md).
2. En una terminal, desde la raíz:

```sh
cd backend
npm ci
npm run build
npm run db:push
node --env-file=.env dist/main.js
```

3. En otra terminal, desde la raíz:

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory frontend
```

4. Abrí http://localhost:8080 y registrá una cuenta de prueba. Cargá un gasto manual y revisá el total del mes. La API local usa el puerto 3000.

## Pruebas sin base de datos

```sh
node --test tests/mango.test.cjs
```

Las pruebas usan respuestas simuladas para verificar el envío de imágenes y las llamadas a la API. No realizan solicitudes externas.

## Alcance

Proyecto académico. Para leer imágenes se necesita una clave de Gemini y un modelo compatible. Usá comprobantes ficticios, porque la imagen se envía a un proveedor externo. Si la lectura falla, completá los datos manualmente.

Este repositorio reúne el historial de [frontend_gastos](https://github.com/FabriBustos/frontend_gastos) y [backend_gastos](https://github.com/FabriBustos/backend_gastos).
