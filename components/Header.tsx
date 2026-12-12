import Image from "next/image";

export function Header() {
  return (
    <header className="border-b border-line bg-surface/80 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between px-5">
        <a href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <Image src="/logo.svg" alt="" width={30} height={30} />
          <span className="text-lg">Clearframe</span>
        </a>
        <nav aria-label="Primary" className="flex items-center gap-1 text-[15px] text-muted sm:gap-5">
          <a className="hidden rounded px-2 py-2 hover:text-ink md:block" href="/#how">How it works</a>
          <a className="hidden rounded px-2 py-2 hover:text-ink md:block" href="/#privacy">Privacy</a>
          <a className="hidden rounded px-2 py-2 hover:text-ink md:block" href="/#faq">FAQ</a>
          <span className="rounded-full border border-line bg-mint px-3 py-1 text-[13px] font-semibold text-brand">100% Free</span>
        </nav>
      </div>
    </header>
  );
}
