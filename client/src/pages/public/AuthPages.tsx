import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../lib/api';
import { BrandMark, DemoBadge } from '../../components/common/Shared';
import { Button, Card, FormField, inputCls } from '../../components/ui';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@eventpilot.demo', pass: 'Admin@1234' },
  { label: 'Organizer 1', email: 'organizer1@eventpilot.demo', pass: 'Organizer@1234' },
  { label: 'Organizer 2', email: 'organizer2@eventpilot.demo', pass: 'Organizer@1234' },
  { label: 'Student #1', email: 'student1@eventpilot.demo', pass: 'Student@1234' },
  { label: 'Waitlist Offer', email: 'student51@eventpilot.demo', pass: 'Student@1234' },
  { label: 'Volunteer', email: 'volunteer1@eventpilot.demo', pass: 'Volunteer@1234' },
  { label: 'Judge', email: 'judge1@eventpilot.demo', pass: 'Judge@1234' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(from || getDashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center flex flex-col items-center">
          <BrandMark />
          <h1 className="mt-4 text-2xl font-display font-bold text-navy-900">Sign in to EventPilot</h1>
          <p className="text-sm text-slate-500 mt-1">Access your role-specific campus operations workspace.</p>
        </div>

        <Card className="p-6">
          <form onSubmit={submit} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                {error}
              </div>
            )}
            <FormField label="Email Address" required>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@vitap.ac.in"
                className={inputCls}
                autoComplete="email"
              />
            </FormField>
            <FormField label="Password" required>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={inputCls}
                autoComplete="current-password"
              />
            </FormField>
            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Sign In
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            New student?{' '}
            <Link to="/register" className="font-semibold text-burgundy-700 hover:underline">
              Create student account
            </Link>
          </p>
        </Card>

        {/* Dev-only demo credential quick fill */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick-Fill Demo Accounts
            </span>
            <DemoBadge compact />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                  setError('');
                }}
                className="px-3 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider rounded-sm border border-[#4A443B] bg-[#0F0E0C] text-[#F4EEE2] hover:border-[#E6A91A] hover:text-[#E6A91A] transition"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: 'CSE',
    rollNumber: '',
    phone: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      toast.success('Student account created!');
      navigate('/student', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-5">
        <div className="text-center flex flex-col items-center">
          <BrandMark />
          <h1 className="mt-4 text-2xl font-display font-bold text-navy-900">Create Student Account</h1>
          <p className="text-sm text-slate-500 mt-1">
            Register for campus events, join teams, and receive personal QR passes.
          </p>
        </div>

        <Card className="p-6">
          <form onSubmit={submit} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Full Name" required>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ananya Reddy"
                  className={inputCls}
                />
              </FormField>
              <FormField label="Roll Number">
                <input
                  value={form.rollNumber}
                  onChange={(e) => setForm({ ...form, rollNumber: e.target.value.toUpperCase() })}
                  placeholder="24BCE7100"
                  className={`${inputCls} uppercase`}
                />
              </FormField>
            </div>
            <FormField label="Email Address" required>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@vitapstudent.ac.in"
                className={inputCls}
              />
            </FormField>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Department">
                <select
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className={inputCls}
                >
                  <option>CSE</option>
                  <option>CSE-AI&amp;ML</option>
                  <option>CSE-Data Science</option>
                  <option>ECE</option>
                  <option>Mechanical</option>
                  <option>CSBS</option>
                </select>
              </FormField>
              <FormField label="Phone">
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="9876543210"
                  className={inputCls}
                />
              </FormField>
            </div>
            <FormField label="Password" hint="Minimum 8 chars with at least 1 uppercase letter and 1 number." required>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="StrongPass1"
                className={inputCls}
              />
            </FormField>
            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Create Account
            </Button>
          </form>
          <p className="mt-4 text-center text-[11px] text-slate-500">
            Organizer, Volunteer, and Judge accounts are provisioned by platform administrators.
          </p>
          <p className="mt-2 text-center text-xs text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-burgundy-700 hover:underline">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
