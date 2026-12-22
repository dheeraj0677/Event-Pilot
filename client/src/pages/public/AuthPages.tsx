import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Building2, GraduationCap } from 'lucide-react';
import { toast } from 'sonner';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../lib/api';
import { BrandMark, DemoBadge } from '../../components/common/Shared';
import { GoogleSignInButton } from '../../components/common/GoogleSignInButton';
import { Button, Card, FormField, inputCls } from '../../components/ui';

const STUDENT_DEMO = [
  { label: 'Student #1 (Registered)', email: 'student1@eventpilot.demo', pass: 'Student@1234' },
  { label: 'Student #51 (Waitlist Offer)', email: 'student51@eventpilot.demo', pass: 'Student@1234' },
];

const CLUB_DEMO = [
  { label: 'CodeCraft Club', email: 'organizer1@eventpilot.demo', pass: 'Organizer@1234' },
  { label: 'GDG VIT-AP', email: 'organizer2@eventpilot.demo', pass: 'Organizer@1234' },
  { label: 'Campus Admin', email: 'admin@eventpilot.demo', pass: 'Admin@1234' },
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
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#E8EFEA] text-[#163A2F] px-3 py-1 text-xs font-medium">
            <GraduationCap className="h-3.5 w-3.5" /> Student Login
          </div>
          <h1 className="mt-3 text-3xl font-display font-semibold text-[#163A2F]">Sign in to EventPilot</h1>
          <p className="text-sm text-[#686B64] mt-1">Browse campus events, save favorites, and register easily.</p>
        </div>

        <Card className="p-6 space-y-4">
          <GoogleSignInButton portal="student" label="Continue with Google" onSuccessPath={from} />

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#ECEAE3]" />
            <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-[#686B64]">or with email</span>
            <div className="flex-grow border-t border-[#ECEAE3]" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            {error && (
              <div className="rounded-lg bg-[#FDF3F0] border border-[#F1C1B1] px-3.5 py-2.5 text-xs font-medium text-[#9B2C1B]">
                {error}
              </div>
            )}
            <FormField label="Email Address" required>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@vitapstudent.ac.in"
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

          <div className="pt-2 flex items-center justify-between text-xs text-[#686B64]">
            <Link to="/register" className="font-semibold text-[#163A2F] hover:underline">
              Create student account
            </Link>
            <Link to="/login/club" className="font-semibold text-[#BF5333] hover:underline">
              Club Admin Login &rarr;
            </Link>
          </div>
        </Card>

        <Card className="p-4 bg-[#FAF9F5]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#686B64]">Quick-Fill Student Demo</span>
            <DemoBadge compact />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {STUDENT_DEMO.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => { setEmail(acc.email); setPassword(acc.pass); setError(''); }}
                className="px-2.5 py-1 text-[11px] font-medium rounded-full border border-[#D4D1C6] bg-white text-[#1F2421] hover:border-[#163A2F] transition"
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

export function ClubLoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === 'student') {
        setError('This is a Student account. Please use the Student Login page.');
        return;
      }
      toast.success(`Signed in to ${user.name}`);
      navigate(getDashboardPathForRole(user.role), { replace: true });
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
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#FDF3F0] border border-[#F1C1B1] text-[#BF5333] px-3 py-1 text-xs font-medium">
            <Building2 className="h-3.5 w-3.5" /> Authorized Club Portal
          </div>
          <h1 className="mt-3 text-3xl font-display font-semibold text-[#163A2F]">Club Admin Login</h1>
          <p className="text-sm text-[#686B64] mt-1">
            Use your approved <strong>official club email ID</strong> via Google or credentials.
          </p>
        </div>

        <Card className="p-6 space-y-4">
          <GoogleSignInButton portal="club" label="Sign in with Official Club Google" />

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#ECEAE3]" />
            <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-[#686B64]">or club credentials</span>
            <div className="flex-grow border-t border-[#ECEAE3]" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            {error && (
              <div className="rounded-lg bg-[#FDF3F0] border border-[#F1C1B1] px-3.5 py-2.5 text-xs font-medium text-[#9B2C1B]">
                {error}
              </div>
            )}
            <FormField label="Official Club Email" required>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="yourclub@vitap.ac.in"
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
            <Button type="submit" variant="secondary" className="w-full" size="lg" loading={loading}>
              Enter Club Dashboard
            </Button>
          </form>

          <p className="text-[11px] text-[#686B64] text-center pt-1">
            Only approved official club emails can access this portal. Student?{' '}
            <Link to="/login" className="font-semibold text-[#163A2F] hover:underline">Student Login</Link>
          </p>
        </Card>

        <Card className="p-4 bg-[#FAF9F5]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#686B64]">Quick-Fill Club Demo</span>
            <DemoBadge compact />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CLUB_DEMO.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => { setEmail(acc.email); setPassword(acc.pass); setError(''); }}
                className="px-2.5 py-1 text-[11px] font-medium rounded-full border border-[#D4D1C6] bg-white text-[#1F2421] hover:border-[#163A2F] transition"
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
          <h1 className="mt-4 text-3xl font-display font-semibold text-[#163A2F]">Create Student Account</h1>
          <p className="text-sm text-[#686B64] mt-1">Follow campus clubs, save events, and register with one profile.</p>
        </div>

        <Card className="p-6 space-y-4">
          <GoogleSignInButton portal="student" label="Sign up with Google" />

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#ECEAE3]" />
            <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-[#686B64]">or fill details</span>
            <div className="flex-grow border-t border-[#ECEAE3]" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            {error && (
              <div className="rounded-lg bg-[#FDF3F0] border border-[#F1C1B1] px-3.5 py-2.5 text-xs font-medium text-[#9B2C1B]">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Full Name" required>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ananya Reddy" className={inputCls} />
              </FormField>
              <FormField label="Roll Number">
                <input value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value.toUpperCase() })} placeholder="24BCE7100" className={`${inputCls} uppercase`} />
              </FormField>
            </div>
            <FormField label="Email Address" required>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@vitapstudent.ac.in" className={inputCls} />
            </FormField>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Department">
                <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputCls}>
                  <option>CSE</option>
                  <option>CSE-AI&amp;ML</option>
                  <option>CSE-Data Science</option>
                  <option>ECE</option>
                  <option>Mechanical</option>
                  <option>CSBS</option>
                </select>
              </FormField>
              <FormField label="Phone">
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="9876543210" className={inputCls} />
              </FormField>
            </div>
            <FormField label="Password" hint="Minimum 8 chars with at least 1 uppercase letter and 1 number." required>
              <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="StrongPass1" className={inputCls} />
            </FormField>
            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Create Account
            </Button>
          </form>
          <p className="text-center text-xs text-[#686B64]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#163A2F] hover:underline">Sign in</Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
