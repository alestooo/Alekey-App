export function requestAppRefresh(path = null, message = "Actualizando datos...") {
  window.dispatchEvent(
    new CustomEvent("alekey:hard-refresh", {
      detail: { path, message },
    })
  );
}
