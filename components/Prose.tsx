import { Footer } from "./Footer";
import { Header } from "./Header";

export function Prose({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-[720px] px-5 pt-14">
        <h1 className="text-4xl font-bold">{title}</h1>
        <div className="mt-6 space-y-4 leading-relaxed text-muted [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_a]:text-brand [&_a]:underline">{children}</div>
      </main>
      <Footer />
    </>
  );
}
