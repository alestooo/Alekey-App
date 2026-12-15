import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollToTop({ trigger }) {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname === "/inventario") {
      try {
        const saved = JSON.parse(
          sessionStorage.getItem(
            "alekey_inventory_location"
          ) || "null"
        );

        if (saved?.restoreScroll === true) {
          return;
        }
      } catch {
        // Continúa con el comportamiento normal.
      }
    }

    const mainContent =
      document.querySelector("main");

    if (mainContent) {
      mainContent.scrollTo({
        top: 0,
        behavior: "instant",
      });
    } else {
      window.scrollTo({
        top: 0,
        behavior: "instant",
      });
    }
  }, [pathname, trigger]);

  return null;
}
