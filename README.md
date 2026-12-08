# Vivelas - Aplicación de E-Commerce Fullstack

Sistema de gestión de tienda online. Cuenta con un backend en **Node.js + Express + TypeORM** y un frontend en **React + Vite**.

## 📋 Tabla de Contenidos

- [Requisitos Previos](#requisitos-previos)
- [Instalación](#instalación)
- [Ejecución del Proyecto](#ejecución-del-proyecto)
- [Configuración de Variables de Entorno](#configuración-de-variables-de-entorno)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Arquitectura](#arquitectura)
- [Autenticación y Autorización](#autenticación-y-autorización)
- [Testing](#testing)
- [Scripts Disponibles](#scripts-disponibles)
- [Endpoints de la API](#endpoints-de-la-api)

---

## Requisitos Previos

Antes de instalar, asegurate de tener:

- **Node.js** >= 20.x (Descargar desde [nodejs.org](https://nodejs.org))
- **npm** >= 8.x 
- **MySQL** >= 5.7 (Descargar desde [mysql.com](https://dev.mysql.com/downloads/mysql/))
- **Git** 

### Verificar instalación:
```bash
node --version
npm --version
mysql --version
```

---

## Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/Enri3/fullstack-DSW.git
cd fullstack-DSW
```

### 2. Instalar dependencias del Backend

```bash
cd back
npm install
```

### 3. Instalar dependencias del Frontend

```bash
cd ../front
npm install
```

---

## Configuración de Variables de Entorno

### Backend - Crear archivo `.env` en la carpeta `back/`

```bash
# Base de datos
HOST=localhost
DB_PORT=3306
USER=root
PASSWORD=tu_contraseña_mysql
DATABASE=vivelas

# Environment (local usa MySQL; si no, se usa PostgreSQL con DATABASE_URL)
ENVIRONMENT=local

# URL Front
URL_FRONT=http://localhost:5173

# URL Back (para las URLs de vuelta y el webhook de Mercado Pago)
URL_BACK=http://localhost:4000

# JWT
JWT_SECRET=tu_clave

# Mercado Pago
MP_ACCESS_TOKEN=tu_token_mercadopago

# Puerto del servidor
PORT=4000
```

### Frontend - Crear archivo `.env` en la carpeta `front/`

```bash
# URL Back
VITE_URL_BACK=http://localhost:4000/
```

### 3. Crear base de datos MySQL

Abrir MySQL y ejecutar:

```sql
CREATE DATABASE vivelas;
```

Luego importar el esquema:

```bash
mysql -u root -p vivelas < vivelas.sql
```

## Ejecución del Proyecto

### Opción 1: Ejecutar Backend y Frontend en terminales separadas

**Terminal 1 - Backend (puerto 4000):**
```bash
cd back
npm run dev
```

**Terminal 2 - Frontend (puerto 5173):**
```bash
cd front
npm run dev
```

Luego acceder a: **http://localhost:5173**

### Opción 2: Construir para producción

**Backend:**
```bash
cd back
npm run build
npm start
```

**Frontend:**
```bash
cd front
npm run build
npm run preview
```

---

## Estructura del Proyecto

```
fullstack-DSW/
├── back/
│   ├── src/
│   │   ├── controllers/      # Lógica de negocios
│   │   ├── routes/           # Definición de endpoints
│   │   ├── middleware/       # Autenticación, autorización y validaciones
│   │   ├── entidades/        # Entidades de TypeORM (tablas)
│   │   ├── services/         # Cálculo de precios con descuentos
│   │   ├── tests/unit/       # Tests unitarios
│   │   ├── database.ts       # Configuración de BD
│   │   └── index.ts          # Entrada del servidor
│   ├── package.json
│   ├── tsconfig.json
│   └── jest.config.js
├── front/
│   ├── src/
│   │   ├── pages/            # Componentes de páginas
│   │   ├── components/       # Componentes reutilizables
│   │   ├── services/         # Llamadas a API
│   │   ├── types/            # Interfaces TypeScript
│   │   ├── assets/           # Imágenes, CSS
│   │   ├── utils/            # Funciones auxiliares
│   │   ├── App.jsx           # Componente raíz
│   │   └── main.jsx          # Punto de entrada
│   ├── tests/                # Tests unitarios y E2E
│   ├── package.json
│   └── vite.config.js
├── entidades/fotosProductos/ # Imágenes de productos subidas (se crea al iniciar el back)
├── vivelas.sql               # Script SQL inicial
└── README.md                 # Este archivo
```

---

## Arquitectura

### Sistema de Capas (Backend)

```
HTTP Request
    ↓
Routes 
    ↓
Middleware 
    ↓
Controllers
    ↓
Database
    ↓
MySQL
```

### Frontend - Componentes

- **Pages**: Vistas principales (Login, Admin, Carrito, etc.)
- **Components**: Elementos reutilizables (Header, Footer, ProtectedRoute)
- **Services**: Llamadas HTTP a la API
- **Types**: Interfaces de datos

---

## Autenticación y Autorización

### Niveles de Acceso

El sistema cuenta con **2 niveles de usuario**:

| Tipo | ID | Permisos |
|------|----|-----------| 
| **Admin** | 1 | Ver/crear/editar/borrar productos, descuentos, pedidos; ver todos los clientes |
| **Cliente** | 2, 3, 4 | Ver productos, carrito, historial de pedidos, editar perfil (inicial, intermedio y premium: 0 %, 5 % y 10 % de descuento) |

### Flujo de Autenticación

1. Usuario se registra/loguea con email y contraseña
2. Backend valida y genera JWT con `jsonwebtoken + bcrypt`
3. Frontend almacena token en `localStorage`
4. Cada request a API incluye: `Authorization: Bearer <token>`
5. Backend verifica token en middleware `verificarToken`
6. Si es ruta de admin, middleware `verificarAdmin` verifica `idTipoCli === 1`

### Rutas Protegidas

**Solo Autenticados (cliente + admin):**
- GET `/pedidos/cliente/:idCli` y GET/PUT/DELETE `/pedidos/:idPedido` (solo el dueño del pedido o el admin)
- POST `/pedidos` (el pedido se crea a nombre del cliente del token)

**Solo Admin:**
- POST/PUT/DELETE `/productos` (crear, editar, borrar)
- GET `/pedidos/` (ver todos)
- POST/DELETE `/descuentos`

**Públicas:**
- GET `/productos` (catálogo)
- GET `/productos/:idProd` (detalle)
- POST `/auth/register`, `/auth/login`

---

## Testing

### Backend - Tests Unitarios e Integración

```bash
cd back

# Ejecutar todos los tests
npm test

# Modo watch (reejecutar al cambiar archivos)
npm run test:watch

# Cobertura de código
npm run test:coverage
```

**Dónde están:**
- `back/src/tests/unit/` - Tests unitarios de controladores, middlewares y servicio de precios

### Frontend - Tests Unitarios y E2E

```bash
cd front

# Ejecutar tests
npm test

# Modo watch
npm run test:watch

# UI visual
npm run test:ui
```

**Dónde están:**
- `front/src/tests/unit/` - Tests unitarios (authService, cartService, buscador, ProtectedRoute)
- `front/src/tests/e2e/` - Flujos de login y compra

---

## Endpoints de la API

### Autenticación (Auth)

```
POST   /auth/register              Registrar nuevo cliente
POST   /auth/login                 Iniciar sesión
PUT    /auth/edit                  Editar perfil (protegido)
PUT    /auth/cambiar-password      Cambiar contraseña (protegido)
DELETE /auth/eliminar-multiple     Eliminar clientes (solo admin)
GET    /auth/getAllClientes        Listar clientes (solo admin)
POST   /auth/buscarClienteFiltro   Buscar clientes por nombre o email (solo admin)
PUT    /auth/dar-de-alta-multiple  Dar de alta clientes (solo admin)
PUT    /auth/cambiar-tipo-multiple Cambiar el tipo de clientes (solo admin)
```

### Productos

```
GET    /productos                  Listar todos (público)
GET    /productos/:idProd          Detalle de producto (público)
POST   /productos                  Crear producto (solo admin)
PUT    /productos/update/:idProd   Editar producto (solo admin)
DELETE /productos/:idProd          Borrar producto (solo admin, baja lógica)
GET    /productos/enAlta           Listar productos no dados de baja (público)
POST   /productos/buscarProductoPorNombre  Buscar productos por nombre (público)
PUT    /productos/darDeAlta/:idProd        Dar de alta un producto (solo admin)
```

### Pedidos

```
GET    /pedidos                    Listar todos (solo admin)
GET    /pedidos/:idPedido          Detalle de pedido (protegido)
GET    /pedidos/cliente/:idCli     Pedidos del cliente (protegido)
POST   /pedidos                    Crear pedido (protegido)
PUT    /pedidos/:idPedido          Actualizar estado (protegido)
DELETE /pedidos/:idPedido          Eliminar pedido (protegido)
GET    /pedidos/cliente/:idCli/enCarrito          Pedido en carrito del cliente (protegido)
PUT    /pedidos/:idPedido/productos/:idProd       Cambiar cantidad de un producto en el carrito (protegido)
POST   /pedidos/crear-preferencia/:idPedido       Crear preferencia de Mercado Pago (protegido)
POST   /pedidos/webhook                           Aviso de pago de Mercado Pago
```

### Descuentos

```
GET    /descuentos/getAllProd      Listar todos (público)
POST   /descuentos/add             Crear descuento (solo admin)
DELETE /descuentos/delete          Eliminar descuento (solo admin)
POST   /descuentos/buscDescFilt    Buscar descuentos vigentes (público)
```

### Tipos de cliente

```
GET    /tipo_usuarios                      Listar tipos de cliente (público)
GET    /tipo_usuarios/obtener/:idTipoCli   Nombre de un tipo de cliente (público)
```

La documentación completa de la API está en Swagger: `http://localhost:4000/api-docs`.
---

## Datos de Prueba

### Crear usuario de prueba en frontend:
1. Ir a `/register`
2. Completar formulario
3. Automáticamente se crea con `idTipoCli = 2` (cliente)

### Admin (para testing):
Registrá un usuario normal desde `/register` y después, en MySQL, pasalo a admin:
```sql
UPDATE clientes SET idTipoCli = 1 WHERE email = 'admin@test.com';
```
Cerrá sesión y volvé a entrar para que el token tenga el tipo nuevo.
---

## Tecnologías Utilizadas

### Backend
- **Node.js** - Runtime de JavaScript
- **Express** - Framework web
- **TypeORM** - ORM para base de datos
- **MySQL** - Base de datos relacional
- **PostgreSQL** - Base de datos en producción
- **JWT** - Autenticación por tokens
- **bcrypt** - Hash de contraseñas
- **Multer** - Subida de imágenes de productos
- **Google reCAPTCHA** - Verificación en registro y login
- **Mercado Pago** - Pagos online
- **Swagger** - Documentación de la API
- **TypeScript** - Tipado seguro
- **Jest** - Testing
- **Nodemon** - Recarga automática en desarrollo

### Frontend
- **React 19** - Librería de UI
- **Vite** - Bundler moderno
- **React Router** - Enrutamiento
- **TypeScript** - Tipado seguro
- **Vitest** - Testing
- **Testing Library** - Tests de componentes
- **ESLint** - Linting

### Deploy
- **Docker** y **GitHub Actions** - Contenedores y deploy automático

---

