import {
  Bell,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  supabase,
} from "../../lib/supabase";

import {
  getProductionPendings,
} from "../../services/pendingsService";

export default function AlertsMenu({
  mobile = false,
}) {
  const navigate =
    useNavigate();

  const [
    totalPendiente,
    setTotalPendiente,
  ] = useState(0);

  const cargarTotal =
    useCallback(
      async () => {
        try {
          const rows =
            await getProductionPendings();

          const total =
            rows.reduce(
              (suma, row) =>
                suma +
                Number(
                  row.cantidad_pendiente ||
                    0
                ),
              0
            );

          setTotalPendiente(
            total
          );
        } catch (error) {
          console.error(
            "No se pudo cargar el total pendiente:",
            error
          );
        }
      },
      []
    );

  useEffect(() => {
    cargarTotal();

    let timer = null;

    const actualizar =
      () => {
        window.clearTimeout(
          timer
        );

        timer =
          window.setTimeout(
            cargarTotal,
            180
          );
      };

    const channel =
      supabase.channel(
        `alekey-pendientes-bell-${Math.random()
          .toString(36)
          .slice(2)}`
      );

    [
      "ventas",
      "inventario",
      "reservas_inventario",
    ].forEach(
      (table) => {
        channel.on(
          "postgres_changes",
          {
            event: "*",
            schema:
              "public",
            table,
          },
          actualizar
        );
      }
    );

    channel.subscribe();

    return () => {
      window.clearTimeout(
        timer
      );

      supabase.removeChannel(
        channel
      );
    };
  }, [
    cargarTotal,
  ]);

  const abrirPendientes =
    (event) => {
      event.preventDefault();
      event.stopPropagation();

      navigate(
        "/pendientes"
      );
    };

  return (
    <button
      type="button"
      onClick={
        abrirPendientes
      }
      aria-label="Ir a pendientes"
      title="Pendientes"
      className={`
        relative
        flex
        items-center
        justify-center

        bg-white
        border
        border-slate-100

        text-slate-500

        shadow-lg

        hover:text-slate-900
        hover:shadow-xl

        transition-all

        ${
          mobile
            ? `
              w-11
              h-11
              rounded-2xl
            `
            : `
              w-11
              h-11
              rounded-2xl
              mx-auto
            `
        }
      `}
    >
      <Bell
        size={18}
      />

      {totalPendiente >
        0 && (
        <span
          className="
            absolute
            -top-1
            -right-1

            min-w-5
            h-5
            px-1

            rounded-full

            bg-[#F79598]

            text-white
            text-[8px]
            font-black

            flex
            items-center
            justify-center

            border-2
            border-white

            pointer-events-none
          "
        >
          {totalPendiente >
          99
            ? "99+"
            : totalPendiente}
        </span>
      )}
    </button>
  );
}
