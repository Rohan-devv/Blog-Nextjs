import Link from "next/link";

export default function Header() {
  return (
    <header className="border-b border-orange-500/30 bg-stone-950 px-6 py-4">
      <nav className="mx-auto flex max-w-4xl items-center justify-between">
        <Link className="text-xl font-bold text-orange-500" href="/">
          My Blog
        </Link>

        <div className="flex gap-4 text-sm">
          <Link className="text-stone-300 hover:text-orange-400" href="/">
            Home
          </Link>
          <Link className="text-stone-300 hover:text-orange-400" href="/about">
            About
          </Link>
        </div>
      </nav>
    </header>
  );
}
