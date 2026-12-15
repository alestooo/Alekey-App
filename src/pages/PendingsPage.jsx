import {
  Check,
  ChevronDown,
  ChevronRight,
  FileDown,
  Printer,
  RefreshCw,
  Square,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  jsPDF,
} from "jspdf";

import {
  supabase,
} from "../lib/supabase";

import {
  getProductionPendings,
} from "../services/pendingsService";

const normalizar =
  (value) =>
    String(
      value || ""
    )
      .trim()
      .toLocaleUpperCase(
        "es"
      );

const esOtros =
  (categoria) =>
    normalizar(
      categoria
    ) ===
      "OTROS..." ||
    normalizar(
      categoria
    ) ===
      "OTROS";

const keyRow =
  (row) =>
    `${row.tipo_origen || "stock"}::${row.categoria}::${row.diseno}`;

const ordenarTexto =
  (a, b) =>
    String(a || "").localeCompare(
      String(b || ""),
      "es",
      {
        sensitivity:
          "base",
        numeric: true,
      }
    );

export default function PendingsPage() {
  const [
    rows,
    setRows,
  ] = useState([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  const [
    selected,
    setSelected,
  ] = useState(
    () => new Set()
  );

  const [
    initialized,
    setInitialized,
  ] = useState(false);

  const [
    collapsed,
    setCollapsed,
  ] = useState(
    () => new Set()
  );

  const cargar =
    useCallback(
      async ({
        preserveSelection =
          true,
      } = {}) => {
        try {
          setError("");

          const data =
            await getProductionPendings();

          setRows(data);

          const validKeys =
            new Set(
              data.map(
                keyRow
              )
            );

          setSelected(
            (
              previous
            ) => {
              if (
                !initialized ||
                !preserveSelection
              ) {
                return new Set(
                  validKeys
                );
              }

              const next =
                new Set();

              previous.forEach(
                (key) => {
                  if (
                    validKeys.has(
                      key
                    )
                  ) {
                    next.add(
                      key
                    );
                  }
                }
              );

              /*
               * Los pendientes nuevos que lleguen por Realtime
               * se marcan por defecto, como pidió el flujo.
               */
              data.forEach(
                (row) => {
                  const key =
                    keyRow(
                      row
                    );

                  if (
                    !previous.has(
                      key
                    )
                  ) {
                    next.add(
                      key
                    );
                  }
                }
              );

              return next;
            }
          );

          setInitialized(
            true
          );
        } catch (err) {
          console.error(
            err
          );

          setError(
            err.message ||
              "No se pudieron cargar los pendientes."
          );
        } finally {
          setLoading(
            false
          );
        }
      },
      [
        initialized,
      ]
    );

  useEffect(() => {
    cargar({
      preserveSelection:
        false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let timer = null;

    const schedule =
      () => {
        window.clearTimeout(
          timer
        );

        timer =
          window.setTimeout(
            () =>
              cargar({
                preserveSelection:
                  true,
              }),
            220
          );
      };

    const channel =
      supabase.channel(
        `alekey-pendientes-page-${Math.random()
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
          schedule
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
    cargar,
  ]);

  const grupos =
    useMemo(() => {
      const map =
        new Map();

      rows.forEach(
        (row) => {
          const categoria =
            String(
              row.categoria ||
                "SIN CATEGORÍA"
            ).trim();

          if (
            !map.has(
              categoria
            )
          ) {
            map.set(
              categoria,
              []
            );
          }

          map
            .get(
              categoria
            )
            .push(row);
        }
      );

      return Array.from(
        map.entries()
      )
        .map(
          ([
            categoria,
            items,
          ]) => ({
            categoria,
            items:
              [...items].sort(
                (a, b) =>
                  ordenarTexto(
                    a.diseno,
                    b.diseno
                  )
              ),
          })
        )
        .sort(
          (a, b) => {
            const ao =
              esOtros(
                a.categoria
              );

            const bo =
              esOtros(
                b.categoria
              );

            if (
              ao &&
              !bo
            ) {
              return 1;
            }

            if (
              !ao &&
              bo
            ) {
              return -1;
            }

            return ordenarTexto(
              a.categoria,
              b.categoria
            );
          }
        );
    }, [
      rows,
    ]);

  const totalPendiente =
    useMemo(
      () =>
        rows.reduce(
          (
            total,
            row
          ) =>
            total +
            Number(
              row.cantidad_pendiente ||
                0
            ),
          0
        ),
      [
        rows,
      ]
    );

  const totalSeleccionado =
    useMemo(
      () =>
        rows.reduce(
          (
            total,
            row
          ) =>
            total +
            (
              selected.has(
                keyRow(
                  row
                )
              )
                ? Number(
                    row.cantidad_pendiente ||
                      0
                  )
                : 0
            ),
          0
        ),
      [
        rows,
        selected,
      ]
    );

  const toggleItem =
    (row) => {
      const key =
        keyRow(
          row
        );

      setSelected(
        (
          previous
        ) => {
          const next =
            new Set(
              previous
            );

          if (
            next.has(
              key
            )
          ) {
            next.delete(
              key
            );
          } else {
            next.add(
              key
            );
          }

          return next;
        }
      );
    };

  const estadoGrupo =
    (grupo) => {
      const keys =
        grupo.items.map(
          keyRow
        );

      const count =
        keys.filter(
          (key) =>
            selected.has(
              key
            )
        ).length;

      if (
        count === 0
      ) {
        return "none";
      }

      if (
        count ===
        keys.length
      ) {
        return "all";
      }

      return "partial";
    };

  const toggleGrupo =
    (grupo) => {
      const state =
        estadoGrupo(
          grupo
        );

      setSelected(
        (
          previous
        ) => {
          const next =
            new Set(
              previous
            );

          grupo.items.forEach(
            (row) => {
              const key =
                keyRow(
                  row
                );

              if (
                state ===
                "all"
              ) {
                next.delete(
                  key
                );
              } else {
                next.add(
                  key
                );
              }
            }
          );

          return next;
        }
      );
    };

  const seleccionarTodo =
    () => {
      setSelected(
        new Set(
          rows.map(
            keyRow
          )
        )
      );
    };

  const limpiarSeleccion =
    () => {
      setSelected(
        new Set()
      );
    };

  const toggleCollapsed =
    (categoria) => {
      setCollapsed(
        (
          previous
        ) => {
          const next =
            new Set(
              previous
            );

          if (
            next.has(
              categoria
            )
          ) {
            next.delete(
              categoria
            );
          } else {
            next.add(
              categoria
            );
          }

          return next;
        }
      );
    };

  const selectedGroups =
    useMemo(
      () =>
        grupos
          .map(
            (grupo) => ({
              ...grupo,
              items:
                grupo.items.filter(
                  (row) =>
                    selected.has(
                      keyRow(
                        row
                      )
                    )
                ),
            })
          )
          .filter(
            (grupo) =>
              grupo.items.length >
              0
          ),
      [
        grupos,
        selected,
      ]
    );

  const generarPDF =
    (printAfter = false) => {
      if (
        totalSeleccionado <=
        0
      ) {
        window.alert(
          "Selecciona al menos un pendiente."
        );

        return;
      }

      const doc =
        new jsPDF({
          unit: "mm",
          format: "letter",
          orientation:
            "portrait",
        });

      const pageWidth =
        doc.internal.pageSize.getWidth();

      const pageHeight =
        doc.internal.pageSize.getHeight();

      const margin =
        17;

      let y =
        20;

      const nuevaPagina =
        (
          needed = 15
        ) => {
          if (
            y + needed >
            pageHeight - 18
          ) {
            doc.addPage();
            y = 18;
          }
        };

      doc.setTextColor(
        30,
        41,
        59
      );

      doc.setFont(
        "helvetica",
        "bold"
      );

      doc.setFontSize(
        19
      );

      doc.text(
        "ALEKEY",
        margin,
        y
      );

      y += 8;

      doc.setFontSize(
        14
      );

      doc.text(
        "PENDIENTES",
        margin,
        y
      );

      doc.setFont(
        "helvetica",
        "normal"
      );

      doc.setFontSize(
        8
      );

      doc.setTextColor(
        100,
        116,
        139
      );

      const fecha =
        new Intl.DateTimeFormat(
          "es-CR",
          {
            dateStyle:
              "long",
          }
        ).format(
          new Date()
        );

      doc.text(
        fecha,
        margin,
        y + 6
      );

      y += 15;

      selectedGroups.forEach(
        (grupo) => {
          nuevaPagina(
            20
          );

          doc.setTextColor(
            30,
            41,
            59
          );

          doc.setFont(
            "helvetica",
            "bold"
          );

          doc.setFontSize(
            10
          );

          doc.text(
            normalizar(
              grupo.categoria
            ),
            margin,
            y
          );

          y += 3;

          doc.setDrawColor(
            203,
            213,
            225
          );

          doc.line(
            margin,
            y,
            pageWidth -
              margin,
            y
          );

          y += 6;

          let subtotal =
            0;

          grupo.items.forEach(
            (row) => {
              nuevaPagina(
                9
              );

              const cantidad =
                Number(
                  row.cantidad_pendiente ||
                    0
                );

              subtotal +=
                cantidad;

              doc.setFont(
                "helvetica",
                "normal"
              );

              doc.setFontSize(
                9
              );

              doc.setTextColor(
                51,
                65,
                85
              );

              const label =
                String(
                  row.diseno ||
                    "Sin diseño"
                );

              const maxWidth =
                pageWidth -
                margin * 2 -
                28;

              const lines =
                doc.splitTextToSize(
                  label,
                  maxWidth
                );

              doc.text(
                lines,
                margin + 2,
                y
              );

              doc.setFont(
                "helvetica",
                "bold"
              );

              doc.text(
                String(
                  cantidad
                ),
                pageWidth -
                  margin,
                y,
                {
                  align:
                    "right",
                }
              );

              y +=
                Math.max(
                  6,
                  lines.length *
                    4.5
                );
            }
          );

          nuevaPagina(
            10
          );

          doc.setFont(
            "helvetica",
            "bold"
          );

          doc.setFontSize(
            8
          );

          doc.setTextColor(
            100,
            116,
            139
          );

          doc.text(
            `SUBTOTAL ${subtotal}`,
            pageWidth -
              margin,
            y,
            {
              align:
                "right",
            }
          );

          y += 10;
        }
      );

      nuevaPagina(
        18
      );

      doc.setDrawColor(
        148,
        163,
        184
      );

      doc.line(
        margin,
        y,
        pageWidth -
          margin,
        y
      );

      y += 8;

      doc.setTextColor(
        15,
        23,
        42
      );

      doc.setFont(
        "helvetica",
        "bold"
      );

      doc.setFontSize(
        11
      );

      doc.text(
        "TOTAL PENDIENTE SELECCIONADO",
        margin,
        y
      );

      doc.text(
        String(
          totalSeleccionado
        ),
        pageWidth -
          margin,
        y,
        {
          align:
            "right",
        }
      );

      const filename =
        `Alekey_Pendientes_${new Date()
          .toISOString()
          .slice(0, 10)}.pdf`;

      if (
        printAfter
      ) {
        doc.autoPrint();

        const url =
          doc.output(
            "bloburl"
          );

        window.open(
          url,
          "_blank",
          "noopener,noreferrer"
        );
      } else {
        doc.save(
          filename
        );
      }
    };

  return (
    <div
      className="
        min-h-full
        px-5
        sm:px-8
        lg:px-12
        py-8
        pb-28
        lg:pb-10

        text-slate-800
      "
    >
      <div
        className="
          max-w-[1250px]
          mx-auto
        "
      >
        <div
          className="
            flex
            flex-col
            xl:flex-row
            xl:items-end
            xl:justify-between

            gap-5

            mb-8
          "
        >
          <div>
            <p
              className="
                text-[9px]
                uppercase
                tracking-[0.28em]
                text-slate-400
                mb-2
              "
            >
              Producción Alekey
            </p>

            <h1
              className="
                text-3xl
                sm:text-4xl
                font-black
                italic
                uppercase
                tracking-tight
              "
            >
              Pendientes
            </h1>

            <p
              className="
                mt-3
                text-xs
                text-slate-500
                max-w-2xl
              "
            >
              Lista agrupada de piezas que todavía faltan por cubrir.
              Los checkbox solo controlan qué entra al PDF; no cambian
              ventas ni inventario.
            </p>
          </div>

          <div
            className="
              flex
              flex-wrap
              gap-2
            "
          >
            <button
              type="button"
              onClick={
                seleccionarTodo
              }
              className="
                rounded-xl
                border
                border-slate-200
                bg-white
                px-4
                py-3
                text-[9px]
                uppercase
                tracking-wider
                font-black
              "
            >
              Seleccionar todo
            </button>

            <button
              type="button"
              onClick={
                limpiarSeleccion
              }
              className="
                rounded-xl
                border
                border-slate-200
                bg-white
                px-4
                py-3
                text-[9px]
                uppercase
                tracking-wider
                font-black
              "
            >
              Limpiar
            </button>

            <button
              type="button"
              onClick={() =>
                cargar({
                  preserveSelection:
                    true,
                })
              }
              className="
                rounded-xl
                border
                border-slate-200
                bg-white
                px-4
                py-3
                text-slate-500
              "
              title="Actualizar"
            >
              <RefreshCw
                size={16}
              />
            </button>
          </div>
        </div>

        <div
          className="
            grid
            grid-cols-1
            sm:grid-cols-3
            gap-3
            mb-7
          "
        >
          <Summary
            label="Pendiente total"
            value={
              totalPendiente
            }
          />

          <Summary
            label="Seleccionado"
            value={
              totalSeleccionado
            }
            accent
          />

          <Summary
            label="Tipos pendientes"
            value={
              rows.length
            }
          />
        </div>

        {error && (
          <div
            className="
              mb-5
              rounded-2xl
              border
              border-red-200
              bg-red-50
              p-4
              text-xs
              text-red-600
            "
          >
            {error}
          </div>
        )}

        {loading ? (
          <div
            className="
              py-24
              text-center
              text-xs
              uppercase
              tracking-widest
              text-slate-400
            "
          >
            Cargando pendientes...
          </div>
        ) : grupos.length ===
          0 ? (
          <div
            className="
              rounded-[2rem]
              border
              border-slate-200
              bg-white
              py-20
              px-6
              text-center
            "
          >
            <div
              className="
                text-4xl
                mb-4
              "
            >
              ✓
            </div>

            <h2
              className="
                font-black
                uppercase
                italic
              "
            >
              No hay pendientes
            </h2>

            <p
              className="
                text-xs
                text-slate-400
                mt-2
              "
            >
              Cuando falten piezas de algún pedido aparecerán aquí automáticamente.
            </p>
          </div>
        ) : (
          <div
            className="
              space-y-4
            "
          >
            {grupos.map(
              (grupo) => {
                const state =
                  estadoGrupo(
                    grupo
                  );

                const subtotal =
                  grupo.items.reduce(
                    (
                      total,
                      row
                    ) =>
                      total +
                      Number(
                        row.cantidad_pendiente ||
                          0
                      ),
                    0
                  );

                const isCollapsed =
                  collapsed.has(
                    grupo.categoria
                  );

                return (
                  <section
                    key={
                      grupo.categoria
                    }
                    className="
                      overflow-hidden
                      rounded-[1.8rem]
                      border
                      border-slate-200
                      bg-white
                      shadow-sm
                    "
                  >
                    <div
                      className="
                        flex
                        items-center
                        gap-3
                        p-4
                        sm:p-5
                        bg-slate-700
                      "
                    >
                      <SelectionBox
                        state={
                          state
                        }
                        onClick={() =>
                          toggleGrupo(
                            grupo
                          )
                        }
                        title="Seleccionar categoría completa"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          toggleCollapsed(
                            grupo.categoria
                          )
                        }
                        className="
                          flex-1
                          min-w-0
                          flex
                          items-center
                          gap-3
                          text-left
                        "
                      >
                        {isCollapsed ? (
                          <ChevronRight
                            size={17}
                            className="text-slate-400"
                          />
                        ) : (
                          <ChevronDown
                            size={17}
                            className="text-slate-400"
                          />
                        )}

                        <div
                          className="
                            min-w-0
                          "
                        >
                          <h2
                            className="
                              truncate
                              text-sm
                              sm:text-base
                              font-black
                              italic
                              uppercase
                            "
                          >
                            {grupo.categoria}
                          </h2>

                          <p
                            className="
                              mt-1
                              text-[8px]
                              uppercase
                              tracking-widest
                              text-slate-400
                            "
                          >
                            {grupo.items.length} diseño(s)
                          </p>
                        </div>
                      </button>

                      <div
                        className="
                          text-right
                        "
                      >
                        <div
                          className="
                            text-xl
                            font-black
                            italic
                          "
                        >
                          {subtotal}
                        </div>

                        <div
                          className="
                            text-[7px]
                            uppercase
                            tracking-widest
                            text-slate-400
                          "
                        >
                          pendientes
                        </div>
                      </div>
                    </div>

                    {!isCollapsed && (
                      <div
                        className="
                          divide-y
                          divide-slate-100
                        "
                      >
                        {grupo.items.map(
                          (row) => {
                            const checked =
                              selected.has(
                                keyRow(
                                  row
                                )
                              );

                            return (
                              <button
                                type="button"
                                key={
                                  keyRow(
                                    row
                                  )
                                }
                                onClick={() =>
                                  toggleItem(
                                    row
                                  )
                                }
                                className="
                                  w-full
                                  flex
                                  items-center
                                  gap-4
                                  px-5
                                  py-4
                                  text-left
                                  hover:bg-[#182235]
                                  transition
                                "
                              >
                                <SelectionBox
                                  state={
                                    checked
                                      ? "all"
                                      : "none"
                                  }
                                  passive
                                />

                                <div
                                  className="
                                    flex-1
                                    min-w-0
                                  "
                                >
                                  <div
                                    className="
                                      text-xs
                                      sm:text-sm
                                      font-black
                                      uppercase
                                    "
                                  >
                                    {row.diseno}
                                  </div>

                                  {row.tipo_origen ===
                                    "manual" && (
                                    <div
                                      className="
                                        mt-1
                                        text-[7px]
                                        uppercase
                                        tracking-widest
                                        text-[#F79598]
                                      "
                                    >
                                      Pedido manual / OTROS...
                                    </div>
                                  )}
                                </div>

                                <div
                                  className="
                                    min-w-[70px]
                                    text-right
                                  "
                                >
                                  <div
                                    className="
                                      text-lg
                                      font-black
                                      italic
                                    "
                                  >
                                    {Number(
                                      row.cantidad_pendiente ||
                                        0
                                    )}
                                  </div>

                                  <div
                                    className="
                                      text-[7px]
                                      uppercase
                                      tracking-widest
                                      text-slate-400
                                    "
                                  >
                                    piezas
                                  </div>
                                </div>
                              </button>
                            );
                          }
                        )}
                      </div>
                    )}
                  </section>
                );
              }
            )}
          </div>
        )}

        {grupos.length >
          0 && (
          <div
            className="
              sticky
              bottom-4
              z-20

              mt-7

              rounded-[1.7rem]
              border
              border-slate-200

              bg-white/95
              backdrop-blur-xl

              shadow-2xl

              p-3
              sm:p-4

              flex
              flex-col
              sm:flex-row
              sm:items-center
              gap-3
            "
          >
            <div
              className="
                flex-1
                px-2
              "
            >
              <div
                className="
                  text-[8px]
                  uppercase
                  tracking-widest
                  text-slate-400
                "
              >
                Para producir
              </div>

              <div
                className="
                  text-2xl
                  font-black
                  italic
                "
              >
                {totalSeleccionado} piezas
              </div>
            </div>

            <button
              type="button"
              disabled={
                totalSeleccionado <=
                0
              }
              onClick={() =>
                generarPDF(
                  false
                )
              }
              className="
                flex
                items-center
                justify-center
                gap-2

                rounded-xl

                bg-[#8ED4BE]

                px-5
                py-3

                text-[9px]
                uppercase
                tracking-wider
                font-black

                text-slate-900

                disabled:opacity-40
              "
            >
              <FileDown
                size={16}
              />

              Descargar PDF
            </button>

            <button
              type="button"
              disabled={
                totalSeleccionado <=
                0
              }
              onClick={() =>
                generarPDF(
                  true
                )
              }
              className="
                flex
                items-center
                justify-center
                gap-2

                rounded-xl

                bg-slate-900

                px-5
                py-3

                text-[9px]
                uppercase
                tracking-wider
                font-black

                text-white

                disabled:opacity-40
              "
            >
              <Printer
                size={16}
              />

              Imprimir
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Summary({
  label,
  value,
  accent = false,
}) {
  return (
    <div
      className={`
        rounded-2xl
        border
        p-4

        ${
          accent
            ? "border-[#8ED4BE]/40 bg-[#8ED4BE]/10"
            : "border-slate-200 bg-white"
        }
      `}
    >
      <div
        className="
          text-[8px]
          uppercase
          tracking-widest
          text-slate-400
        "
      >
        {label}
      </div>

      <div
        className="
          mt-1
          text-2xl
          font-black
          italic
        "
      >
        {value}
      </div>
    </div>
  );
}

function SelectionBox({
  state,
  onClick,
  passive = false,
  title,
}) {
  const selected =
    state ===
    "all";

  const partial =
    state ===
    "partial";

  const content =
    partial ? (
      <span
        className="
          text-sm
          font-black
          leading-none
        "
      >
        —
      </span>
    ) : selected ? (
      <Check
        size={14}
        strokeWidth={4}
      />
    ) : (
      <Square
        size={13}
        strokeWidth={2}
        className="opacity-30"
      />
    );

  if (
    passive
  ) {
    return (
      <span
        className={`
          w-6
          h-6
          rounded-lg
          border

          flex
          items-center
          justify-center

          ${
            selected ||
            partial
              ? "border-[#8ED4BE] bg-[#8ED4BE] text-slate-900"
              : "border-slate-200 bg-white text-slate-400"
          }
        `}
      >
        {content}
      </span>
    );
  }

  return (
    <button
      type="button"
      title={title}
      onClick={
        (
          event
        ) => {
          event.stopPropagation();

          onClick?.();
        }
      }
      className={`
        w-7
        h-7
        shrink-0
        rounded-lg
        border

        flex
        items-center
        justify-center

        transition

        ${
          selected ||
          partial
            ? "border-[#8ED4BE] bg-[#8ED4BE] text-slate-900"
            : "border-slate-200 bg-white text-slate-400"
        }
      `}
    >
      {content}
    </button>
  );
}
