import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './RegistrarNino.css';

const RegistrarNino = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [formData, setFormData] = useState({
    nombres: '',
    apellidos: '',
    fecha_nacimiento: '',
    genero: 'F', // 'F' o 'M'
    nombre_apoderado: '',
    dni_apoderado: '',
    telefono: '',
    consentimiento: false
  });

  useEffect(() => {
    const solicitudGuardada = localStorage.getItem('solicitud_pendiente');
    if (solicitudGuardada) {
      const data = JSON.parse(solicitudGuardada);
      setFormData(prev => ({
        ...prev,
        nombres: data.nombres || '',
        apellidos: data.apellidos || '',
        fecha_nacimiento: data.fecha_nacimiento ? data.fecha_nacimiento.split('T')[0] : '', // Formato YYYY-MM-DD
        nombre_apoderado: data.nombre_apoderado || '',
        telefono: data.telefono || ''
        // dni_apoderado y genero se quedan vacíos para que el personal los llene
      }));
      
      // Limpiamos el localStorage para no precargar esto de nuevo si el usuario cancela
      localStorage.removeItem('solicitud_pendiente');
    }
  }, []);

  const [errores, setErrores] = useState({});
  const [exito, setExito] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
    // Limpiar error del campo al escribir
    if (errores[name]) setErrores({ ...errores, [name]: null });
  };

  const validarFormulario = () => {
    const nuevosErrores = {};
    if (!formData.nombres.trim()) nuevosErrores.nombres = 'Requerido';
    if (!formData.apellidos.trim()) nuevosErrores.apellidos = 'Requerido';
    if (!formData.fecha_nacimiento) nuevosErrores.fecha_nacimiento = 'Requerido';
    
    if (!/^\d{8}$/.test(formData.dni_apoderado)) {
      nuevosErrores.dni_apoderado = 'Debe tener 8 dígitos numéricos';
    }
    
    if (!/^\d{9}$/.test(formData.telefono)) {
      nuevosErrores.telefono = 'Debe tener 9 dígitos';
    }

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validarFormulario()) return;

    try {
      const res = await fetch('http://localhost:5000/api/ninos/registro', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error);

      setExito(true);
      setTimeout(() => navigate('/admin/ninos'), 2000); // Volver a la lista tras 2s

    } catch (error) {
      setErrores({ general: error.message });
    }
  };

  if (exito) {
    return <div className="exito-msg">¡Registro guardado con éxito! Redirigiendo...</div>;
  }

  return (
    <div className="registrar-wrapper">
      <div className="registrar-header">
        <h2>Registrar niño</h2>
        <div className="leyenda-ayuda">
          <p>Campos con * son obligatorios.</p>
          <p className="verde">Borde verde: dato válido</p>
          <p className="rojo">Borde rojo: corregir antes de guardar</p>
        </div>
      </div>

      {errores.general && <div className="error-general">{errores.general}</div>}

      <form onSubmit={handleSubmit} className="form-grid">
        {/* Fila 1 */}
        <div className="form-group">
          <label>Nombres *</label>
          <input 
            type="text" name="nombres" value={formData.nombres} onChange={handleChange}
            className={formData.nombres ? (errores.nombres ? 'error' : 'valido') : ''}
          />
        </div>
        <div className="form-group">
          <label>Apellidos *</label>
          <input 
            type="text" name="apellidos" value={formData.apellidos} onChange={handleChange}
            className={formData.apellidos ? (errores.apellidos ? 'error' : 'valido') : ''}
          />
        </div>

        {/* Fila 2 */}
        <div className="form-group">
          <label>Fecha de nacimiento *</label>
          <input 
            type="date" name="fecha_nacimiento" value={formData.fecha_nacimiento} onChange={handleChange}
            className={formData.fecha_nacimiento ? 'valido' : ''}
          />
        </div>
        <div className="form-group">
          <label>DNI del apoderado *</label>
          <input 
            type="text" name="dni_apoderado" value={formData.dni_apoderado} onChange={handleChange} maxLength="8"
            className={formData.dni_apoderado ? (errores.dni_apoderado ? 'error' : 'valido') : ''}
          />
          {errores.dni_apoderado && <span className="error-text">{errores.dni_apoderado}</span>}
        </div>

        {/* Fila 3 */}
        <div className="form-group">
          <label>Género * (BD)</label>
          <select name="genero" value={formData.genero} onChange={handleChange}>
            <option value="F">Femenino</option>
            <option value="M">Masculino</option>
          </select>
        </div>
        <div className="form-group">
          <label>Teléfono *</label>
          <input 
            type="text" name="telefono" value={formData.telefono} onChange={handleChange} maxLength="9"
            className={formData.telefono ? (errores.telefono ? 'error' : 'valido') : ''}
          />
          {errores.telefono && <span className="error-text">{errores.telefono}</span>}
        </div>

        {/* Fila 4: Apoderado Nombre (necesario para BD) */}
        <div className="form-group span-2">
          <label>Nombre completo del apoderado</label>
          <input 
            type="text" name="nombre_apoderado" value={formData.nombre_apoderado} onChange={handleChange}
            placeholder="Ej. Rosa Huamán"
          />
        </div>

        {/* Checkbox y Botones */}
        <div className="form-group span-2 checkbox-group">
          <label>
            <input type="checkbox" name="consentimiento" checked={formData.consentimiento} onChange={handleChange} />
            Consentimiento escrito de salud
          </label>
        </div>

        <div className="form-actions span-2">
          <button type="submit" className="btn-guardar">Guardar</button>
          <button type="button" className="btn-cancelar" onClick={() => navigate('/admin/ninos')}>Cancelar</button>
        </div>
      </form>
    </div>
  );
};

export default RegistrarNino;