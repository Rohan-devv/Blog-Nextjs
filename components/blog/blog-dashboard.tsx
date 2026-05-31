"use client";

import { useEffect, useState } from "react";
import BlogForm from "@/components/blog/blog-form";
import BlogList from "@/components/blog/blog-list";
import type { Blog } from "@/components/blog/types";
import toast from "react-hot-toast";

type BlogDashboardProps = {
  initialBlogs: Blog[];
};

export default function BlogDashboard({ initialBlogs }: BlogDashboardProps) {
  const [blogs, setBlogs] = useState(initialBlogs);
  const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState(""); 

  const[submitting, setSubmitting] = useState(false); 
  const[deletingBlogId, setDeletingBlogId] = useState<number | null>(null);

  async function fetchBlogs() {
    const response = await fetch("/api/blog");
    const data = await response.json();

    setBlogs(data.data);
  }

  useEffect(() => {
    fetch("/api/blog")
      .then((response) => response.json())
      .then((data) => setBlogs(data.data));
  }, []);

  async function submitBlog(event: React.FormEvent<HTMLFormElement>) { 
    setSubmitting(true);
    event.preventDefault();

    const url = editingBlog ? `/api/blog/${editingBlog.id}` : "/api/blog";
    const method = editingBlog ? "PATCH" : "POST";

    await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title, description }),
    });

    clearForm();
    toast.success("Blog saved successfully!");
    fetchBlogs();
    setSubmitting(false);
  }

  async function deleteBlog(id: number) { 
    setDeletingBlogId(id);
    await fetch(`/api/blog/${id}`, {
      method: "DELETE",
    }); 
    toast.success("Blog deleted successfully!");

    setDeletingBlogId(null);

    fetchBlogs();
  }

  function editBlog(blog: Blog) {
    setEditingBlog(blog);
    setTitle(blog.title);
    setDescription(blog.description ?? "");
  }

  function clearForm() {
    setEditingBlog(null);
    setTitle("");
    setDescription("");
  }

  return (
    <>
      <BlogForm
        description={description}
        isEditing={Boolean(editingBlog)}
        onCancel={clearForm}
        onDescriptionChange={setDescription}
        onSubmit={submitBlog}
        onTitleChange={setTitle}
        title={title} 
        submitting={submitting} 
        
      />
      <BlogList  blogs={blogs} onDelete={deleteBlog} onEdit={editBlog} deletingBlogId={deletingBlogId}  />
    </>
  );
}
