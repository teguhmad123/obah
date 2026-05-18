import { FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type Project, type Task } from '../lib/api';

const STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;

const statusColor: Record<string, string> = {
  TODO: 'bg-slate-700',
  IN_PROGRESS: 'bg-amber-600',
  DONE: 'bg-emerald-600',
};

const priorityColor: Record<string, string> = {
  LOW: 'text-slate-400',
  MEDIUM: 'text-blue-400',
  HIGH: 'text-orange-400',
  URGENT: 'text-red-400',
};

export function ProjectTasks() {
  const { projectId } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [loading, setLoading] = useState(true);

  const loadTasks = async () => {
    const params: Record<string, string> = {};
    if (filterStatus) params.status = filterStatus;
    if (filterPriority) params.priority = filterPriority;
    const { data } = await api.get<{ tasks: Task[] }>(`/projects/${projectId}/tasks`, {
      params,
    });
    setTasks(data.tasks);
  };

  const load = async () => {
    const [projRes] = await Promise.all([
      api.get<{ project: Project }>(`/projects/${projectId}`),
    ]);
    setProject(projRes.data.project);
    await loadTasks();
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [projectId]);

  useEffect(() => {
    if (!loading) loadTasks();
  }, [filterStatus, filterPriority]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await api.post(`/projects/${projectId}/tasks`, { title });
    setTitle('');
    await loadTasks();
  };

  if (loading) return <p className="text-slate-400">Loading...</p>;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={`/workspaces/${project?.workspaceId}`}
          className="text-sm text-indigo-400 hover:underline"
        >
          ← Back to workspace
        </Link>
        <h1 className="text-2xl font-bold mt-2">{project?.name} — Tasks</h1>
      </div>

      <form onSubmit={handleCreate} className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New task title"
          className="flex-1 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-medium"
        >
          Add task
        </button>
      </form>

      <div className="flex flex-wrap gap-3">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </select>
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm"
        >
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        {tasks.map((task) => (
          <Link
            key={task.id}
            to={`/tasks/${task.id}`}
            className="flex items-center gap-3 p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50"
          >
            <span
              className={`text-xs px-2 py-0.5 rounded ${statusColor[task.status] ?? 'bg-slate-700'}`}
            >
              {task.status.replace('_', ' ')}
            </span>
            <span className="flex-1 font-medium">{task.title}</span>
            <span className={`text-xs ${priorityColor[task.priority]}`}>{task.priority}</span>
            {task.dueDate && (
              <span className="text-xs text-slate-400">
                {new Date(task.dueDate).toLocaleDateString()}
              </span>
            )}
            {task.assignee && (
              <span className="text-xs text-slate-500">{task.assignee.name}</span>
            )}
          </Link>
        ))}
        {tasks.length === 0 && <p className="text-slate-400">No tasks match filters.</p>}
      </div>
    </div>
  );
}
