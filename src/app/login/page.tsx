'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/design-system/components/Card';
import { Button } from '@/design-system/components/Button';
import { Input } from '@/design-system/components/Input';

export default function LoginPage() {
  const router = useRouter();
  const { login, verifyTwoFactor } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending2faToken, setPending2faToken] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await login(email.trim(), password);
      if (result && result.requires2FA && result.pending2faToken) {
        setPending2faToken(result.pending2faToken);
        setTwoFactorCode('');
        return;
      }
      router.push('/dashboard');
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pending2faToken) return;
    setLoading(true);
    setError(null);
    try {
      await verifyTwoFactor(pending2faToken, twoFactorCode.trim(), useBackupCode);
      router.push('/dashboard');
    } catch (err: any) {
      console.error('2FA verification error:', err);
      setError(err.message || 'Invalid two-factor code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-wakeru-surface-muted)] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-1">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="text-3xl">🌴</span>
            <span className="text-2xl font-black text-[var(--color-wakeru-text-primary)] tracking-tight">
              TripSplit <span className="text-[var(--color-wakeru-primary)]">OS</span>
            </span>
          </Link>
          <p className="text-xs text-[var(--color-wakeru-text-secondary)]">
            Autonomous Group Travel &amp; Multi-Currency FinTech Platform
          </p>
        </div>

        <Card className="border-[var(--color-wakeru-border)] shadow-md">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-xl">Sign In to Your Account</CardTitle>
            <p className="text-[var(--color-wakeru-text-secondary)] text-xs mt-1">
              Access your trip ledgers, budgets, and outstanding settlements
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {pending2faToken ? (
              <form onSubmit={handleVerify2FA} className="space-y-4">
                <div className="p-3 rounded-[var(--radius-control)] bg-[var(--color-wakeru-surface-muted)] text-xs text-[var(--color-wakeru-text-secondary)]">
                  Two-factor authentication is enabled on <strong>{email}</strong>. Enter your{' '}
                  {useBackupCode ? 'backup recovery code' : '6-digit authenticator app code'} to continue.
                </div>

                <Input
                  label={useBackupCode ? 'Backup Recovery Code' : '6-Digit Authenticator Code'}
                  type="text"
                  inputMode={useBackupCode ? 'text' : 'numeric'}
                  autoComplete="one-time-code"
                  placeholder={useBackupCode ? 'XXXX-XXXX' : '123456'}
                  value={twoFactorCode}
                  onChange={e => setTwoFactorCode(e.target.value)}
                  required
                />

                <label className="flex items-center gap-2 text-xs text-[var(--color-wakeru-text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useBackupCode}
                    onChange={e => {
                      setUseBackupCode(e.target.checked);
                      setTwoFactorCode('');
                    }}
                  />
                  Use a single-use backup recovery code instead
                </label>

                {error && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-600 rounded-[var(--radius-control)] text-xs">
                    {error}
                  </div>
                )}

                <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
                  Verify &amp; Sign In
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setPending2faToken(null);
                    setTwoFactorCode('');
                    setError(null);
                  }}
                >
                  Back to Sign In
                </Button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="space-y-4">
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />

                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <label className="font-medium text-[var(--color-wakeru-text-primary)]">Password</label>
                    <Link
                      href="/forgot-password"
                      className="text-[var(--color-wakeru-primary)] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                  />
                </div>

                {error && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-600 rounded-[var(--radius-control)] text-xs">
                    {error}
                  </div>
                )}

                <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
                  Sign In
                </Button>
              </form>
            )}

            <div className="text-center pt-2 border-t border-[var(--color-wakeru-border)] text-xs text-[var(--color-wakeru-text-secondary)]">
              Don&apos;t have an account?{' '}
              <Link href="/register" className="text-[var(--color-wakeru-primary)] font-bold hover:underline">
                Sign Up
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
