"use client";

import { useState } from "react";

// Prepara el número para wa.me: quita formato y antepone el código de
// país (57) cuando es un número local de 10 dígitos.
function normalizarTelefonoWhatsApp(tel) {
  const digitos = (tel || "").replace(/\D/g, "");
  if (!digitos) return null;
  if (digitos.length >= 11) return digitos;
  if (digitos.length === 10) return `57${digitos}`;
  return digitos;
}

export default function TarjetaCliente({
  cliente,
  despachado,
  onToggle,
  asignacion,
  onActualizarDelivery,
}) {
  const repartidor = asignacion?.repartidor || "Sin asignar";
  const costo = asignacion?.costo ?? "";
  const [copiado, setCopiado] = useState(false);

  const telefonoWhatsApp = normalizarTelefonoWhatsApp(cliente.telefono);
  const mensajeWhatsApp = encodeURIComponent(
    `Hola ${cliente.cliente}, te escribimos de SugarBread por tu pedido del ${cliente.fecha}. ¿Podrías confirmarlo? 📦`
  );

  // Copia el pedido detallado para enviarlo por WhatsApp al repartidor.
  async function copiarInfo() {
    const texto = [
      "🛍️ PEDIDO — SugarBread",
      `👤 ${cliente.cliente}`,
      `📞 ${cliente.telefono || "Sin teléfono"}`,
      `🕒 ${cliente.fecha}`,
      "",
      ...cliente.items.map((item) =>
        `• ${item.producto}${item.detalle ? ` (${item.detalle})` : ""} x${item.cantidad} — $${item.precio.toFixed(2)}`
      ),
      "",
      `TOTAL: $${cliente.items.reduce((sum, item) => sum + item.precio, 0).toFixed(2)}`,
      `🚚 Delivery: ${repartidor}`,
      `💰 Costo delivery: $${(asignacion?.costo || 0).toFixed(2)}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // Fallback para navegadores sin Clipboard API
      const textarea = document.createElement("textarea");
      textarea.value = texto;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div
      className={`rounded-xl shadow-md hover:shadow-lg transition-shadow duration-200 p-5 ${
        despachado
          ? "bg-green-50 border border-green-200"
          : "bg-white border border-gray-100"
      }`}
    >
      {/* Cabecera: nombre a la izquierda, badge de estado a la derecha */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-gray-800 truncate">
            {cliente.cliente}
          </h3>
          <p className="text-sm text-gray-500 mt-1 flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1">
              📞 {cliente.telefono || "Sin teléfono"}
            </span>
            {telefonoWhatsApp && (
              <a
                href={`https://wa.me/${telefonoWhatsApp}?text=${mensajeWhatsApp}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir conversación de WhatsApp"
                className="inline-flex items-center gap-1 text-xs font-semibold text-green-800 bg-green-100 border border-green-200 hover:bg-green-200 rounded-full px-2 py-0.5 transition-colors"
              >
                📱 DM WHASA
              </a>
            )}
          </p>
          <p className="text-sm text-gray-500">
            🕒 {cliente.fecha}
          </p>
        </div>
        <label
          title="Clic para cambiar el estado"
          className={`cursor-pointer select-none shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            despachado
              ? "bg-green-100 text-green-800 hover:bg-green-200"
              : "bg-yellow-100 text-yellow-800 hover:bg-yellow-200"
          }`}
        >
          <input
            type="checkbox"
            checked={despachado}
            onChange={onToggle}
            className="sr-only"
          />
          {despachado ? "Despachado" : "Pendiente"}
        </label>
      </div>

      {/* Lista de productos */}
      <div className="border-t mt-3 pt-3">
        <ul>
          {cliente.items.map((item, idx) => (
            <li
              key={idx}
              className="flex justify-between items-center text-sm mb-1"
            >
              <div className="min-w-0">
                <span className="text-gray-700">{item.producto}</span>
                {item.detalle && (
                  <span className="block text-xs text-gray-400 truncate">
                    {item.detalle}
                  </span>
                )}
              </div>
              <div className="text-right shrink-0">
                <span className="font-medium text-gray-800">
                  x{item.cantidad}
                </span>
                <span className="text-gray-500 ml-2">
                  ${item.precio.toFixed(2)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Total del pedido */}
      <div className="bg-gray-50 p-3 rounded-lg flex justify-between items-center font-bold text-lg text-gray-900 mt-4">
        <span>Total:</span>
        <span>
          ${cliente.items.reduce((sum, item) => sum + item.precio, 0).toFixed(2)}
        </span>
      </div>

      {/* Sección de delivery */}
      <div className="border-t pt-3 mt-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                repartidor !== "Sin asignar"
                  ? "bg-green-500"
                  : "bg-gray-300"
              }`}
            />
            <span
              className={`text-xs font-bold uppercase tracking-wide ${
                repartidor !== "Sin asignar"
                  ? "text-green-700"
                  : "text-gray-500"
              }`}
            >
              Delivery
            </span>
          </div>
          <button
            type="button"
            onClick={copiarInfo}
            className={`shrink-0 text-xs font-semibold rounded-full px-3 py-1 transition-colors ${
              copiado
                ? "bg-green-100 text-green-800"
                : "text-blue-600 hover:text-blue-800 border border-blue-200 hover:border-blue-400"
            }`}
          >
            {copiado ? "¡Copiado! ✓" : "📋 Copiar Info"}
          </button>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <select
            value={repartidor}
            onChange={(e) =>
              onActualizarDelivery(e.target.value, asignacion?.costo ?? 0)
            }
            className="border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Sin asignar">Sin asignar</option>
            <option value="Repartidor 1">Repartidor 1</option>
            <option value="Repartidor 2">Repartidor 2</option>
          </select>
          <div className="relative">
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-sm text-gray-400">
              $
            </span>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={costo}
              onChange={(e) =>
                onActualizarDelivery(repartidor, parseFloat(e.target.value) || 0)
              }
              className="w-full border border-gray-300 rounded-lg pl-6 pr-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
