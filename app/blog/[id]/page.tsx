import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

export const revalidate = 60;

export async function generateStaticParams() {
  const blogs = await prisma.blog.findMany({
    select: { id: true },
  });

  return blogs.map((blog) => ({
    id: String(blog.id),
  }));
}

export default async function BlogPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const blog = await prisma.blog.findUnique({
    where: { id: Number(id) },
  });

  if (!blog) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-4xl p-6">
      <Link className="text-sm text-orange-400" href="/">
        Back to blogs
      </Link>

      <article className="mt-4 rounded border border-orange-500/30 bg-stone-900 p-5">
        <h1 className="text-3xl font-bold text-orange-500">{blog.title}</h1>
        <p className="mt-3 text-stone-300">{blog.description}</p>
      </article>
    </main>
  );
}
