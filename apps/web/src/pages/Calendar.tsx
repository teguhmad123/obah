import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type Task, type Workspace } from '../lib/api';

type TaskWithMeta = Task & { projectName?: string };

export function Calendar() {
  const [tasks, setTasks] = useState<TaskWithMeta[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: wsData } = await api.get<{ workspaces: Workspace[] }>('/workspaces');
      const allTasks: TaskWithMeta[] = [];

      for (const ws of wsData.workspaces) {
        const { data: wsDetail } = await api.get<{
          workspace: { projects: { id: string; name: string }[] };
        }>(`/workspaces/${ws.id}`);

        for (const project of wsDetail.workspace.projects ?? []) {
          const { data: taskData } = await api.get<{ tasks: Task[] }>(
            `/projects/${project.id}/tasks`,
          );
          for (const task of taskData.tasks) {
            if (task.dueDate) {
              allTasks.push({ ...task, projectName: project.name });
            }
          }
        }
      }

      allTasks.sort(
        (a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime(),
      );
      setTasks(allTasks);
      setLoading(false);
    };
    load();
  }, []);

  const grouped = tasks.reduce<Record<string, TaskWithMeta[]>>((acc, task) => {
    const day = new Date(task.dueDate!).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    if (!acc[day]) acc[day] = [];
    acc[day].push(task);
    return acc;
  }, {});

  if (loading) return <p className="text-slate-400">Loading calendar...</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Due date timeline</h1>
      {Object.keys(grouped).length === 0 ? (
        <p className="text-slate-400">No tasks with due dates yet.</p>
      ) : (
        Object.entries(grouped).map(([day, dayTasks]) => (
          <section key={day} className="space-y-2">
            <h2 className="text-sm font-medium text-indigo-400 uppercase tracking-wide">
              {day}
            </h2>
            <ul className="space-y-2 border-l-2 border-indigo-500/30 pl-4">
              {dayTasks.map((task) => (
                <li key={task.id}>
                  <Link
                    to={`/tasks/${task.id}`}
                    className="block p-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-indigo-500/50"
                  >
                    <span className="font-medium">{task.title}</span>
                    <span className="text-sm text-slate-400 ml-2">· {task.projectName}</span>
                    <span className="text-xs text-slate-500 ml-2">
                      {new Date(task.dueDate!).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
