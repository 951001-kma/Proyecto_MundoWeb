import React, { useState, useEffect } from 'react';
import './Pagos.css';

const Pagos = () => {
  const [mensualidades, setMensualidades] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  
  const [modalAbierto, setModalAbierto] = useState(false);
  const [mensualidadSeleccionada, setMensualidadSeleccionada] = useState(null);
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [guardando, setGuardando] = useState(false);
const [modalGenerar, setModalGenerar] = useState(false);
  const [mesGenerar, setMesGenerar] = useState('Diciembre');
  const [anioGenerar, setAnioGenerar] = useState(new Date().getFullYear());
  const [montoGenerar, setMontoGenerar] = useState(350);

  const token = localStorage.getItem('token');
  const usuarioLogueado = JSON.parse(localStorage.getItem('usuario'));

  const cargarMensualidades = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/mensualidades', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setMensualidades(data);
    } catch (error) {
      console.error("Error al cargar mensualidades", error);
    }
  };

  useEffect(() => {
    cargarMensualidades();
  }, []);

  // Filtrado local (búsqueda y estado)
  const mensualidadesFiltradas = mensualidades.filter(m => {
    const cumpleBusqueda = m.nombre_nino.toLowerCase().includes(busqueda.toLowerCase());
    const cumpleEstado = filtroEstado === 'todos' || m.estado_pago === filtroEstado;
    return cumpleBusqueda && cumpleEstado;
  });

  // Calcular total pendiente
  const totalPendiente = mensualidadesFiltradas
    .filter(m => m.estado_pago === 'pendiente' || m.estado_pago === 'vencido')
    .reduce((sum, m) => sum + parseFloat(m.monto), 0);

  const abrirModalPago = (mensualidad) => {
    setMensualidadSeleccionada(mensualidad);
    setMetodoPago('Efectivo');
    setModalAbierto(true);
  };

  const handleRegistrarPago = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const res = await fetch('http://localhost:5000/api/pagos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          id_mensualidad: mensualidadSeleccionada.id_mensualidad,
          monto_pagado: mensualidadSeleccionada.monto,
          metodo_pago: metodoPago,
          id_usuario_registra: usuarioLogueado.id
        })
      });

      if (res.ok) {
        setModalAbierto(false);
        cargarMensualidades(); // Recargar tabla
      } else {
        alert('Error al registrar el pago');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setGuardando(false);
    }
  };

const handleGenerarMensualidades = async (e) => {
    e.preventDefault();
    if (!window.confirm(`¿Generar mensualidades de ${mesGenerar} por S/ ${montoGenerar} a todos los alumnos activos?`)) return;

    try {
      const res = await fetch('http://localhost:5000/api/mensualidades/generar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ mes: mesGenerar, anio: anioGenerar, monto: montoGenerar })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      alert(data.message);
      setModalGenerar(false);
      cargarMensualidades(); // Recargar la tabla
    } catch (error) {
      alert(error.message);
    }
  };


  return (
    <div className="pagos-wrapper">
      <div className="pagos-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3>Mensualidades y pagos</h3>
        <button 
          className="btn-nuevo-matricula" // Reutilizamos el estilo
          style={{ backgroundColor: '#f1c40f', color: '#333' }}
          onClick={() => setModalGenerar(true)}
        >
          ⚙️ Generar Mensualidades
        </button>
      </div>

      {/* BARRA DE FILTROS */}
      <div className="pagos-filtros">
        <input 
          type="text" 
          placeholder="Buscar niño..." 
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="input-buscar-pago"
        />
        <div className="botones-estado">
          <button className={`btn-filtro ${filtroEstado === 'todos' ? 'active' : ''}`} onClick={() => setFiltroEstado('todos')}>Todos</button>
          <button className={`btn-filtro pendiente ${filtroEstado === 'pendiente' ? 'active' : ''}`} onClick={() => setFiltroEstado('pendiente')}>Pendiente</button>
          <button className={`btn-filtro pagado ${filtroEstado === 'pagado' ? 'active' : ''}`} onClick={() => setFiltroEstado('pagado')}>Pagado</button>
          <button className={`btn-filtro vencido ${filtroEstado === 'vencido' ? 'active' : ''}`} onClick={() => setFiltroEstado('vencido')}>Vencido</button>
        </div>
      </div>

      {/* TABLA */}
      <div className="tabla-pagos-container">
        <table className="tabla-pagos">
          <thead>
            <tr>
              <th>Niño</th>
              <th>Concepto</th>
              <th>Monto</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {mensualidadesFiltradas.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>No hay registros.</td></tr>
            ) : (
              mensualidadesFiltradas.map(m => (
                <tr key={m.id_mensualidad}>
                  <td><strong>{m.nombre_nino}</strong></td>
                  <td>{m.concepto}</td>
                  <td>S/ {parseFloat(m.monto).toFixed(2)}</td>
                  <td>
                    <span className={`badge-pago ${m.estado_pago}`}>
                      {m.estado_pago}
                    </span>
                  </td>
                  <td>
                    {m.estado_pago !== 'pagado' && (
                      <button className="btn-cobrar" onClick={() => abrirModalPago(m)}>💸 Cobrar</button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* FOOTER CON TOTAL Y BOTÓN */}
      <div className="pagos-footer">
        <div className="total-pendiente">
          Total pendiente: <strong>S/ {totalPendiente.toFixed(2)}</strong>
        </div>
        <button className="btn-registrar-pago-general">+ Registrar pago</button>
      </div>

      {/* MODAL DE PAGO */}
      {modalAbierto && mensualidadSeleccionada && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Registrar Pago</h3>
            <p><strong>Niño:</strong> {mensualidadSeleccionada.nombre_nino}</p>
            <p><strong>Concepto:</strong> {mensualidadSeleccionada.concepto}</p>
            <p><strong>Monto a pagar:</strong> S/ {parseFloat(mensualidadSeleccionada.monto).toFixed(2)}</p>
            
            <form onSubmit={handleRegistrarPago} className="user-form">
              <div className="form-group">
                <label>Método de Pago</label>
                <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)}>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Transferencia">Transferencia Bancaria</option>
                  <option value="Yape / Plin">Yape / Plin</option>
                  <option value="Tarjeta">Tarjeta de Crédito/Débito</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-cancelar" onClick={() => setModalAbierto(false)}>Cancelar</button>
                <button type="submit" className="btn-guardar-user" disabled={guardando}>
                  {guardando ? 'Procesando...' : 'Confirmar Pago'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GENERAR MENSUALIDADES */}
      {modalGenerar && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Generación Masiva de Mensualidades</h3>
            <p style={{ fontSize: '0.85rem', color: '#666', marginBottom: '15px' }}>
              Se generará una deuda pendiente para todos los niños matriculados en el año seleccionado.
            </p>
            <form onSubmit={handleGenerarMensualidades} className="user-form">
              <div className="form-group">
                <label>Mes / Concepto</label>
                <select value={mesGenerar} onChange={(e) => setMesGenerar(e.target.value)}>
                  <option value="Marzo">Marzo</option>
                  <option value="Abril">Abril</option>
                  <option value="Mayo">Mayo</option>
                  <option value="Junio">Junio</option>
                  <option value="Julio">Julio</option>
                  <option value="Agosto">Agosto</option>
                  <option value="Septiembre">Septiembre</option>
                  <option value="Octubre">Octubre</option>
                  <option value="Noviembre">Noviembre</option>
                  <option value="Diciembre">Diciembre</option>
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Año Académico</label>
                  <input type="number" value={anioGenerar} onChange={(e) => setAnioGenerar(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Monto (S/)</label>
                  <input type="number" value={montoGenerar} onChange={(e) => setMontoGenerar(e.target.value)} required min="1" step="0.1" />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-cancelar" onClick={() => setModalGenerar(false)}>Cancelar</button>
                <button type="submit" className="btn-guardar-user" style={{ backgroundColor: '#f1c40f', color: '#333' }}>
                  Generar Deudas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Pagos;