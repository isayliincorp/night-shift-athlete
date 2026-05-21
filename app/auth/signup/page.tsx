"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TrendingUp, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const supabase = createClient();

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    setLoading(true);
    setError("");

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/onboarding` },
    });

    if (error) { setError(error.message); setLoading(false); return; }

    if (data.user && !data.session) {
      setSuccess(true);
      setLoading(false);
      return;
    }

    // Auto-confirmed — insert user record and go to onboarding
    if (data.user) {
      await supabase.from("users").upsert({
        id: data.user.id,
        email: data.user.email!,
        profile: {},
      });
      router.push("/onboarding");
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-10 justify-center">
          <TrendingUp size={28} className="text-amber-500" />
          <div>
            <div className="font-heading text-xl text-white tracking-wider">NIGHT SHIFT ATHLETE</div>
            <div className="font-heading text-[10px] text-muted tracking-widest text-center">CREATE ACCOUNT</div>
          </div>
        </div>

        {success ? (
          <div className="bg-surface border border-border rounded-xl p-6 text-center">
            <div className="text-green-400 text-2xl mb-2">✓</div>
            <p className="text-white font-medium mb-1">Check your email</p>
            <p className="text-muted text-sm">Confirm your account at {email} to continue.</p>
          </div>
        ) : (
          <form onSubmit={handleSignup} className="flex flex-col gap-4">
            <div>
              <label className="text-xs text-muted font-heading tracking-wide uppercase block mb-1.5">Email</label>
              <Input type="email" placeholder="officer@department.gov" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="text-xs text-muted font-heading tracking-wide uppercase block mb-1.5">Password</label>
              <Input type="password" placeholder="Min 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
            </div>

            {error && <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}

            <Button type="submit" disabled={loading} className="w-full mt-1">
              {loading ? <Loader2 size={16} className="animate-spin" /> : "Create Account"}
            </Button>

            <p className="text-center text-muted text-sm">
              Have an account?{" "}
              <Link href="/auth/login" className="text-amber-500 hover:text-amber-400">Sign in</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
