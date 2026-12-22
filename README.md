# MiniCarteraDeCreditos

Aplicación web y API REST para la gestión de una cartera de créditos, construida con **Next.js (App Router)**, **React**, **TypeScript** y **MySQL**.

## Requisitos previos

Para levantar el proyecto en tu equipo necesitas tener instalado:

- **Node.js** (v18 o superior, recomendado v20+) y **npm**
- **Docker y Docker Compose** *(opción recomendada para levantar MySQL automáticamente con las migraciones)*, **o** una instancia local de **MySQL 8.x**

## Cómo levantar la base de datos

### Opción 1: Con Docker Compose (recomendada)

El archivo `docker-compose.yml` levanta un contenedor **MySQL 8.4** en el puerto `3306` y ejecuta automáticamente los scripts de `database/migrations/` al iniciar por primera vez:

```bash
docker compose up -d
```

Esto crea la base de datos `mini_cartera_db` con las tablas y los datos de prueba (`001_create_credit_tables.sql` y `002_insert_sample_data.sql`).

### Opción 2: Con MySQL local (sin Docker)

Si ya tienes MySQL instalado en tu equipo, ejecuta los scripts SQL en orden:

```bash
mysql -u root -p < database/migrations/001_create_credit_tables.sql
mysql -u root -p < database/migrations/002_insert_sample_data.sql
```

## Variables de entorno

Crea un archivo `.env` en la raíz del proyecto a partir de `.env.example`:

```bash
cp .env.example .env
```

Si usaste **Docker Compose**, configura `DATABASE_URL` en `.env` con las credenciales definidas en `docker-compose.yml`:

```env
DATABASE_URL=mysql://mini_cartera_db:mipassadmin@localhost:3306/mini_cartera_db
```

Si usas **MySQL local**, reemplaza el usuario y la contraseña por los de tu instancia local.

## Cómo levantar el aplicativo (Visual y API)

1. Instala las dependencias:

```bash
npm install
```

2. Inicia el servidor de desarrollo:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the result.

Con esto quedan activos tanto la interfaz visual como los endpoints de la API REST bajo `/api/...`.

## Estructura del proyecto

```text
database/
└── migrations/     # Scripts SQL (esquema, datos de prueba y consultas)
src/
├── app/            # Next.js App Router (páginas y endpoints API)
├── components/     # Componentes React de la interfaz
├── config/         # Configuration (conexión MySQL y entorno)
├── data/           # Acceso a MySQL
├── services/       # Reglas de negocio
├── tests/          # Pruebas
├── types/          # Type definitions
├── utils/          # Utilities
└── validators/     # Validators
```

## Evidencias de diseño e implementación

### Arquitectura y alcance del sistema
![Arquitectura y alcance del sistema](evidencias/shapes%20at%2026-12-22%2015.55.26.png)

### Modelo de datos (Diagrama de clases)
![Modelo de datos](evidencias/download.png)
