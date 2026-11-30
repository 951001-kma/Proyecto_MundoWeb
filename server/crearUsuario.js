const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
require('dotenv').config();

//require('dotenv').config({ path: './server/.env' }); // O './.env' depende de donde lo tengas

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: String(process.env.DB_PASSWORD),
  port: process.env.DB_PORT,
});

async function crear() {
  const passwordPlana = 'admin123'; // La contraseña que usarás en el login
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(passwordPlana, salt);

  // Insertamos el usuario administrador (id_rol = 1, según tu script SQL)
  await pool.query(
    `INSERT INTO usuarios (id_rol, nombres, apellidos, email, password_hash) 
     VALUES (1, 'Administrador', 'MundoWeb', 'admin@mundoweb.com', $1)`,
    [hash]
  );
  
  console.log('Usuario creado con éxito. Correo: admin@mundoweb.com, Contraseña: admin123');
  process.exit(0);
}

crear();