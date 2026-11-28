import { studio } from '../content'

export default function Studio() {
  return (
    <section className="relative z-10 px-5 pb-[14vh] pt-[22vh] md:px-[8vw]">
      <p className="font-brand text-sm font-medium uppercase tracking-[0.3em] text-regolith">The studio</p>
      <h1 className="statement mt-6 max-w-[14ch] text-[clamp(2.8rem,7.6vw,7.5rem)]">Every business deserves to be seen.</h1>
      <p className="mt-10 max-w-[40ch] text-balance font-body text-[1.35rem] leading-snug text-moondust/90">{studio.intro}</p>

      <div className="mt-[14vh] grid gap-8 border-t border-mare/60 pt-12 md:grid-cols-12 md:gap-x-[4vw] md:pt-[7vh]">
        <h2 className="font-brand text-sm font-medium uppercase tracking-[0.3em] text-regolith md:col-span-3">Our vision</h2>
        <p className="statement text-[clamp(1.8rem,3.6vw,3.4rem)] md:col-span-9 md:max-w-[26ch]">{studio.vision}</p>
      </div>

      <ul className="mt-[10vh] grid max-w-6xl gap-x-12 gap-y-16 sm:grid-cols-3">
        {studio.beliefs.map((b) => (
          <li key={b.title} className="border-t border-mare/50 pt-8">
            <img src={`/moon/phase-${b.moon}.png`} alt="" width="88" height="88" loading="lazy" className="h-[88px] w-[88px]" />
            <h3 className="mt-6 font-brand text-3xl font-semibold tracking-[-0.02em]">{b.title}</h3>
            <p className="mt-2 max-w-[30ch] text-[1.1rem] leading-relaxed text-moondust/80">{b.text}</p>
          </li>
        ))}
      </ul>

      <a href="#/contact" className="mt-[12vh] inline-block rounded-full bg-moondust px-7 py-3 font-display text-night transition-colors hover:bg-regolith">Tell us about your business</a>
    </section>
  )
}
