import { FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, type Project, type Workspace } from '../lib/api';

export function WorkspaceDetail() {
  const { id } = useParams<{ id: string }>();
  const [workspace, setWorkspace] = useState<Workspace & { projects?: Project[] } | null>(
    null,
  );
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data } = await api.get<{ workspace: Workspace & { projects: Project[] } }>(
      `/workspaces/${id}`,
    );
    setWorkspace(data.workspace);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !id) return;
    await api.post(`/workspaces/${id}/projects`, { name });
    setName('');
    await load();
  };

  if (loading) return <p className="text-slate-400">Loading...</p>;
  if (!workspace) return <p className="text-red-400">Workspace not found</p>;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/" className="text-sm text-indigo-400 hover:underline">
          ← Back to workspaces
        </Link>
        <h1 className="text-2xl font-bold mt-2">{workspace.name}</h1>
      </div>

      <form onSubmit={handleCreateProject} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New project name"
          className="flex-1 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-medium"
        >
          Add project
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2">
        {workspace.projects?.map((project) => (
          <Link
            key={project.id}
            to={`/projects/${project.id}/tasks`}
            className="block p-5 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50"
          >
            <h2 className="font-semibold">{project.name}</h2>
            {project.description && (
              <p className="text-sm text-slate-400 mt-1">{project.description}</p>
            )}
          </Link>
        ))}
        {(!workspace.projects || workspace.projects.length === 0) && (
          <p className="text-slate-400">No projects yet.</p>
        )}
      </div>
    </div>
  );
}
