import type { FormEvent } from "react";

type BlogFormProps = {
  description: string;
  isEditing: boolean;
  onCancel: () => void;
  onDescriptionChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onTitleChange: (value: string) => void;
  title: string; 
  submitting: boolean;
};

export default function BlogForm({
  description,
  isEditing,
  onCancel,
  onDescriptionChange,
  onSubmit,
  onTitleChange,
  title,
  submitting,
}: BlogFormProps) {
  return (
    <form
      className="mb-6 rounded border border-orange-500/30 bg-stone-900 p-4"
      onSubmit={onSubmit}
    >
      <h2 className="mb-4 text-xl font-semibold text-orange-400">
        {isEditing ? "Edit Blog" : "Create Blog"}
      </h2>

      <input
        className="mb-3 w-full rounded border border-stone-700 bg-stone-950 p-2 outline-none focus:border-orange-500"
        onChange={(event) => onTitleChange(event.target.value)}
        placeholder="Title"
        required
        type="text"
        value={title}
      />

      <textarea
        className="mb-3 w-full rounded border border-stone-700 bg-stone-950 p-2 outline-none focus:border-orange-500"
        onChange={(event) => onDescriptionChange(event.target.value)}
        placeholder="Description"
        required
        value={description}
      />

      <button
        className="rounded bg-orange-500 px-4 py-2 text-stone-950"
        disabled={submitting}
        type="submit">
         {submitting
    ? "Saving..."
    : isEditing
      ? "Update"
      : "Create"}
      </button>

      {isEditing && (
        <button
          className="ml-2 rounded border border-stone-600 px-4 py-2"
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
      )}
    </form>
  );
}
