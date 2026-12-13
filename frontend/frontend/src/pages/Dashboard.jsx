import { useAuth } from "../auth/useAuth";

export default function Dashboard() {
  const { user, signOut } = useAuth();

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <a href="/dashboard" className="text-2xl font-bold tracking-tight text-slate-900">JobRadar<span className="text-blue-600">.</span></a>
          <button onClick={signOut} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Sign out</button>
        </div>
      </header>
      <section className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">Your account</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900">Welcome, {user?.fullName}</h1>
        <p className="mt-3 text-slate-600">You’re signed in as {user?.email}.</p>
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">You’re all set</h2>
          <p className="mt-2 text-slate-600">Your JobRadar account is ready. Job discovery features can be added here.</p>
        </div>
      </section>
    </main>
  );
}
