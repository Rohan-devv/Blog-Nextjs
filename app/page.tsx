import BlogDashboard from "@/components/blog/blog-dashboard";
import { prisma } from "@/lib/db"; 
import { Toaster } from "react-hot-toast";

export const dynamic = "force-dynamic";

export default async function Home() {
  const blogs = await prisma.blog.findMany({
    orderBy: { id: "desc" },
  });

  return (
    <main className="mx-auto w-full max-w-4xl p-6">
      <h1 className="mb-6 text-3xl font-bold text-orange-500">All Blogs</h1> 
      <Toaster/>
      <BlogDashboard initialBlogs={blogs} />
    </main>
  );
}
