import Link from "next/link";
import type { Blog } from "@/components/blog/types";

type BlogListProps = {
  blogs: Blog[];
  onDelete: (id: number) => void;
  onEdit: (blog: Blog) => void;  
  deletingBlogId: number | null;
};

export default function BlogList({ blogs, onDelete, onEdit, deletingBlogId }: BlogListProps) {
  if (blogs.length === 0) {
    return <p className="text-stone-400">No blogs yet.</p>;
  }

  return (
    <div className="space-y-3">
      {blogs.map((blog) => (
        <article
          className="rounded border border-stone-800 bg-stone-900 p-4"
          key={blog.id}
        >
          <h2 className="text-xl font-semibold text-orange-400">{blog.title}</h2>
          <p className="my-2 text-stone-300">{blog.description}</p>

          <div className="flex gap-3 text-sm">
            <Link className="text-orange-400" href={`/blog/${blog.id}`}>
              View
            </Link>
            <button className="text-stone-300" onClick={() => onEdit(blog)}>
              Edit
            </button>
            <button className="text-red-400" onClick={() => onDelete(blog.id)}> 
              {deletingBlogId === blog.id ? "Deleting..." : "Delete"}
             
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
