# Distribuidora Norte

## Desarrollo local

1. Iniciá MongoDB Atlas o una instancia local configurada como replica set (las operaciones atómicas auditadas usan transacciones).
2. Copiá `backend/distribuidora-server/server/.env.example` como `.env` en esa misma carpeta y configurá `MONGODB_URI` y `JWT_SECRET`.
3. En una terminal: `cd backend/distribuidora-server/server`, `npm install` y `npm run dev`.
4. En otra terminal: `cd frontend`, `npm install` y `npm run dev`.
5. Abrí la URL que indique Vite (por defecto `http://localhost:5173`). Vite reenvía `/api` al servidor en `http://localhost:4000`.

## Despliegue

En Render, configurá `CLIENT_URL=https://distribuidora31.vercel.app`. El backend también permite `http://localhost:5173` para desarrollo local. En Vercel, el frontend usa `https://distribuidora-3qas.onrender.com/api` como API.

## Probar Mercado Pago Checkout Pro

1. Creá una aplicación en Mercado Pago Developers y copiá el Access Token de **Credenciales → Prueba** al `.env` del servidor como `MP_ACCESS_TOKEN=APP_USR-...`. Checkout Pro usa `init_point` también para pagos de prueba; no hay una URL de sandbox separada.
2. En desarrollo local, configurá `APP_URL=http://localhost:5173` y `MP_RETURN_URL=http://localhost:5173/checkout`. `MP_NOTIFICATION_URL` sí requiere la URL HTTPS pública completa del backend, por ejemplo `https://<tu-tunel>/api/payments/webhook`; exponé el puerto 4000 mediante un túnel HTTPS. No pongas la Public Key ni el Access Token en esa URL. En producción, `APP_URL` y ambas URLs deben ser públicas y HTTPS.
3. En la aplicación, abrí **Webhooks → Configurar notificaciones**, seleccioná **Prueba**, ingresá la URL HTTPS pública terminada en `/api/payments/webhook` y activá **Pagos (Payments)**. Este proyecto crea preferencias de Checkout Pro, por eso usa el evento de pagos. Guardá la configuración y copiá la firma secreta a `MP_WEBHOOK_SECRET`. El servidor verifica la firma, guarda el evento para procesarlo en segundo plano y consulta el pago a Mercado Pago antes de confirmar el pedido.
4. Reiniciá el backend, iniciá sesión, agregá productos con stock y elegí **Mercado Pago** en `/checkout`. El navegador volverá a `/checkout`; la pantalla consulta el pedido al backend para mostrar el estado confirmado.

No subas el `.env` ni compartas el Access Token o la clave del webhook. Para aceptar pagos reales, reemplazá el token de prueba por credenciales de producción y usá las URLs HTTPS definitivas. Consultá la [guía oficial de configuración del ambiente](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-preferences/configure-development-enviroment) y la [guía de notificaciones](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/notifications).

## Crear el primer administrador

El registro público crea cuentas de cliente; no permite elegir el rol admin. Para crear el primer administrador, completá `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` (mínimo 12 caracteres) en el `.env` del servidor y ejecutá desde `backend/distribuidora-server/server`:

```powershell
npm run seed:admin
```

El script crea la cuenta o promueve la cuenta existente con ese email, y establece la contraseña indicada. Después ingresá en `/ingresar`; la sección **Administración** aparece en la navegación y abre `/admin`.

## API conectada

- `GET /api/health`: estado del servidor.
- `GET /api/categories`: categorías activas.
- `GET /api/products`: productos activos con variantes y stock disponible.
- `GET /api/products?category=cervezas&search=quilmes`: filtros del catálogo.
- `POST /api/auth/login`: inicio de sesión. El frontend guarda el token y lo envía como `Authorization: Bearer ...`.
- `POST /api/orders`: crea un pedido con precios recalculados por el backend y reserva stock; para `online` genera preferencia Checkout Pro. `POST /api/payments/webhook` valida la firma y consulta el estado directamente a Mercado Pago.
- Las rutas admin bajo `/api/admin` requieren un token admin. Incluyen `GET/POST /categories`, `GET/PATCH/DELETE /categories/:id`, los mismos métodos para `/products`, CRUD anidado en `/products/:productId/variants`, `POST /variants/:variantId/stock` y `GET /variants/:variantId/stock-movements`.
- La administración de pedidos es de solo lectura: `GET /api/admin/orders` lista pedidos activos y `GET /api/admin/orders/:id` devuelve el detalle del pedido activo.

Los precios se excluyen para visitantes y se devuelven al iniciar sesión. Para que el catálogo tenga productos, cargá documentos activos en `categories`, `products` y `variants`; las variantes necesitan SKU, etiqueta, precio y referencia a un producto. Las claves de `price` siguen protegidas por defecto en Mongoose.

Si importaste un CSV directamente en la colección `products` y quedaron ahí campos como `category` (texto), `sku`, `label` o `price`, el catálogo no los puede usar con el esquema actual. Desde `backend/distribuidora-server/server`, ejecutá `npm run catalog:normalize-imported` para revisar los documentos que se convertirían. Si el resumen coincide con lo esperado, ejecutá `npm run catalog:normalize-imported -- --apply`; el comando asocia las categorías y guarda cada presentación en `variants`. Las categorías `Aguas` y `Aperitivos` se asocian con `Agua` y `Alcohol` si esas categorías existen y están activas. El stock conservado será el que tuviera el documento importado.

## Páginas del frontend

- `/`: inicio.
- `/catalogo`, `/carrito`, `/checkout`, `/mis-pedidos`, `/mi-cuenta` (perfil y contraseña; requiere iniciar sesión).
- `/ingresar` y `/registro`.
- `/admin`, `/admin/productos`, `/admin/pedidos`, `/admin/stock`, `/admin/clientes` y `/admin/clientes/:id` para la ficha completa de cada cliente (requieren cuenta admin).

Las eliminaciones de catálogo son bajas lógicas para conservar referencias. Las variaciones de stock deben enviarse como un delta firmado y un motivo; el backend no permite cambiar `stock` con un PATCH genérico y registra cada ajuste con el usuario admin. Los ajustes auditados, la creación de pedidos y las reservas de stock usan transacciones MongoDB, así que la base debe ser Atlas o una instancia configurada como replica set. El detalle de pedido en el panel se puede imprimir o guardar en PDF desde el diálogo de impresión del navegador.
