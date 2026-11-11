export function HeroBanner() {
  return (
    <section className="relative isolate overflow-hidden rounded-2xl border border-line/80 bg-[#151a24]">
      <img
        src="/banner-mono.jpg"
        alt="Un mono pensativo, en blanco y negro, mirando hacia el horizonte."
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[20%_42%] grayscale-[45%] brightness-[0.86] contrast-[1.05]"
      />

      {/* Mobile: oscurece la base para que el texto respire sobre la foto. */}
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(11,15,25,0.08)_0%,rgba(11,15,25,0.18)_38%,rgba(11,15,25,0.9)_100%)] sm:hidden"
        aria-hidden="true"
      />

      {/* Desktop: deja limpia la izquierda del mono y oscurece la derecha del texto. */}
      <div
        className="absolute inset-0 -z-10 hidden bg-[linear-gradient(90deg,rgba(11,15,25,0.04)_0%,rgba(11,15,25,0.12)_34%,rgba(11,15,25,0.78)_66%,rgba(11,15,25,0.97)_100%)] sm:block"
        aria-hidden="true"
      />

      <div className="relative flex min-h-[320px] items-end justify-end px-6 py-6 sm:min-h-[282px] sm:px-9 sm:py-8">
        <div className="w-full max-w-[570px] text-right">
          <p className="eyebrow text-white/70">Un verano, mil historias.</p>

          <h2 className="mt-3 text-balance font-display text-[31px] italic leading-[1.08] text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.6)] sm:text-[38px] xl:text-[45px]">
            Prefiero morir de pie que vivir de rodillas
          </h2>

          <p className="ml-auto mt-4 max-w-md text-[12.5px] leading-relaxed text-white/75 drop-shadow-[0_1px_12px_rgba(0,0,0,0.7)] sm:text-[13px]">
            Nuevos retos, grandes momentos. Tu próxima historia empieza aquí.
          </p>
        </div>
      </div>
    </section>
  )
}
