export default function SyncScreen({ message = "Actualizando datos..." }) {
  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/95 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-6">
        <div className="h-16 w-16 rounded-full border-4 border-white/15 border-t-[#8ED4BE] animate-spin" />
        <div className="text-center">
          <p className="text-white text-sm font-black uppercase tracking-[0.22em]">Cargando Alekey</p>
          <p className="mt-2 text-slate-400 text-[10px] uppercase tracking-widest">{message}</p>
        </div>
      </div>
    </div>
  );
}
