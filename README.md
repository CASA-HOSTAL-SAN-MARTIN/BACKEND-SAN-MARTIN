# 🏠 Casa Estudiantil San Martín — Backend

API REST del sistema de gestión de la **Casa Estudiantil San Martín**. Centraliza el control de aspirantes, residentes, asignación de camas, contratos, pagos, becas, inventario, mantenimiento, incidentes y visitas.

> Este repositorio contiene **solo el backend**. La interfaz de usuario está en el repositorio de frontend de la misma organización.

---

## 📌 Descripción

La Casa Estudiantil San Martín es una residencia universitaria mixta ubicada en la Carrera 12 # 21-45, barrio Centro de Pereira, para estudiantes de pregrado (principalmente foráneos) vinculada a la Universidad del Otún a través de su oficina de Bienestar Universitario. El inmueble pertenece a la Fundación San Martín de Porres. Cuenta con tres pisos y un sótano de lavado, con **24 habitaciones dobles y 48 camas**. Por reglamento, el piso 1 es para mujeres, el piso 2 para hombres y el piso 3 para casos especiales. Hay 3 cupos de beca de alojamiento pagados por la Universidad.

la operación es manual y fragmentada: **dos listas de Excel que no coinciden** (`Camas_Fundacion.xlsx` y `Espera_Bienestar.xlsx`), solicitudes por Google Forms y WhatsApp, pagos a una cuenta personal, reportes de daños en chats y libretas, y visitas en un cuaderno. Esa falta de una "verdad única" ya causó incidentes, como la **doble asignación de la cama 1-A** (enero de 2026) y disputas por daños que no tenían evidencia fotográfica.

## 🎯 Propósito

- Digitalizar y centralizar la administración de la casa estudiantil.
- Garantizar que las reglas de negocio se cumplan siempre (género por piso, cama disponible, autorización de menores, tope de reparaciones, etc.).
- Dar trazabilidad completa: quién hizo qué y cuándo (auditoría).
- Reducir errores, pérdidas de información y tiempos de gestión.

## 🧭 Alcance

**Incluye**
- Autenticación, roles y permisos.
- Solicitudes de ingreso, lista de espera y priorización de aspirantes.
- Gestión de residentes y acudientes (con autorización para menores de edad).
- Estructura física: pisos, habitaciones y camas, con estado de cada cama (disponible, ocupada, bloqueada).
- Asignación de camas y su historial, incluyendo el receso intersemestral.
- Contratos y liquidación del depósito.
- Pagos (con comprobante), becas y su conciliación.
- Inventario de entrada y salida (check-in / check-out) con evidencia fotográfica y firma digital.
- Reportes de mantenimiento con estados, prioridad y autorización de gastos mayores.
- Registro de incidentes y de visitas.
- Historial de auditoría y reportes administrativos.

**No incluye**
- Pasarela de pagos en línea (los pagos se registran con su comprobante).
- Aplicación móvil nativa.
- Módulos ajenos a la operación de la casa (nómina, contabilidad general de la institución).

## 👥 Actores del sistema

| Rol | Responsabilidad principal |
|---|---|
| Administrador del sistema | Crea usuarios, asigna roles y permisos, soporte técnico de primer nivel |
| Coordinación de Bienestar (Patricia Rincón) | Selección de aspirantes, convivencia, becas y reportes |
| Administración de la Fundación (Jorge Medina) | Contratos, cartera y autorización de reparaciones mayores |
| Monitora (Camila Restrepo) | Check-in, check-out, rondas, convivencia e incidentes |
| Técnico de mantenimiento (Álvaro Gómez) | Atiende y actualiza los reportes de daños |
| Portería nocturna (Don Raúl) | Control de acceso y registro de visitas |
| Contabilidad de la Fundación (Yolanda) | Cierre contable de ingresos y egresos |
| Aspirante / Residente | Solicitud de cupo, consulta de su cama, contrato y pagos, reporte de daños |
| Acudiente | Pagador y responsable legal; autoriza la estancia de menores |

## 📏 Reglas de negocio principales

- Un usuario puede tener más de un rol (relación muchos a muchos).
- Un piso tiene un género asignado (femenino, masculino o mixto); no se puede asignar una cama que lo incumpla.
- Una cama solo puede estar asignada a un residente a la vez; una cama bloqueada no se puede asignar.
- Una cama no puede quedar doblemente asignada: la asignación se hace con bloqueo transaccional.
- Los menores de edad requieren autorización del acudiente para firmar contrato.
- Las reparaciones por encima de **$80.000** requieren autorización del administrador de la Fundación antes de ejecutarse.
- Todo cambio relevante queda en el historial de auditoría.
- Las fotos y comprobantes se guardan en almacenamiento externo; en la base de datos solo se guarda la URL.

## 🗂️ Modelo de datos

Entidades: `ROL`, `USUARIO`, `HISTORIAL_AUDITORÍA`, `ACUDIENTE`, `ASPIRANTE`, `ESTUDIANTE_RESIDENTE`, `PISO`, `HABITACIÓN`, `CAMA`, `ASIGNACIÓN_CAMA`, `CONTRATO`, `BECA`, `PAGO`, `INVENTARIO`, `FOTO_INVENTARIO`, `REPORTE_MANTENIMIENTO`, `REGISTRO_INCIDENTES` y `REGISTRO_VISITAS`.

El diagrama entidad-relación completo está en `docs/mer_casa_estudiantil_final.png`.

Campos con valores fijos (ENUM): estado de cama, concepto y método de pago, estado de pago, estado y prioridad de reportes, tipo de registro de inventario, tipo de asignación, estado del depósito, estado de conciliación de becas, género del piso, estado de solicitud y operación de auditoría.

## 🛠️ Tecnologías

Definidas en el SRS (RNF-09):

- **Lenguaje y entorno:** Node.js + TypeScript
- **Framework:** NestJS (arquitectura modular en capas)
- **Base de datos:** MySQL
- **Autenticación:** JWT
- **Almacenamiento de archivos:** servicio externo de objetos (S3 / Cloudflare R2)
- **Documentación de la API:** Swagger / OpenAPI

## 🏗️ Arquitectura

API REST por capas: controladores → servicios → repositorios/ORM → base de datos. Cada módulo (usuarios, camas, pagos, inventario, etc.) es independiente y expone sus propios endpoints. La autorización se aplica por rol en cada ruta.

```
src/
├── auth/            # login, JWT, guards por rol
├── usuarios/
├── aspirantes/
├── residentes/
├── alojamiento/     # pisos, habitaciones, camas, asignaciones
├── contratos/
├── pagos/           # pagos y becas
├── inventario/
├── mantenimiento/
├── incidentes/
├── visitas/
├── auditoria/
└── common/          # enums, filtros, utilidades
```

## 🚀 Instalación y ejecución

**Requisitos:** Node.js 18+, npm y una base de datos MySQL en ejecución.

```bash
# 1. Clonar el repositorio
git clone <URL-del-repositorio-backend>
cd <carpeta-del-repositorio>

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env

# 4. Ejecutar en desarrollo
npm run start:dev
```

La API queda disponible en `http://localhost:3000` y la documentación en `http://localhost:3000/api/docs`.

### Variables de entorno

| Variable | Descripción |
|---|---|
| `PORT` | Puerto de la API |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Conexión a la base de datos |
| `JWT_SECRET` | Clave para firmar los tokens |
| `JWT_EXPIRES_IN` | Duración del token |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE` | Servidor SMTP y conexión segura |
| `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` | Cuenta SMTP, contraseña de aplicación y remitente |
| `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`, `STORAGE_ENDPOINT` | Almacenamiento externo de archivos |

> ⚠️ Nunca subas el archivo `.env` al repositorio.

### Esquema inicial de base de datos

La aplicación usa `synchronize: false` para evitar cambios automáticos en la base de datos.
Ejecuta el script de solicitudes antes de iniciar la API:

```bash
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/001_create_solicitudes.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/002_create_aspirantes.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/003_create_lista_espera.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/004_create_asignaciones_cama.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/005_create_contratos.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/006_create_pagos.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/007_create_camas.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/008_enforce_single_active_assignment.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/009_create_auth.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/010_link_applicants_and_password_setup.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/011_add_solicitud_radicado.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/012_create_check_in_inventario.sql
```

Después de aplicar los esquemas base hasta el 012, ejecuta los scripts 013 a 025 en este orden para crear los módulos integrados:

```bash
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/013_create_mantenimiento_reportes.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/014_create_check_out_inventario.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/015_create_becas.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/016_create_reportes_danos.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/017_create_auditoria_and_integrity.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/018_create_mantenimiento.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/019_extend_becas_management.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/020_create_incidentes.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/021_extend_check_in_frontend_contract.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/022_extend_mantenimiento_damage_reports.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/023_normalize_legacy_aspirantes.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/024_link_aspirantes_to_users.sql
mysql -h localhost -P 3306 -u root -p casa_estudiantil < database/schema/025_soft_retire_applicants.sql
```

El script `017` muestra posibles duplicados que deben resolverse antes de crear índices únicos. El esquema `019` integra los campos de becas existentes con la gestión de giros e historial. Los scripts `021` y `022` modifican tablas existentes; no los vuelvas a ejecutar sobre una base que ya recibió esos cambios. El script `023` adapta de forma aditiva el esquema antiguo de aspirantes y conserva como no registrado cualquier promedio histórico que no exista. El script `024` vincula la ficha de aspirante con su cuenta y es necesario para habilitar el perfil personal y la lista de espera automática. El script `025` habilita las bajas lógicas de solicitudes y aspirantes, guardando el motivo y ampliando las operaciones de auditoría.

El script `011_add_solicitud_radicado.sql` asigna un radicado público a las solicitudes existentes y agrega un índice único. Ejecútalo una sola vez en bases que ya tienen aplicados los scripts anteriores.

Al enviar una solicitud, la persona recibe un radicado con formato `SM-AAAA-XXXXXXXXXX` por correo. Puede consultar el estado con `POST /api/solicitudes/consultar-estado`, enviando radicado y correo; la respuesta contiene solo radicado, estado y fecha. Al aprobar la solicitud, el sistema envía el enlace de un solo uso para activar el acceso. Una cuenta ligada a una solicitud pendiente no puede configurar contraseña ni iniciar sesión.

Los scripts iniciales `001` a `010` pueden ejecutarse nuevamente sin duplicar las tablas. El script `007_create_camas.sql` crea las tablas de habitaciones y camas, y registra las 24 habitaciones con sus 48 camas disponibles.

La API de camas permite consultar todas las camas, filtrar por estado con `GET /api/camas?estado=disponible`, consultar una cama con `GET /api/camas/:id` y actualizar su estado con `PATCH /api/camas/:id/estado` enviando, por ejemplo, `{ "estado": "ocupado" }`. Los estados válidos son `disponible`, `ocupado` y `bloqueado`.

La API `POST /api/asignaciones` recibe `estudianteId` y `camaId`, valida y bloquea la cama dentro de una transacción, registra la asignación activa y la marca como ocupada. `GET /api/asignaciones/:id` consulta una asignación. El script `008_enforce_single_active_assignment.sql` añade la restricción de una sola asignación activa por cama; ejecútalo después del script de camas.

La API de check-in e inventario inicial (`012_create_check_in_inventario.sql`) expone `POST /api/check-in` para registrar el ingreso con estudiante, habitación, fecha de ingreso y elementos con su estado inicial, `GET /api/check-in/:id` para consultar el registro completo y `POST /api/check-in/:id/evidencias` para adjuntar fotografías (archivos `multipart/form-data` o URLs externas).

### Autenticación y acceso por roles

Los scripts `009_create_auth.sql` y `010_link_applicants_and_password_setup.sql` crean las cuentas, roles, vínculos a solicitudes y credenciales de un solo uso. Para iniciar sesión se envía `POST /api/auth/login` con `{ "identificador": "documento-o-correo", "contrasena": "..." }`; la respuesta incluye `accessToken` de tipo Bearer y los roles asociados. `GET /api/auth/me` devuelve la identidad y los roles actuales. `POST /api/auth/logout` invalida todos los tokens activos de esa cuenta incrementando su versión. Los tokens también expiran según `JWT_EXPIRES_IN`, y la cuenta y sus roles se vuelven a validar en cada solicitud protegida.

El endpoint público para registrar solicitudes (`POST /api/solicitudes`) crea en una transacción la cuenta inactiva del aspirante y la vincula al radicado. Al aprobar la solicitud, el sistema envía al correo registrado el usuario (el propio correo) y un enlace de un solo uso, válido por una hora, para que la persona cree su contraseña. No se envían contraseñas en texto plano; el enlace se guarda en la base de datos solo como hash y se puede usar una vez. La persona autenticada consulta exclusivamente su solicitud con `GET /api/solicitudes/mia`. Personal con rol `ADMIN_SISTEMA` o `COORDINACION_BIENESTAR` puede listar solicitudes y cambiar su estado con `PATCH /api/solicitudes/:id/estado`; el flujo permite pasar de pendiente a revisión y de revisión a aprobada o rechazada.

Para enviar los enlaces, configura `FRONTEND_URL` con una dirección alcanzable por el aspirante, además de `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM` y, cuando el proveedor lo requiera, `SMTP_USER` y `SMTP_PASSWORD` en `.env`. También se pueden restablecer contraseñas mediante `POST /api/auth/password/recovery` y `POST /api/auth/password/setup`; la respuesta de recuperación no revela si existe una cuenta para ese correo o documento.

Administración y coordinación pueden dar de baja una solicitud aprobada con `POST /api/solicitudes/:id/baja` o una ficha con `POST /api/aspirantes/:id/baja`, enviando `{ "motivo": "..." }`. La operación es lógica y transaccional: conserva los registros, archiva la solicitud, retira la entrada de lista de espera, desactiva la cuenta y registra auditoría. Si la persona tiene una asignación de cama activa, la baja se rechaza hasta registrar su salida. Aplica el script `025_soft_retire_applicants.sql` antes de usar estos endpoints.

Solo `ADMIN_SISTEMA` puede eliminar permanentemente solicitudes aprobadas, rechazadas o canceladas con `DELETE /api/solicitudes/:id`, y fichas inactivas con `DELETE /api/aspirantes/:id`. La eliminación incluye la cuenta de aspirante y la solicitud vinculada cuando corresponda, y deja registro de auditoría. Se bloquea si la ficha está activa, tiene historial de asignaciones, contratos, pagos, becas, check-in o incidentes, si la cuenta tiene otros roles o si el usuario aparece como responsable de reportes. `GET /api/aspirantes?incluirBaja=true` incluye fichas inactivas para que administración pueda gestionarlas.

Consultar solicitudes, gestionar aspirantes y lista de espera requiere `ADMIN_SISTEMA` o `COORDINACION_BIENESTAR`; contratos y pagos requieren `ADMIN_SISTEMA`, `ADMIN_FUNDACION` o `CONTABILIDAD`; asignaciones requieren `ADMIN_SISTEMA`, `COORDINACION_BIENESTAR`, `ADMIN_FUNDACION` o `MONITORA`. Consultar camas requiere autenticación; actualizar su estado está limitado a administración. Esta matriz es inicial porque la issue no contiene una matriz de permisos completa.

Los valores guardados en `usuarios.password_hash` son hashes bcrypt; las contraseñas nunca se almacenan en texto plano. Después de ejecutar el esquema, crea el primer administrador con `npm run auth:bootstrap-admin` desde una terminal interactiva. El comando solicita correo y contraseña oculta, y se niega a crear una cuenta si ya existe un `ADMIN_SISTEMA`. A partir de ese momento, un administrador autenticado puede crear cuentas de personal con `POST /api/usuarios` y asignarles uno o varios roles. El alta devuelve únicamente el identificador, correo, roles y estado; no expone el hash.

Ejemplo de alta (enviar el token del administrador en `Authorization: Bearer <token>`):

```json
{
  "correo": "contabilidad@casaestudiantil.co",
  "contrasena": "una-clave-de-al-menos-12",
  "roles": ["CONTABILIDAD"]
}
```

### Scripts

| Comando | Acción |
|---|---|
| `npm run start:dev` | Servidor en modo desarrollo |
| `npm run build` | Compilar para producción |
| `npm run start:prod` | Ejecutar la versión compilada |
| `npm run test` | Pruebas unitarias |
| `npm run lint` | Revisar el estilo del código |

## 🔒 Seguridad

- Contraseñas almacenadas con hash (nunca en texto plano).
- Acceso por roles y permisos en cada endpoint.
- Validación de datos de entrada.
- Auditoría de operaciones de creación, modificación y eliminación.
- Copias de seguridad periódicas de la base de datos.

El procedimiento de respaldo diario con el Programador de tareas de Windows y la prueba de restauración están descritos en [database/backup/PROCEDIMIENTO.md](./database/backup/PROCEDIMIENTO.md).

## 🤝 Flujo de trabajo del equipo

- Rama principal: `main` (protegida). Desarrollo en `develop`.
- Cada tarea en una rama propia: `feature/nombre-corto` o `fix/nombre-corto`.
- Commits claros y en presente (por ejemplo: `feat: agrega bloqueo de cama`).
- Todo cambio entra a `develop` mediante *Pull Request* revisado por al menos un compañero.

## 👨‍💻 Equipo de Backend

**Equipo Los Insanidi**

- Jonier Rendon Chamorro
- Jamilton Jhony Rueda Legarda
- Jaider Candelo
