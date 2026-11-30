# 🌈 MundoWeb - Sistema de Gestión de Centro de Estimulación

Sistema monolítico full-stack para la gestión administrativa y académica del "Centro de Estimulación Temprana Mundo de Colores". Permite administrar niños, apoderados, matrículas, asistencia, pagos y solicitudes de vacantes.

## 🛠️ Tecnologías Utilizadas
*   **Frontend:** React 18, Vite, React Router, CSS3.
*   **Backend:** Node.js, Express, JWT (Autenticación), Bcrypt.
*   **Base de Datos:** PostgreSQL.
*   **Herramientas:** Nodemon, Concurrently.

## 📋 Requisitos Previos
Asegúrate de tener instalado en tu computadora:
1.  [Node.js](https://nodejs.org/) (v18 o superior).
2.  [PostgreSQL](https://www.postgresql.org/) (v14 o superior).
3.  [Git](https://git-scm.com/).

## 🚀 Guía de Instalación Paso a Paso

### 1. Clonar el repositorio
```bash
git clone https://github.com/tu-usuario/Proyecto_MundoWeb.git
cd Proyecto_MundoWeb

## Base de datos de prueba
1. Crear la base de datos:
   createdb -U postgres mundoweb_db

2. Cargar estructura y datos:
   psql -U postgres -d mundoweb_db -f db/mundoweb_db.sql