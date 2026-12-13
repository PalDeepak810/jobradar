
import { Link } from "react-router-dom";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../../auth/api";
import { useAuth } from "../../auth/useAuth";

function Register() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    try {
      const auth = await apiRequest("/auth/register", {
        method: "POST",
        body: {
          fullName: form.get("fullName"),
          email: form.get("email"),
          password: form.get("password"),
        },
      });
      signIn(auth);
      navigate("/dashboard", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">

      {/* Branding Section */}
      <section className="hidden lg:flex flex-col justify-between bg-slate-950 p-14 text-white">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            JobRadar<span className="text-blue-500">.</span>
          </h1>
          <p className="mt-3 text-sm text-slate-400">
            Your next opportunity starts here.
          </p>
        </div>

        <div className="max-w-lg">
          <p className="mb-6 text-sm font-semibold uppercase tracking-widest text-blue-400">
            Find your direction
          </p>

          <h2 className="text-5xl font-bold leading-tight">
            Discover opportunities.
            <span className="text-blue-500"> Build your future.</span>
          </h2>

          <p className="mt-6 text-lg leading-8 text-slate-400">
            Let JobRadar help you discover relevant jobs,
            track opportunities, and move closer to your career goals.
          </p>
        </div>

        <p className="text-sm text-slate-500">
          © 2026 JobRadar. All rights reserved.
        </p>
      </section>

      {/* Registration Form */}
      <section className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">

          <div className="mb-10 lg:hidden">
            <h1 className="text-3xl font-bold text-slate-900">
              JobRadar<span className="text-blue-600">.</span>
            </h1>
          </div>

          <div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Create your account
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Start discovering opportunities tailored to you.
            </p>
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Full name
              </label>
              <input
                name="fullName"
                type="text"
                placeholder="John Doe"
                required
                maxLength={120}
                autoComplete="name"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Email address
              </label>
              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                required
                maxLength={254}
                autoComplete="email"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                name="password"
                type="password"
                placeholder="Create a password"
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Creating account…" : "Create account"}
            </button>

          </form>

          <p className="mt-8 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-blue-600 hover:text-blue-700"
            >
              Sign in
            </Link>
          </p>

        </div>
      </section>
    </div>
  );
}

export default Register;
