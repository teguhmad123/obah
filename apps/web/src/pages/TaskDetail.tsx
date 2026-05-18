import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type Task } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;

export function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const { data } = await api.get<{ task: Task & { project: { id: string; workspaceId: string } } }>(
      `/tasks/${id}`,
    );
    setTask(data.task);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!task) return;
    setSaving(true);
    const form = new FormData(e.currentTarget);
    await api.patch(`/tasks/${id}`, {
      title: form.get('title'),
      description: form.get('description') || null,
      status: form.get('status'),
      priority: form.get('priority'),
      dueDate: form.get('dueDate')
        ? new Date(form.get('dueDate') as string).toISOString()
        : null,
      assigneeId: user?.id ?? null,
    });
    await load();
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!confirm('Delete this task?')) return;
    await api.delete(`/tasks/${id}`);
    navigate(`/projects/${task?.projectId}/tasks`);
  };

  if (loading) return <p className="text-slate-400">Loading...</p>;
  if (!task) return <p className="text-red-400">Task not found</p>;

  return (
    <div className="max-w-xl space-y-6">
      <Link
        to={`/projects/${task.projectId}/tasks`}
        className="text-sm text-indigo-400 hover:underline"
      >
        ← Back to tasks
      </Link>

      <form onSubmit={handleSave} className="space-y-4 bg-slate-900 border border-slate-800 rounded-xl p-6">
        <input
          name="title"
          defaultValue={task.title}
          className="w-full text-xl font-bold bg-transparent border-b border-slate-700 pb-2"
          required
        />
        <textarea
          name="description"
          defaultValue={task.description ?? ''}
          placeholder="Description"
          rows={4}
          className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700"
        />
        <div className="grid grid-cols-2 gap-4">
          <label className="text-sm text-slate-400">
            Status
            <select
              name="status"
              defaultValue={task.status}
              className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace('_', ' ')}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-400">
            Priority
            <select
              name="priority"
              defaultValue={task.priority}
              className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="text-sm text-slate-400 block">
          Due date
          <input
            type="datetime-local"
            name="dueDate"
            defaultValue={
              task.dueDate
                ? new Date(task.dueDate).toISOString().slice(0, 16)
                : ''
            }
            className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700"
          />
        </label>
        {task.assignee && (
          <p className="text-sm text-slate-400">
            Assignee: <span className="text-slate-200">{task.assignee.name}</span>
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-medium disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="px-4 py-2 rounded-lg border border-red-800 text-red-400 hover:bg-red-950"
          >
            Delete
          </button>
        </div>
      </form>
    </div>
  );
}
