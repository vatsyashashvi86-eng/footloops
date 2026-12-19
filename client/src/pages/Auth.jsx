import { useState } from 'react';
import { Link, useLocation, useNavigate, Navigate } from '../lib/router';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ErrorBox } from '../components/ui';

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="container-x grid min-h-[70vh] place-items-center py-12">
      <div className="card fade-in w-full max-w-md p-8">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-1 text-sm text-ink/60">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <p className="mt-6 text-center text-sm text-ink/60">{footer}</p>
      </div>
    </div>
  );
}

export function Login() {
  const { login, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      toast(`Welcome back, ${u.name.split(' ')[0]}!`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle={location.state?.from ? 'Please log in to continue.' : 'Sign in to your Footloop account.'}
      footer={<>New to Footloop? <Link to="/register" state={location.state} className="font-semibold text-ink underline">Create an account</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" required className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" />
        </div>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <div className="mt-5 rounded-xl bg-mist p-3 text-xs text-muted">
        <p className="mb-1 font-semibold text-ink">Demo accounts (click to fill)</p>
        <button type="button" className="block underline" onClick={() => setForm({ email: 'shopper@footloop.com', password: 'Shopper@123' })}>Shopper: shopper@footloop.com</button>
        <button type="button" className="block underline" onClick={() => setForm({ email: 'admin@footloop.com', password: 'Admin@123' })}>Admin: admin@footloop.com</button>
      </div>
    </AuthShell>
  );
}

export function Register() {
  const { register, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/shop';
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      await register(form.name, form.email, form.password);
      toast('Account created. Happy shopping!');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const field = (key, label, type = 'text', auto) => (
    <div>
      <label className="label" htmlFor={key}>{label}</label>
      <input id={key} type={type} required className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} autoComplete={auto} />
    </div>
  );

  return (
    <AuthShell
      title="Create your account"
      subtitle="Save your bag, check out faster and track your orders."
      footer={<>Already have an account? <Link to="/login" state={location.state} className="font-semibold text-ink underline">Log in</Link></>}
    >
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        {field('name', 'Full name', 'text', 'name')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password (min 6 characters)', 'password', 'new-password')}
        {field('confirm', 'Confirm password', 'password', 'new-password')}
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Creating account…' : 'Sign up'}</button>
      </form>
    </AuthShell>
  );
}
