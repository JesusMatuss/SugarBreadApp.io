"use client";

import { useState, useCallback, useEffect } from "react";
import FiltroFecha from "../components/FiltroFecha";
import TarjetaCliente from "../components/TarjetaCliente";
import CierreDelivery from "../components/CierreDelivery";

const STORAGE_KEY = "deliveryData";

export default function Home() {
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [tipoEntrega, setTipoEntrega] = useState("todos");
  const [clientes, setClientes] = useState([]);
  const [fechasCatalogo, setFechasCatalogo] = useState([]);
  const [despachados, setDespachados] = useState({});
  const [asignacionesDelivery, setAsignacionesDelivery] = useState({});
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  // Persistencia: al montar, carga las asignaciones guardadas en localStorage.
  useEffect(() => {
    try {
      const almacenado = localStorage.getItem(STORAGE_KEY);
      if (almacenado) {
        setAsignacionesDelivery(JSON.parse(almacenado));
      }
    } catch (err) {
      console.error("Error leyendo deliveryData de localStorage:", err);
    }
  }, []);

  // Actualiza la asignación de un pedido y la guarda en localStorage al instante.
  function actualizarDelivery(idPedido, repartidor, costo) {
    setAsignacionesDelivery((prev) => {
      const nuevoEstado = {
        ...prev,
        [idPedido]: { repartidor, costo },
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nuevoEstado));
      } catch (err) {
        console.error("Error guardando deliveryData en localStorage:", err);
      }
      return nuevoEstado;
    });
  }

  // Los valores se pasan explícitamente para evitar el "stale closure":
  // sin esto, la petición usaría el estado anterior al filtro recién cambiado.
  const cargarPedidos = useCallback(
    async (inicio = fechaInicio, fin = fechaFin, tipo = tipoEntrega) => {
      if (!inicio || !fin) {
        setClientes([]);
        return;
      }
      setCargando(true);
      setError(null);
      try {
        const params = new URLSearchParams({ inicio, fin, tipo });
        const res = await fetch(`/api/pedidos?${params}`);
        if (!res.ok) throw new Error("Error al cargar pedidos");
        const data = await res.json();
        setClientes(data.pedidos);
        setFechasCatalogo(data.fechasDisponibles || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setCargando(false);
      }
    },
    [fechaInicio, fechaFin, tipoEntrega]
  );

  function handleInicioChange(valor) {
    setFechaInicio(valor);
    if (valor && fechaFin) cargarPedidos(valor, fechaFin);
  }

  function handleFinChange(valor) {
    setFechaFin(valor);
    if (fechaInicio && valor) cargarPedidos(fechaInicio, valor);
  }

  function handleTipoChange(tipo) {
    setTipoEntrega(tipo);
    if (fechaInicio && fechaFin) cargarPedidos(fechaInicio, fechaFin, tipo);
  }

  function toggleDespachado(llave) {
    setDespachados((prev) => ({
      ...prev,
      [llave]: !prev[llave],
    }));
  }

  return (
    <div className="relative flex flex-row h-screen overflow-hidden bg-gray-100">
      {/* Contenido principal: filtros + grid de tarjetas */}
      <main className="flex-1 min-w-0 h-full overflow-y-auto p-4">
        <header className="mb-6 bg-white shadow-sm border border-gray-200 rounded-lg px-4 py-4">
          <h1 className="text-2xl font-bold text-gray-800">Despacho de Pedidos</h1>
        </header>

        {/* Resumen de pagos por repartidor (se actualiza en tiempo real) */}
        <CierreDelivery asignaciones={asignacionesDelivery} />

        <div className="mb-6">
          <FiltroFecha
            fechaInicio={fechaInicio}
            fechaFin={fechaFin}
            onInicioChange={handleInicioChange}
            onFinChange={handleFinChange}
            tipoEntrega={tipoEntrega}
            onTipoChange={handleTipoChange}
          />
        </div>

        {cargando && (
          <p className="text-gray-500 text-center py-10">Cargando pedidos...</p>
        )}

        {error && <p className="text-red-500 text-center py-10">{error}</p>}

        {!cargando && !error && clientes.length === 0 && fechaInicio && fechaFin && (
          <p className="text-gray-500 text-center py-10">
            No hay pedidos en este rango.
          </p>
        )}

        {!cargando && !error && clientes.length === 0 && (!fechaInicio || !fechaFin) && (
          <p className="text-gray-400 text-center py-10">
            Selecciona un rango de fechas o arrastra una fecha desde el panel lateral.
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clientes.map((cliente, idx) => {
            const llave = `${cliente.fecha}__${cliente.cliente}`;
            // Clave única: teléfono + fecha/hora del pedido.
            const idPedido = `${cliente.telefono}-${cliente.fecha}`;
            return (
              <TarjetaCliente
                key={llave}
                cliente={cliente}
                despachado={despachados[llave] || false}
                onToggle={() => toggleDespachado(llave)}
                asignacion={asignacionesDelivery[idPedido]}
                onActualizarDelivery={(repartidor, costo) =>
                  actualizarDelivery(idPedido, repartidor, costo)
                }
              />
            );
          })}
        </div>
      </main>

      {/* Panel lateral derecho: catálogo completo de fechas (Drag & Drop) */}
      <aside className="w-64 flex-shrink-0 h-full border-l border-gray-200 bg-white overflow-y-auto p-4">
        <h2 className="sticky top-0 z-10 bg-white pb-2 mb-3 text-sm font-bold text-gray-700 border-b border-gray-200">
          Fechas Disponibles
        </h2>

        {fechasCatalogo.length === 0 ? (
          <p className="text-xs text-gray-400">
            Carga pedidos para ver las fechas disponibles.
          </p>
        ) : (
          fechasCatalogo.map((fecha) => (
            <div
              key={fecha}
              draggable={true}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", fecha);
                e.dataTransfer.effectAllowed = "copy";
              }}
              title="Arrastra y suelta en «Desde» o «Hasta»"
              className="cursor-grab active:cursor-grabbing hover:bg-gray-50 border rounded p-2 text-sm mb-2 select-none"
            >
              {fecha}
            </div>
          ))
        )}
      </aside>
    </div>
  );
}
