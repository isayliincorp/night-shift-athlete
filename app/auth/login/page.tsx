"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TrendingUp, Eye, EyeOff, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [magicSent, setMagicSent] = useState(false);

  const supabase = createClient();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  async function handleMagicLink() {
    if (!email) { setError("Enter your email first."); return; }
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    setLoading(false);
    if (error) { setError(error.message); return; }
    setMagicSent(true);
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-10 justify-center">
          <TrendingUp size={28} className="text-amber-500" />
          <div>
            <div className="font-heading text-xl text-white tracking-wider">NIGHT SHIFT ATHLETE</div>
            <div className="font-heading text-[10px] text-muted tracking-widest text-center">PRECISION TRAINING</div>
          </div>
        </div>

        {magicSent ? (
          <div className="bg-surface border border-border rounded-xl p-6 text-center">
            <div className="text-green-400 text-2xl mb-2">✓</div>
            <p className="text-white font-medium mb-1">Magic link sent</p>
            <p className="text-muted text-sm">Check {email} and click the link to sign in.</p>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-muted font-heading tracking-wide uppercase block mb-1.5">Email</label>
              <Input
                type="email"
                placeholder="officer@department.gov"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div>
              <label className="text-xs text-muted font-heading tracking-wide uppercase block mb-1.5">Password</label>
              <div className="relative">
                <Input
                  type={showPass ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white min-h-0 h-auto"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

            <Button type="submit" disabled={loading} className="w-full mt-1">
              {loading ? <Loader2 size={16} className="animate-spin" /> : "Sign In"}
            </Button>

            <div className="relative flex items-center gap-3">
              <div className="flex-1 h-px bg-border" />
              <span className="text-muted text-xs">or</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <Button type="button" variant="secondary" onClick={handleMagicLink} disabled={loading} className="w-full">
              Send magic link
            </Button>

            <p className="text-center text-muted text-sm">
              No account?{" "}
              <Link href="/auth/signup" className="text-amber-500 hover:text-amber-400">
                Sign up
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
