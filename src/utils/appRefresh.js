let refreshInProgress = false;

export function requestAppRefresh(
  path = null,
  message = "Actualizando datos...",
  delay = 1650
) {
  if (refreshInProgress) return;
  refreshInProgress = true;

  // Esta pestaña acaba de completar una acción propia.
  // Oculta cualquier aviso Realtime provocado por esa misma operación.
  window.dispatchEvent(
    new CustomEvent("alekey-own-action-completed")
  );

  const oldOverlay = document.getElementById(
    "alekey-hard-refresh-overlay"
  );

  if (oldOverlay) {
    oldOverlay.remove();
  }

  const overlay =
    document.createElement("div");

  overlay.id =
    "alekey-hard-refresh-overlay";

  overlay.setAttribute(
    "aria-live",
    "polite"
  );

  overlay.innerHTML = `
    <div class="alekey-hard-refresh-spinner"></div>

    <div class="alekey-hard-refresh-title">
      CARGANDO ALEKEY
    </div>

    <div class="alekey-hard-refresh-message">
      ${String(message || "Actualizando datos...")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")}
    </div>
  `;

  const style =
    document.createElement("style");

  style.id =
    "alekey-hard-refresh-style";

  style.textContent = `
    #alekey-hard-refresh-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 14px;
      background: rgba(2, 8, 23, 0.97);
      backdrop-filter: blur(7px);
      -webkit-backdrop-filter: blur(7px);
      color: white;
      font-family: inherit;
    }

    .alekey-hard-refresh-spinner {
      width: 58px;
      height: 58px;
      border-radius: 9999px;
      border: 4px solid rgba(255,255,255,.13);
      border-top-color: #8ED4BE;
      animation: alekey-hard-spin .75s linear infinite;
    }

    .alekey-hard-refresh-title {
      margin-top: 8px;
      font-size: 13px;
      font-weight: 900;
      letter-spacing: .22em;
      text-transform: uppercase;
    }

    .alekey-hard-refresh-message {
      max-width: 80vw;
      color: #94a3b8;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .12em;
      text-align: center;
      text-transform: uppercase;
    }

    @keyframes alekey-hard-spin {
      to {
        transform: rotate(360deg);
      }
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(overlay);

  // Bloquea interacción durante el tiempo muerto.
  document.documentElement.style.overflow =
    "hidden";

  window.setTimeout(() => {
    if (path) {
      // Navegación REAL: fuerza una carga nueva del Historial
      // tanto en PC como en móvil.
      window.location.assign(path);
      return;
    }

    // Recarga REAL de la página actual.
    window.location.reload();
  }, Math.max(900, Number(delay) || 1650));
}
