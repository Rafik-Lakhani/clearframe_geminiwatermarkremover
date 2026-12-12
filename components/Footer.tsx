import Image from "next/image";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 py-10 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5 font-semibold">
            <Image src="/logo.svg" alt="" width={26} height={26} /> Clearframe
          </div>
          <p className="mt-3 text-sm text-muted">Only process videos you own or have permission to edit.</p>
          <p className="mt-1 text-sm text-muted">Not affiliated with or endorsed by Google.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          <a className="hover:text-ink" href="/privacy/">Privacy policy</a>
          <a className="hover:text-ink" href="/terms/">Terms of use</a>
          <a className="hover:text-ink" href="/acknowledgments/">Open-source acknowledgments</a>
        </nav>
        <p className="text-sm text-muted">© {new Date().getFullYear()} Clearframe</p>
      </div>
    </footer>
  );
}
