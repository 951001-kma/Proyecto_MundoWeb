require('dotenv').config({ path: './server/.env' });

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const express = require('express');
const cors = require('cors');
const { Pool } = require('pg'); // Importamos el Pool de pg

const app = express();
app.use(cors());
app.use(express.json());

// Configuración de la conexión a PostgreSQL
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: String(process.env.DB_PASSWORD),
  port: process.env.DB_PORT,
});

// Buscamos la clave en las variables de entorno
const JWT_SECRET = process.env.JWT_SECRET;

// Validación de seguridad (opcional pero recomendada)
if (!JWT_SECRET) {
  console.error("❌ ERROR FATAL: La variable JWT_SECRET no está definida en el archivo .env");
  process.exit(1);
}



// Endpoint de Login
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Buscar al usuario por email
    const result = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const usuario = result.rows[0];

    // 2. Verificar la contraseña
    const passwordValida = await bcrypt.compare(password, usuario.password_hash);
    
    if (!passwordValida) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    // 3. Generar el Token JWT
    const token = jwt.sign(
      { id: usuario.id_usuario,
        email: usuario.email,
        id_rol: usuario.id_rol
      }, 
      JWT_SECRET, 
      { expiresIn: '2h' } // El token dura 2 horas
    );

    // 4. Devolver el token y los datos básicos del usuario
    res.json({
      token,
      usuario: {
        id: usuario.id_usuario,
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        email: usuario.email,
        id_rol: usuario.id_rol
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});


// Middleware para verificar el token
const verificarToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Formato: "Bearer <token>"

  if (!token) {
    return res.status(401).json({ error: 'Acceso denegado. Token no proporcionado.' });
  }

  try {
    const verificado = jwt.verify(token, JWT_SECRET);
    req.usuario = verificado; // Guardamos los datos del usuario en la petición
    next();
  } catch (error) {
    res.status(403).json({ error: 'Token inválido o expirado.' });
  }
};

// Middleware para verificar roles
const verificarRol = (rolesPermitidos) => {
  return (req, res, next) => {
    // req.usuario viene del middleware verificarToken
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.id_rol)) {
      return res.status(403).json({ error: 'Acceso denegado. No tienes permisos suficientes.' });
    }
    next();
  };
};


// --- ENDPOINTS DE ASISTENCIA ---



// --- RUTAS PROTEGIDAS ---
// 1. Obtener la asistencia de una fecha específica para un grupo
app.get('/api/asistencia/grupo/:id_grupo/fecha/:fecha', verificarToken, verificarRol([1, 2]), async (req, res) => {
  const { id_grupo, fecha } = req.params;
  
  try {
    const query = `
      SELECT 
        n.id_nino,
        n.nombres || ' ' || n.apellidos AS nombre_completo,
        a.id_asistencia,
        COALESCE(a.estado_asistencia::text, 'presente') AS estado_asistencia,
        a.hora_registro,
        a.observacion
      FROM ninos n
      INNER JOIN matriculas m ON m.id_nino = n.id_nino 
      LEFT JOIN asistencias a ON a.id_nino = n.id_nino AND a.fecha = $2
      WHERE m.id_grupo = $1 AND m.estado_matricula = 'activa'
      ORDER BY n.apellidos ASC, n.nombres ASC
    `;
    
    const result = await pool.query(query, [id_grupo, fecha]);
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Error en el servidor');
  }
});

// 2. Guardar la asistencia del día
app.post('/api/asistencia', verificarToken, verificarRol([1, 2]), async (req, res) => {
  // Recibimos: { id_grupo, fecha, id_usuario_registra, registros: [{ id_nino, estado_asistencia, observacion }] }
  const { id_grupo, fecha, id_usuario_registra, registros } = req.body;
  
  try {
    await pool.query('BEGIN');

    for (const reg of registros) {
      // Como la tabla asistencias tiene un UNIQUE (id_nino, fecha), usamos ON CONFLICT para actualizar si ya existe
      const query = `
        INSERT INTO asistencias (id_nino, id_grupo, fecha, estado_asistencia, hora_registro, id_usuario_registra, observacion)
        VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, $5, $6)
        ON CONFLICT (id_nino, fecha) 
        DO UPDATE SET 
          estado_asistencia = EXCLUDED.estado_asistencia,
          id_usuario_registra = EXCLUDED.id_usuario_registra,
          observacion = EXCLUDED.observacion
      `;
      
      await pool.query(query, [
        reg.id_nino, 
        id_grupo, 
        fecha, 
        reg.estado_asistencia, 
        id_usuario_registra,
        reg.observacion || null
      ]);
    }

    await pool.query('COMMIT');
    res.status(200).json({ message: 'Asistencia guardada correctamente' });
  } catch (err) {
    await pool.query('ROLLBACK');
    console.error(err.message);
    res.status(500).json({ error: 'Error al guardar la asistencia' });
  }
});

// Ruta para justificar o editar una asistencia individual
app.put('/api/asistencia/:id_asistencia', verificarToken, verificarRol([1, 2]), async (req, res) => {
  const { id_asistencia } = req.params;
  const { estado_asistencia, observacion, id_usuario_registra } = req.body;

  try {
    // Actualizamos el estado, la observación y forzamos a que la hora de registro sea la hora actual de modificación
     const query = `
      UPDATE asistencias 
      SET estado_asistencia = $1, observacion = $2, hora_registro = CURRENT_TIMESTAMP, 
          id_usuario_registra = $3
      WHERE id_asistencia = $4
  `;
    
    const result = await pool.query(query, [estado_asistencia, observacion, id_usuario_registra, id_asistencia]);
    
    if (result.rowCount === 0) return res.status(404).json({ error: 'Registro no encontrado' });
    
    res.json({ message: 'Justificación guardada', data: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al justificar la asistencia' });
  }
});

// Obtener todos los roles disponibles
app.get('/api/roles', verificarToken, verificarRol([1]), async (req, res) => {
  try {
    const result = await pool.query('SELECT id_rol, nombre_rol FROM roles ORDER BY id_rol ASC');
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener roles' });
  }
});

// 3. Obtener todos los usuarios (con el nombre de su rol)
app.get('/api/usuarios', verificarToken, verificarRol([1]), async (req, res) => {
  try {
    const query = `
      SELECT u.id_usuario, u.nombres, u.apellidos, u.email, u.estado, 
             r.id_rol, r.nombre_rol AS rol
      FROM usuarios u
      JOIN roles r ON u.id_rol = r.id_rol
      ORDER BY u.id_usuario ASC
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener usuarios' });
  }
});

// 4. Crear un nuevo usuario
app.post('/api/usuarios', verificarToken, verificarRol([1]), async (req, res) => {
  const { nombres, apellidos, email, password, id_rol } = req.body;

  try {
    // Encriptar la contraseña antes de guardarla
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const query = `
      INSERT INTO usuarios (nombres, apellidos, email, password_hash, id_rol)
      VALUES ($1, $2, $3, $4, $5) RETURNING id_usuario, nombres, email
    `;
    const result = await pool.query(query, [nombres, apellidos, email, passwordHash, id_rol]);
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    // Código 23505 es error de llave duplicada (ej. email ya existe)
    if (error.code === '23505') {
      return res.status(400).json({ error: 'El correo electrónico ya está registrado.' });
    }
    res.status(500).json({ error: 'Error al crear usuario' });
  }
});

// 5. Actualizar un usuario (sin cambiar contraseña por ahora)
app.put('/api/usuarios/:id', verificarToken, verificarRol([1]), async (req, res) => {
  const { id } = req.params;
  const { nombres, apellidos, email, id_rol, estado } = req.body;

  try {
    const query = `
      UPDATE usuarios 
      SET nombres = $1, apellidos = $2, email = $3, id_rol = $4, estado = $5
      WHERE id_usuario = $6 RETURNING *
    `;
    const result = await pool.query(query, [nombres, apellidos, email, id_rol, estado, id]);
    
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    
    res.json({ message: 'Usuario actualizado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar usuario' });
  }
});

app.patch('/api/usuarios/:id/vincular-apoderado', verificarToken, verificarRol([1]), async (req, res) => {
  const { id } = req.params; // ID del usuario
  const { numero_documento } = req.body; // DNI del apoderado a vincular

  try {
    // 1. Buscamos al apoderado por su DNI
    const apoderadoQuery = await pool.query(
      'SELECT id_apoderado FROM apoderados WHERE numero_documento = $1',
      [numero_documento]
    );

    if (apoderadoQuery.rows.length === 0) {
      return res.status(404).json({ error: 'No existe un apoderado con ese DNI.' });
    }

    const id_apoderado = apoderadoQuery.rows[0].id_apoderado;

    // 2. Actualizamos el usuario con el ID del apoderado
    await pool.query(
      'UPDATE usuarios SET id_apoderado = $1 WHERE id_usuario = $2',
      [id_apoderado, id]
    );

    res.json({ message: 'Usuario vinculado exitosamente al apoderado.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al vincular al apoderado' });
  }
});


// Obtener todos los niños con su apoderado principal
app.get('/api/ninos', verificarToken, verificarRol([1]), async (req, res) => {
  // Recibimos el término de búsqueda (por defecto vacío) y el límite (por defecto 50)
   const { buscar = '', limite = 50, estado = 'activo' } = req.query;

  try {
    let query = `
      SELECT 
        n.id_nino, 
        n.nombres, 
        n.apellidos, 
        n.fecha_nacimiento, 
        n.genero, 
        n.estado_expediente,
        a.nombres || ' ' || a.apellidos AS nombre_apoderado,
        a.telefono AS telefono_apoderado,
        a.numero_documento AS dni_apoderado
      FROM ninos n
      LEFT JOIN nino_apoderado na ON n.id_nino = na.id_nino AND na.es_principal = true
      LEFT JOIN apoderados a ON na.id_apoderado = a.id_apoderado
      WHERE 1=1
    `;

    const queryParams = [];

    // Filtro por estado (si no es 'todos', filtramos por el estado que venga)
    if (estado !== 'todos') {
      queryParams.push(estado);
      query += ` AND n.estado_expediente = $${queryParams.length}`;
    }

    // Si hay un término de búsqueda, filtramos por nombre del niño o DNI del apoderado
    if (buscar.trim() !== '') {
      // El % permite buscar coincidencias parciales (ej. "Lun" encuentra a "Luna")
      queryParams.push(`%${buscar}%`);
      query += ` AND (LOWER(n.nombres) LIKE LOWER($${queryParams.length}) 
                   OR LOWER(n.apellidos) LIKE LOWER($${queryParams.length})
                   OR a.numero_documento LIKE $${queryParams.length})`;
    }

    // Ordenamos y limitamos los resultados
    query += ` ORDER BY n.id_nino DESC LIMIT $${queryParams.length + 1}`;
    queryParams.push(limite);

    const result = await pool.query(query, queryParams);
    res.json(result.rows);
  } catch (error) {
    console.error("Error al buscar niños:", error);
    res.status(500).json({ error: 'Error al obtener el listado de niños' });
  }
});

//Registrar un niño y su apoderado principal
app.post('/api/ninos/registro', verificarToken, verificarRol([1]), async (req, res) => {
  const { 
    nombres, apellidos, fecha_nacimiento, genero, // Datos del niño
    dni_apoderado, telefono, nombre_apoderado  // Datos del apoderado
  } = req.body;

  //Validación básica de longitud
  if (dni_apoderado.length !== 8) {
    return res.status(400).json({ error: 'El DNI debe tener 8 dígitos.' });
  }
  if (telefono.length !== 9) {
    return res.status(400).json({ error: 'El teléfono debe tener 9 dígitos.' });
  }

  const client = await pool.connect(); // Usamos un cliente para la transacción

  try {
    await client.query('BEGIN');

    // 7. Insertar el Apoderado
    // Nota: Por defecto, tomaremos el nombre del niño para el apellido del apoderado si no se provee
    // tipo_documento y numero_documento son obligatorios en tu BD
    const resApoderado = await client.query(
      `INSERT INTO apoderados (nombres, apellidos, tipo_documento, numero_documento, telefono) 
       VALUES ($1, $2, $3, $4, $5) RETURNING id_apoderado`,
      [nombre_apoderado || 'Apoderado', apellidos, 'DNI', dni_apoderado, telefono]
    );
    const id_apoderado = resApoderado.rows[0].id_apoderado;

    // 8. Insertar el Niño
    const resNino = await client.query(
      `INSERT INTO ninos (nombres, apellidos, fecha_nacimiento, genero) 
       VALUES ($1, $2, $3, $4) RETURNING id_nino`,
      [nombres, apellidos, fecha_nacimiento, genero]
    );
    const id_nino = resNino.rows[0].id_nino;

    // 9. Vincular Niño con Apoderado
    await client.query(
      `INSERT INTO nino_apoderado (id_nino, id_apoderado, parentesco, es_principal) 
       VALUES ($1, $2, 'Padre/Madre', true)`,
      [id_nino, id_apoderado]
    );

    await client.query('COMMIT');
    res.status(201).json({ message: 'Niño y apoderado registrados con éxito', id_nino });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error(error);
    // Si el DNI ya existe, saltará el error 23505 de PostgreSQL
    if (error.code === '23505') {
      return res.status(400).json({ error: 'El DNI del apoderado ya está registrado.' });
    }
    res.status(500).json({ error: 'Error al registrar los datos' });
  } finally {
    client.release();
  }
});

// 10. Obtener los datos de un solo niño (para llenar el formulario de edición)
app.get('/api/ninos/:id', verificarToken, verificarRol([1]), async (req, res) => {
  const { id } = req.params;
  try {
    const query = `
      SELECT 
        n.id_nino, n.nombres, n.apellidos, n.fecha_nacimiento, n.genero, n.estado_expediente,
        a.id_apoderado, a.nombres AS nombres_apoderado, a.apellidos AS apellidos_apoderado,
        a.tipo_documento AS tipo_documento_apoderado, 
        a.numero_documento AS dni_apoderado, a.telefono, a.email AS email_apoderado, 
        a.direccion AS direccion_apoderado 
      FROM ninos n
      LEFT JOIN nino_apoderado na ON n.id_nino = na.id_nino AND na.es_principal = true
      LEFT JOIN apoderados a ON na.id_apoderado = a.id_apoderado
      WHERE n.id_nino = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) return res.status(404).json({ error: 'Niño no encontrado' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener los datos' });
  }
});

// 11. Actualizar los datos del niño y su apoderado
app.put('/api/ninos/:id', verificarToken, verificarRol([1]), async (req, res) => {
  const { id } = req.params;
  const { 
    nombres, apellidos, fecha_nacimiento, genero, estado_expediente,
    id_apoderado, nombres_apoderado, apellidos_apoderado, tipo_documento_apoderado, 
    dni_apoderado, telefono, email_apoderado, direccion_apoderado 
  } = req.body;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Actualizamos al Niño
    await client.query(
      `UPDATE ninos 
       SET nombres = $1, apellidos = $2, fecha_nacimiento = $3, genero = $4, estado_expediente = $5 
       WHERE id_nino = $6`,
      [nombres, apellidos, fecha_nacimiento, genero, estado_expediente, id]
    );

    // 2. Lógica para el Apoderado
    if (id_apoderado) {
      // CASO A: Ya existe y está vinculado -> Actualizamos sus datos
      await client.query(
        `UPDATE apoderados 
         SET nombres = $1, apellidos = $2, tipo_documento = $3, numero_documento = $4, telefono = $5, email = $6, direccion = $7
         WHERE id_apoderado = $8`,
        [nombres_apoderado, apellidos_apoderado, tipo_documento_apoderado, dni_apoderado, telefono, email_apoderado, direccion_apoderado, id_apoderado]
      );
    } else if (dni_apoderado) {
      // CASO B: No hay ID (el niño no tenía apoderado) -> Buscamos por DNI
      
      const existeApo = await client.query(
        'SELECT id_apoderado FROM apoderados WHERE numero_documento = $1',
        [dni_apoderado]
      );

      let nuevoIdApoderado;

      if (existeApo.rows.length > 0) {
        // El apoderado ya existe en la BD (quizás es padre de otro niño) -> Lo vinculamos
        nuevoIdApoderado = existeApo.rows[0].id_apoderado;
      } else {
        // El apoderado NO existe -> Lo creamos
        const nuevoApo = await client.query(
          `INSERT INTO apoderados (nombres, apellidos, tipo_documento, numero_documento, telefono, email, direccion)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id_apoderado`,
          [nombres_apoderado, apellidos_apoderado, tipo_documento_apoderado, dni_apoderado, telefono, email_apoderado, direccion_apoderado]
        );
        nuevoIdApoderado = nuevoApo.rows[0].id_apoderado;
      }

      // Finalmente, creamos el vínculo en la tabla intermedia
      await client.query(
        `INSERT INTO nino_apoderado (id_nino, id_apoderado, parentesco, es_principal)
         VALUES ($1, $2, 'Apoderado', true)`,
        [id, nuevoIdApoderado]
      );
    }

    await client.query('COMMIT');
    res.json({ message: 'Datos actualizados correctamente' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(error);
    if (error.code === '23505') return res.status(400).json({ error: 'El DNI ya está registrado en otro apoderado.' });
    res.status(500).json({ error: 'Error al actualizar' });
  } finally {
    client.release();
  }
});

// 1. Obtener los apoderados de un niño específico
app.get('/api/ninos/:id/apoderados', verificarToken, verificarRol([1]), async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(`
      SELECT 
        a.id_apoderado, 
        a.nombres, 
        a.apellidos, 
        a.tipo_documento, 
        a.numero_documento, 
        a.telefono, 
        a.email, 
        a.direccion, 
        na.parentesco, 
        na.es_principal
      FROM nino_apoderado na
      JOIN apoderados a ON na.id_apoderado = a.id_apoderado
      WHERE na.id_nino = $1
    `, [id]);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener apoderados' });
  }
});

// 2. Actualizar datos de un apoderado existente
app.put('/api/apoderados/:id', verificarToken, verificarRol([1]), async (req, res) => {
  const { id } = req.params;
  const { nombres, apellidos, tipo_documento, numero_documento, telefono, email, direccion } = req.body;
  
  try {
    await pool.query(`
      UPDATE apoderados 
      SET nombres = $1, apellidos = $2, tipo_documento = $3, numero_documento = $4, telefono = $5, email = $6, direccion = $7
      WHERE id_apoderado = $8
    `, [nombres, apellidos, tipo_documento, numero_documento, telefono, email, direccion, id]);
    
    res.json({ message: 'Apoderado actualizado correctamente' });
  } catch (error) {
    console.error(error);
    if (error.code === '23505') return res.status(400).json({ error: 'El documento ya está registrado.' });
    res.status(500).json({ error: 'Error al actualizar apoderado' });
  }
});

// 3. Cambiar el apoderado principal
app.patch('/api/ninos/:id_nino/apoderados/:id_apoderado/principal', verificarToken, verificarRol([1]), async (req, res) => {
  const { id_nino, id_apoderado } = req.params;
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    // Quitamos el principal a todos
    await client.query('UPDATE nino_apoderado SET es_principal = false WHERE id_nino = $1', [id_nino]);
    // Ponemos el nuevo principal
    await client.query('UPDATE nino_apoderado SET es_principal = true WHERE id_nino = $1 AND id_apoderado = $2', [id_nino, id_apoderado]);
    await client.query('COMMIT');
    res.json({ message: 'Apoderado principal actualizado' });
  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Error al cambiar apoderado principal' });
  } finally {
    client.release();
  }
});


// 12. Obtener todos los grupos con su ocupación actual
app.get('/api/grupos', verificarToken, verificarRol([1, 2]), async (req, res) => {
  const { anio } = req.query;
  
  try {
    // Si viene el año, lo usamos. Si no, usamos el año actual para no romper nada.
    const anioFiltro = anio || new Date().getFullYear();

    const query = `
      SELECT 
        g.id_grupo, 
        g.nombre_grupo, 
        g.capacidad_maxima, 
        g.anio_academico,
        COUNT(m.id_matricula) AS ocupados
      FROM grupos g
      -- Solo contamos las matrículas que pertenecen al mismo año del grupo
      LEFT JOIN matriculas m ON g.id_grupo = m.id_grupo 
        AND m.estado_matricula = 'activa' 
        AND m.anio_academico = g.anio_academico
      WHERE g.anio_academico = $1
      GROUP BY g.id_grupo
      ORDER BY g.nombre_grupo ASC
    `;
    
    const result = await pool.query(query, [anioFiltro]);
    res.json(result.rows);
  } catch (error) {
    console.error("Error al obtener grupos:", error);
    res.status(500).json({ error: 'Error al obtener grupos' });
  }
});

// 13. Crear un nuevo grupo
app.post('/api/grupos', verificarToken, verificarRol([1]), async (req, res) => {
  const { nombre_grupo, capacidad_maxima, anio_academico } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO grupos (nombre_grupo, capacidad_maxima, anio_academico) 
       VALUES ($1, $2, $3) RETURNING *`,
      [nombre_grupo, capacidad_maxima, anio_academico]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear el grupo' });
  }
});

// 14. Actualizar un grupo
app.put('/api/grupos/:id', verificarToken, verificarRol([1]), async (req, res) => {
  const { id } = req.params;
  const { nombre_grupo, capacidad_maxima, anio_academico } = req.body;
  try {
    await pool.query(
      `UPDATE grupos SET nombre_grupo = $1, capacidad_maxima = $2, anio_academico = $3 WHERE id_grupo = $4`,
      [nombre_grupo, capacidad_maxima, anio_academico, id]
    );
    res.json({ message: 'Grupo actualizado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar el grupo' });
  }
});

// 15. Obtener niños que NO están matriculados en el año actual
app.get('/api/matriculas/disponibles', verificarToken, verificarRol([1]), async (req, res) => {
  // Recibimos el año académico que se está matriculando (por defecto el actual)
  const anioMatricula = req.query.anio || new Date().getFullYear();

  try {
    const query = `
      SELECT n.id_nino, n.nombres, n.apellidos, n.estado_expediente
      FROM ninos n
      WHERE n.estado_expediente IN ('activo', 'retirado') -- Permitimos activos y retirados
      AND n.id_nino NOT IN (
        SELECT id_nino FROM matriculas 
        WHERE anio_academico = $1 AND estado_matricula = 'activa'
      )
      ORDER BY n.apellidos ASC, n.nombres ASC
    `;
    const result = await pool.query(query, [anioMatricula]);
    res.json(result.rows);
  } catch (error) {
    console.error("Error en disponibles:", error);
    res.status(500).json({ error: 'Error al buscar niños disponibles' });
  }
});

// Obtener todas las matrículas
app.get('/api/matriculas', verificarToken, verificarRol([1]), async (req, res) => {
  const { anio } = req.query; // Recibimos el año

  try {
    let query = `
      SELECT 
        m.id_matricula, 
        m.anio_academico, 
        m.estado_matricula, 
        m.fecha_matricula,
        n.nombres AS nino_nombres, 
        n.apellidos AS nino_apellidos,
        g.nombre_grupo
      FROM matriculas m
      JOIN ninos n ON m.id_nino = n.id_nino
      JOIN grupos g ON m.id_grupo = g.id_grupo
    `;

    const params = [];
    if (anio) {
      query += ` WHERE m.anio_academico = $1`;
      params.push(anio);
    }

    query += ` ORDER BY m.id_matricula DESC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener matrículas' });
  }
});

// 16. Registrar la matrícula (con validación de vacantes)
app.post('/api/matriculas', verificarToken, verificarRol([1]), async (req, res) => {
  const { id_nino, id_grupo, anio_academico } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Validar que el grupo exista y tenga vacantes
    const grupoQuery = await client.query(
      `SELECT g.capacidad_maxima, COUNT(m.id_matricula) AS ocupados
       FROM grupos g
       LEFT JOIN matriculas m ON g.id_grupo = m.id_grupo AND m.estado_matricula = 'activa'
       WHERE g.id_grupo = $1
       GROUP BY g.id_grupo`,
      [id_grupo]
    );

    if (grupoQuery.rows.length === 0) throw new Error('El grupo no existe');
    
    const { capacidad_maxima, ocupados } = grupoQuery.rows[0];
    if (parseInt(ocupados) >= capacidad_maxima) {
      throw new Error('El grupo seleccionado ya no tiene vacantes disponibles.');
    }

    // Validar que el niño no esté ya matriculado este año
    const matriculaQuery = await client.query(
      `SELECT id_matricula FROM matriculas WHERE id_nino = $1 AND anio_academico = $2 AND estado_matricula = 'activa'`,
      [id_nino, anio_academico]
    );
    if (matriculaQuery.rows.length > 0) {
      throw new Error('El niño ya tiene una matrícula activa en este año académico.');
    }

    // Insertar la matrícula (Obtenemos el ID de la matrícula creada)
    const resMatricula = await client.query(
      `INSERT INTO matriculas (id_nino, id_grupo, anio_academico, estado_matricula, fecha_matricula)
       VALUES ($1, $2, $3, 'activa', CURRENT_TIMESTAMP) RETURNING id_matricula`,
      [id_nino, id_grupo, anio_academico]
    );
    const id_matricula = resMatricula.rows[0].id_matricula;

     // 4. Si el niño estaba retirado, lo volvemos a activar
    await client.query(
      `UPDATE ninos SET estado_expediente = 'activo' WHERE id_nino = $1 AND estado_expediente = 'retirado'`,
      [id_nino]
    );

// GENERACIÓN AUTOMÁTICA DE LA PRIMERA MENSUALIDAD (Cuota de ingreso/matrícula)
    // Definimos un monto base (puedes cambiarlo o hacerlo dinámico)
    const montoMatricula = 350.00; 
    const concepto = `Matrícula ${anio_academico}`;
    
    // Calculamos la fecha de vencimiento (ej. 15 días después de hoy)
    const fechaVencimiento = new Date();
    fechaVencimiento.setDate(fechaVencimiento.getDate() + 15);

    await client.query(
      `INSERT INTO mensualidades 
       (id_matricula, concepto, monto, fecha_emision, fecha_vencimiento, estado_pago)
       VALUES ($1, $2, $3, CURRENT_DATE, $4, 'pendiente')`,
      [id_matricula, concepto, montoMatricula, fechaVencimiento]
    );

    await client.query('COMMIT');
    res.status(201).json({ message: 'Matrícula registrada y mensualidad generada con éxito' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(error);
    res.status(400).json({ error: error.message || 'Error al registrar la matrícula' });
  } finally {
    client.release();
  }
});

app.get('/api/matriculas', verificarToken, verificarRol([1]), async (req, res) => {
  try {
    const query = `
      SELECT 
        m.id_matricula, 
        m.anio_academico, 
        m.estado_matricula, 
        m.fecha_matricula,
        n.nombres AS nino_nombres, 
        n.apellidos AS nino_apellidos,
        g.nombre_grupo
      FROM matriculas m
      JOIN ninos n ON m.id_nino = n.id_nino
      JOIN grupos g ON m.id_grupo = g.id_grupo
      ORDER BY m.id_matricula DESC
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener matrículas' });
  }
});

// 17. Obtener todas las solicitudes
app.get('/api/solicitudes', verificarToken, verificarRol([1]), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        s.*, -- Traemos todas las columnas de la solicitud
        -- Concatenamos nombres y apellidos del evaluador (si existe)
        u.nombres || ' ' || u.apellidos AS nombre_evaluador 
      FROM solicitudes_matricula s
      LEFT JOIN usuarios u ON s.id_evaluador = u.id_usuario
      ORDER BY s.fecha_solicitud DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener solicitudes' });
  }
});

// 18. Crear una nueva solicitud (Normalmente lo haría un padre desde una web pública)
app.post('/api/solicitudes', verificarToken, verificarRol([1]), async (req, res) => {
  const { 
    nombres_nino, apellidos_nino, fecha_nacimiento_nino, 
    nombres_apoderado, apellidos_apoderado, telefono_contacto, email_contacto 
  } = req.body;

  // Generamos un código único (Ej: SOL-1234)
  const codigo_solicitud = `SOL-${Math.floor(1000 + Math.random() * 9000)}`;

  try {
    const result = await pool.query(
      `INSERT INTO solicitudes_matricula 
       (codigo_solicitud, nombres_nino, apellidos_nino, fecha_nacimiento_nino, nombres_apoderado, apellidos_apoderado, telefono_contacto, email_contacto)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [codigo_solicitud, nombres_nino, apellidos_nino, fecha_nacimiento_nino, nombres_apoderado, apellidos_apoderado, telefono_contacto, email_contacto]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear la solicitud' });
  }
});

// 19. Cambiar el estado de una solicitud (Aprobar, Rechazar, etc.)
app.patch('/api/solicitudes/:id/estado', verificarToken, verificarRol([1]), async (req, res) => {
  const { id } = req.params;
  const { estado_solicitud } = req.body;
  try {
    await pool.query(
      'UPDATE solicitudes_matricula SET estado_solicitud = $1 WHERE id_solicitud = $2',
      [estado_solicitud, id]
    );
    res.json({ message: 'Estado actualizado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar estado' });
  }
});

app.put('/api/solicitudes/:id/evaluar', verificarToken, verificarRol([1]), async (req, res) => {
  const { id } = req.params;
  const { estado_solicitud, observaciones_revision } = req.body;
  const id_evaluador = req.usuario.id; // Obtenido del token

  // Validamos que el estado sea uno de los permitidos por tu ENUM
  if (!['aprobada', 'rechazada'].includes(estado_solicitud)) {
    return res.status(400).json({ error: 'Estado no válido' });
  }

  try {
    const result = await pool.query(
      `UPDATE solicitudes_matricula 
       SET estado_solicitud = $1, 
           id_evaluador = $2, 
           fecha_revision = CURRENT_TIMESTAMP, 
           observaciones_revision = $3
       WHERE id_solicitud = $4
       RETURNING *`,
      [estado_solicitud, id_evaluador, observaciones_revision, id]
    );

    if (result.rowCount === 0) throw new Error('Solicitud no encontrada');
    
    res.json({ 
      message: `Solicitud ${estado_solicitud} correctamente.`,
      solicitud: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al procesar la solicitud' });
  }
});

// 20. Obtener todas las mensualidades con datos del niño
app.get('/api/mensualidades', verificarToken, verificarRol([1]), async (req, res) => {
  try {

    // 1. ACTUALIZACIÓN AUTOMÁTICA DE VENCIDOS
    // Esto revisa si hay mensualidades pendientes con fecha de vencimiento menor a hoy
    await pool.query(`
      UPDATE mensualidades 
      SET estado_pago = 'vencido' 
      WHERE estado_pago = 'pendiente' AND fecha_vencimiento < CURRENT_DATE
    `);

    // 2. CONSULTA PARA LA TABLA
    const query = `
      SELECT 
        m.id_mensualidad, 
        m.concepto, 
        m.monto, 
        m.estado_pago,
        m.fecha_emision,
        m.fecha_vencimiento,
        n.nombres || ' ' || n.apellidos AS nombre_nino,
        n.id_nino
      FROM mensualidades m
      JOIN matriculas mat ON m.id_matricula = mat.id_matricula
      JOIN ninos n ON mat.id_nino = n.id_nino
      ORDER BY m.fecha_vencimiento ASC
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener mensualidades' });
  }
});

// 21. Registrar un pago (Actualiza la mensualidad a 'pagado' e inserta en la tabla pagos)
app.post('/api/pagos', verificarToken, verificarRol([1]), async (req, res) => {
  const { id_mensualidad, monto_pagado, metodo_pago, id_usuario_registra } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Insertar el registro en la tabla de pagos
    await client.query(
      `INSERT INTO pagos (id_mensualidad, monto_pagado, fecha_pagado, metodo_pago, id_usuario_registra)
       VALUES ($1, $2, CURRENT_TIMESTAMP, $3, $4)`,
      [id_mensualidad, monto_pagado, metodo_pago, id_usuario_registra]
    );

    // Actualizar el estado de la mensualidad
    await client.query(
      `UPDATE mensualidades SET estado_pago = 'pagado' WHERE id_mensualidad = $1`,
      [id_mensualidad]
    );

    await client.query('COMMIT');
    res.status(201).json({ message: 'Pago registrado correctamente' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(error);
    res.status(500).json({ error: 'Error al registrar el pago' });
  } finally {
    client.release();
  }
});

app.post('/api/mensualidades/generar', verificarToken, verificarRol([1]), async (req, res) => {
  const { mes, anio, monto } = req.body; 
  // Ejemplo: mes: "Diciembre", anio: 2026, monto: 350.00

  if (!mes || !anio || !monto) {
    return res.status(400).json({ error: 'Faltan datos (mes, año o monto)' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    //Obtener todas las matrículas activas del año
    const matriculasQuery = await client.query(
      `SELECT id_matricula FROM matriculas WHERE anio_academico = $1 AND estado_matricula = 'activa'`,
      [anio]
    );

    if (matriculasQuery.rows.length === 0) {
      throw new Error('No hay niños matriculados en este año académico.');
    }

    //Calcular fecha de emisión y vencimiento
    const fechaEmision = new Date();
    const fechaVencimiento = new Date();
    fechaVencimiento.setDate(fechaVencimiento.getDate() + 10); // Vence en 10 días

    let generadas = 0;
    const concepto = `${mes} ${anio}`;

    //Insertar la mensualidad para cada matrícula (si no existe)
    for (const mat of matriculasQuery.rows) {
      // Verificar si ya se generó este concepto para esta matrícula
      const existeQuery = await client.query(
        `SELECT id_mensualidad FROM mensualidades WHERE id_matricula = $1 AND concepto = $2`,
        [mat.id_matricula, concepto]
      );

      if (existeQuery.rows.length === 0) {
        await client.query(
          `INSERT INTO mensualidades 
           (id_matricula, concepto, monto, fecha_emision, fecha_vencimiento, estado_pago)
           VALUES ($1, $2, $3, $4, $5, 'pendiente')`,
          [mat.id_matricula, concepto, monto, fechaEmision, fechaVencimiento]
        );
        generadas++;
      }
    }

    await client.query('COMMIT');
    res.status(200).json({ 
      message: `Se generaron ${generadas} mensualidades para ${concepto}.`,
      generadas
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error(error);
    res.status(400).json({ error: error.message });
  } finally {
    client.release();
  }
});

app.get('/api/dashboard', verificarToken, verificarRol([1, 2]), async (req, res) => {
  try {
    // 1. Niños activos
    const ninosQuery = await pool.query(
      `SELECT COUNT(*) FROM ninos WHERE estado_expediente = 'activo'`
    );
    
    // 2. Asistencia de hoy (porcentaje)
    const asistenciaHoyQuery = await pool.query(`
      SELECT 
        COUNT(CASE WHEN estado_asistencia IN ('presente', 'tardanza') THEN 1 END) AS presentes,
        COUNT(*) AS total
      FROM asistencias 
      WHERE fecha = CURRENT_DATE
    `);

    // 3. Pagos pendientes (cantidad de mensualidades por cobrar)
    const pagosPendientesQuery = await pool.query(
      `SELECT COUNT(*) FROM mensualidades WHERE estado_pago IN ('pendiente', 'vencido')`
    );

    // 4. Solicitudes nuevas
    const solicitudesQuery = await pool.query(
      `SELECT COUNT(*) FROM solicitudes_matricula WHERE estado_solicitud = 'recibida'`
    );

    // 5. Datos para el gráfico de la semana (últimos 5 días hábiles)
    const graficoSemanaQuery = await pool.query(`
      SELECT 
        fecha,
        COUNT(CASE WHEN estado_asistencia IN ('presente', 'tardanza') THEN 1 END) AS presentes
      FROM asistencias
      WHERE fecha >= CURRENT_DATE - INTERVAL '7 days'
      GROUP BY fecha
      ORDER BY fecha ASC
    `);

    // Cálculos matemáticos
    const totalAsistenciasHoy = parseInt(asistenciaHoyQuery.rows[0].total) || 0;
    const presentesHoy = parseInt(asistenciaHoyQuery.rows[0].presentes) || 0;
    const porcentajeAsistencia = totalAsistenciasHoy === 0 ? 0 : Math.round((presentesHoy / totalAsistenciasHoy) * 100);

    res.json({
      ninosActivos: parseInt(ninosQuery.rows[0].count),
      asistenciaPorcentaje: porcentajeAsistencia,
      pagosPendientes: parseInt(pagosPendientesQuery.rows[0].count),
      solicitudesNuevas: parseInt(solicitudesQuery.rows[0].count),
      graficoSemana: graficoSemanaQuery.rows
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener datos del dashboard' });
  }
});

app.get('/api/dashboard/apoderado', verificarToken, verificarRol([3]), async (req, res) => {
  // El id_apoderado lo obtenemos del token o de la base de datos usando el id del usuario
  const id_usuario = req.usuario.id;

  try {
    // 1. Obtener el id_apoderado vinculado a este usuario
    const userQuery = await pool.query(
      'SELECT id_apoderado FROM usuarios WHERE id_usuario = $1', 
      [id_usuario]
    );
    
    if (userQuery.rows.length === 0 || !userQuery.rows[0].id_apoderado) {
      // El usuario es apoderado pero no está vinculado a ningún registro
      return res.json({ vinculado: false, hijos: [] });
    }

    const id_apoderado = userQuery.rows[0].id_apoderado;

    // 2. Obtener los hijos vinculados a este apoderado
    const hijosQuery = await pool.query(`
      SELECT 
        n.id_nino, 
        n.nombres, 
        n.apellidos, 
        n.estado_expediente,
        g.nombre_grupo,
        -- Obtenemos el estado de asistencia de HOY
        (SELECT estado_asistencia::text FROM asistencias a WHERE a.id_nino = n.id_nino AND a.fecha = CURRENT_DATE LIMIT 1) AS asistencia_hoy,
        -- Obtenemos la deuda pendiente total
        (SELECT COALESCE(SUM(monto), 0) FROM mensualidades m 
         JOIN matriculas mat ON m.id_matricula = mat.id_matricula 
         WHERE mat.id_nino = n.id_nino AND m.estado_pago IN ('pendiente', 'vencido')) AS deuda_total
      FROM ninos n
      INNER JOIN nino_apoderado na ON n.id_nino = na.id_nino
      LEFT JOIN matriculas mat ON n.id_nino = mat.id_nino AND mat.estado_matricula = 'activa'
      LEFT JOIN grupos g ON mat.id_grupo = g.id_grupo
      WHERE na.id_apoderado = $1
    `, [id_apoderado]);

    res.json({ 
      vinculado: true, 
      hijos: hijosQuery.rows 
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener datos del apoderado' });
  }
});

// 1. Obtener comunicados (Admin/Docente ven todo, Apoderado solo publicados)
app.get('/api/comunicaciones', verificarToken, async (req, res) => {
  const { id_rol } = req.usuario;
  
  try {
    let query = 'SELECT * FROM comunicaciones';
    const params = [];

    // Si es Apoderado (Rol 3), solo mostramos los publicados y vigentes
    if (id_rol === 3) {
      query += ` WHERE estado = 'publicado' AND fecha_expiracion >= CURRENT_TIMESTAMP`;
    }

    query += ' ORDER BY fecha_publicacion DESC';
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener comunicados' });
  }
});

// 2. Crear un nuevo comunicado (Admin y Docente)
app.post('/api/comunicaciones', verificarToken, verificarRol([1, 2]), async (req, res) => {
  const { titulo, contenido, fecha_publicacion, fecha_expiracion, estado } = req.body;
  const id_usuario_crea = req.usuario.id;

  try {
    const result = await pool.query(
      `INSERT INTO comunicaciones (id_usuario_crea, titulo, contenido, fecha_publicacion, fecha_expiracion, estado)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [id_usuario_crea, titulo, contenido, fecha_publicacion, fecha_expiracion, estado]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear comunicado' });
  }
});

// 3. Cambiar estado de un comunicado (Publicar, Archivar, etc.)
app.patch('/api/comunicaciones/:id/estado', verificarToken, verificarRol([1, 2]), async (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;
  try {
    await pool.query('UPDATE comunicaciones SET estado = $1 WHERE id_comunicacion = $2', [estado, id]);
    res.json({ message: 'Estado actualizado' });
  } catch (error) {
    res.status(500).json({ error: 'Error al cambiar estado' });
  }
});

app.put('/api/comunicaciones/:id', verificarToken, verificarRol([1, 2]), async (req, res) => {
  const { id } = req.params;
  const { titulo, contenido, fecha_publicacion, fecha_expiracion } = req.body;

  try {
    await pool.query(
      `UPDATE comunicaciones 
       SET titulo = $1, contenido = $2, fecha_publicacion = $3, fecha_expiracion = $4 
       WHERE id_comunicacion = $5`,
      [titulo, contenido, fecha_publicacion, fecha_expiracion, id]
    );
    res.json({ message: 'Comunicado actualizado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar comunicado' });
  }
});

app.get('/api/reportes', verificarToken, verificarRol([1, 2]), async (req, res) => {
  const { fecha_inicio, fecha_fin, anio } = req.query;
  const { id_rol } = req.usuario;

  // Si no se envían fechas, usamos el mes actual por defecto
  const inicio = fecha_inicio || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  const fin = fecha_fin || new Date().toISOString().split('T')[0];
  const anioFiltro = anio || new Date().getFullYear();

  try {
    // 1. Reporte de Asistencia (en el rango de fechas)
    const asistenciaQuery = await pool.query(`
      SELECT 
        COUNT(CASE WHEN estado_asistencia = 'presente' THEN 1 END) AS presentes,
        COUNT(CASE WHEN estado_asistencia = 'tardanza' THEN 1 END) AS tardanzas,
        COUNT(CASE WHEN estado_asistencia = 'ausente' THEN 1 END) AS ausentes,
        COUNT(*) AS total
      FROM asistencias
      WHERE fecha BETWEEN $1 AND $2
    `, [inicio, fin]);

    const asistenciaData = asistenciaQuery.rows[0];
    const totalAsis = parseInt(asistenciaData.total) || 0;
    const presentes = parseInt(asistenciaData.presentes) || 0;
    const tardanzas = parseInt(asistenciaData.tardanzas) || 0;
    const ausentes = parseInt(asistenciaData.ausentes) || 0;
    
    const porcentajeAsistencia = totalAsis === 0 ? 0 : Math.round(((presentes + tardanzas) / totalAsis) * 100);

    // Variables para el reporte del admin
    let pagosData = { recaudado: 0, pendiente: 0 };
    let matriculasData = [];

    // Si es Administrador (Rol 1), calculamos pagos y matrículas
    if (id_rol === 1) {
      // 2. Reporte de Pagos
      const pagosQuery = await pool.query(`
        SELECT 
          (SELECT COALESCE(SUM(monto_pagado), 0) FROM pagos) AS recaudado,
          (SELECT COALESCE(SUM(monto), 0) FROM mensualidades WHERE estado_pago IN ('pendiente', 'vencido')) AS pendiente
      `);
      pagosData = {
        recaudado: parseFloat(pagosQuery.rows[0].recaudado),
        pendiente: parseFloat(pagosQuery.rows[0].pendiente)
      };

      // 3. Reporte de Matrículas por Aula
      const matriculasQuery = await pool.query(`
        SELECT 
          g.nombre_grupo,
          g.capacidad_maxima,
          COUNT(m.id_matricula) AS ocupados
        FROM grupos g
        LEFT JOIN matriculas m ON g.id_grupo = m.id_grupo AND m.estado_matricula = 'activa'
        WHERE g.anio_academico = $1
        GROUP BY g.id_grupo, g.nombre_grupo, g.capacidad_maxima
        ORDER BY g.nombre_grupo ASC
      `, [anioFiltro]);
      matriculasData = matriculasQuery.rows;
    }

    res.json({
      rangoFechas: { inicio, fin },
      asistencia: {
        presentes,
        tardanzas,
        ausentes,
        total: totalAsis,
        porcentaje: porcentajeAsistencia
      },
      pagos: pagosData,
      matriculas: matriculasData
    });

  } catch (error) {
    console.error("Error al generar reporte:", error);
    res.status(500).json({ error: 'Error al generar el reporte' });
  }
});



const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Servidor backend corriendo en http://localhost:${PORT}`);
});