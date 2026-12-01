/** Se muestra al instante mientras llega la pantalla: al tocar un enlace la persona ve respuesta de inmediato. */
export default function Cargando() {
  const bloque = "animate-pulse rounded-xl bg-line/70 motion-reduce:animate-none";
  return (
    <div role="status" aria-label="Cargando" aria-busy="true">
      <div className={`${bloque} h-8 w-48`} />
      <div className={`${bloque} mt-2 h-4 w-32`} />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className={`${bloque} h-24`} />)}
      </div>
      <div className={`${bloque} mt-6 h-72`} />
    </div>
  );
}
