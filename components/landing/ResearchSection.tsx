export function ResearchSection() {
  return (
    <section className="relative bg-primary-tint pt-32 sm:pt-40">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-primary-step-6 to-primary-tint sm:h-40"
      />
      <div className="mx-auto flex max-w-4xl flex-col gap-7 px-4 pb-16 sm:pb-20">
        <blockquote className="max-w-[36ch] text-balance font-serif text-5xl italic leading-[1.1] text-ink sm:text-6xl">
          &ldquo;these videos improve manipulation technique recognition, boost confidence in
          spotting these techniques&rdquo;
        </blockquote>
        <cite className="not-italic text-sm text-muted">
          Roozenbeek, van der Linden, Goldberg, Rathje &amp; Lewandowsky —{" "}
          <a
            href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9401631/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-line underline-offset-2 hover:text-accent-deep"
          >
            Science Advances, 2022
          </a>
        </cite>
        <p className="max-w-[62ch] text-lg leading-relaxed text-ink">
          This comes from a Cambridge-led study on &ldquo;psychological inoculation&rdquo; — the
          idea that a small, safe dose of a manipulation tactic teaches your brain to recognize the
          real thing faster, the same way a vaccine trains your immune system on a weakened threat.
          Practice Studio applies that finding directly: the more you rehearse spotting the pressure
          tactics scammers use, the quicker you&apos;ll catch them when it&apos;s real.
        </p>
      </div>
    </section>
  );
}
