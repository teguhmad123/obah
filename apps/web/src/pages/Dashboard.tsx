import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, type Workspace } from '../lib/api';

export function Dashboard() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data } = await api.get<{ workspaces: Workspace[] }>('/workspaces');
    setWorkspaces(data.workspaces);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.post('/workspaces', { name });
    setName('');
    await load();
  };

  if (loading) {
    return <p className="text-slate-400">Loading workspaces...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Workspaces</h1>
      </div>

      <form onSubmit={handleCreate} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New workspace name"
          className="flex-1 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-medium"
        >
          Create
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {workspaces.map((ws) => (
          <Link
            key={ws.id}
            to={`/workspaces/${ws.id}`}
            className="block p-5 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 transition"
          >
            <h2 className="font-semibold text-lg">{ws.name}</h2>
            <p className="text-sm text-slate-400 mt-1">
              {ws._count?.projects ?? 0} projects · {ws._count?.members ?? 0} members
            </p>
          </Link>
        ))}
        {workspaces.length === 0 && (
          <p className="text-slate-400 col-span-full">No workspaces yet. Create one above.</p>
        )}
      </div>
    </div>
  );
}
