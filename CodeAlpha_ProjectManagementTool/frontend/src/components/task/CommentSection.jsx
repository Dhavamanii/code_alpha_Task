import { Check, Pencil, Send, Trash2, X } from "lucide-react";
import { useState } from "react";
import Avatar from "../ui/Avatar";
import EmptyState from "../ui/EmptyState";
import { MessageSquare } from "lucide-react";
import { formatRelative } from "../../utils/date";
import { useAuthStore } from "../../store/authStore";

export default function CommentSection({ comments = [], onAdd, onUpdate, onRemove }) {
  const { user } = useAuthStore();
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editContent, setEditContent] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (!content.trim()) return;
    onAdd(content.trim());
    setContent("");
  }

  function startEdit(comment) {
    setEditingId(comment.id);
    setEditContent(comment.content);
  }

  function saveEdit(id) {
    if (!editContent.trim()) return;
    onUpdate(id, editContent.trim());
    setEditingId(null);
  }

  return (
    <div>
      <h4 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Comments ({comments.length})</h4>

      {comments.length === 0 ? (
        <div className="py-4">
          <EmptyState icon={MessageSquare} title="No comments yet" description="Start the conversation about this task." />
        </div>
      ) : (
        <div className="space-y-4">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-2.5">
              <Avatar name={c.author?.name} color={c.author?.avatar_color} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-2.5 dark:bg-slate-800">
                  <div className="mb-0.5 flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{c.author?.name}</span>
                    <span className="text-[11px] text-slate-400">{formatRelative(c.created_at)}</span>
                  </div>
                  {editingId === c.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-900"
                        autoFocus
                      />
                      <button onClick={() => saveEdit(c.id)} className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10">
                        <Check className="h-4 w-4" />
                      </button>
                      <button onClick={() => setEditingId(null)} className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{c.content}</p>
                  )}
                </div>
                {c.author_id === user?.id && editingId !== c.id && (
                  <div className="mt-1 flex gap-3 pl-1">
                    <button onClick={() => startEdit(c)} className="flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-primary-600">
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button onClick={() => onRemove(c.id)} className="flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-red-500">
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        <Avatar name={user?.name} color={user?.avatar_color} size="sm" />
        <input
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write a comment... use @name to mention"
          className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm placeholder:text-slate-400 focus:border-primary-500 btn-focus dark:border-slate-700 dark:bg-slate-800"
        />
        <button type="submit" disabled={!content.trim()} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-600 text-white disabled:opacity-40">
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
