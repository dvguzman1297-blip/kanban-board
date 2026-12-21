"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthCard, inputCls, btnCls } from "@/components/auth-card";

const labelCls = "mb-1.5 block text-xs font-medium text-zinc-300";
const linkCls = "font-medium text-accent-300 underline-offset-4 hover:underline";
const noSubscribe = () => () => {};

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [resent, setResent] = useState(false);
  const [loading, setLoading] = useState(false);
  // Carry ?next= (e.g. a board invitation) over to the sign-in page.
  const query = useSyncExternalStore(noSubscribe, () => window.location.search, () => "");

  const emailRedirectTo = () =>
    `${location.origin}/auth/callback?next=${encodeURIComponent(new URLSearchParams(location.search).get("next") ?? "/")}`;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = name.trim().replace(/\s+/g, " ");
    const [firstName = "", ...rest] = fullName.split(" ");
    if (!firstName) { setError("Enter your name."); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    setLoading(true); setError(null);
    const { data, error } = await createClient().auth.signUp({
      email, password,
      options: {
        data: {
          first_name: firstName.slice(0, 40), // 40 matches the limit in profile settings
          last_name: rest.join(" ").slice(0, 40),
          full_name: fullName,
        },
        emailRedirectTo: emailRedirectTo(),
      },
    });
    if (error) { setError(error.message); setLoading(false); return; }
    if (data.session) { // email confirmation off
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next?.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh(); return;
    }
    setSent(true);
    setLoading(false);
  };

  const resend = async () => {
    setLoading(true); setError(null);
    const { error } = await createClient().auth.resend({ type: "signup", email, options: { emailRedirectTo: emailRedirectTo() } });
    if (error) setError(error.message); else setResent(true);
    setLoading(false);
  };

  const signIn = <>Already have an account? <Link href={`/auth/login${query}`} className={linkCls}>Sign in</Link></>;

  if (sent) {
    return (
      <AuthCard title="Check your inbox" footer={signIn}>
        <div className="space-y-4 text-sm text-zinc-400">
          <MailCheck className="h-8 w-8 text-emerald-400" />
          <p>We sent a confirmation link to <span className="break-all font-medium text-zinc-100">{email}</span>. Open it in this browser to go straight to your board.</p>
          <p>Nothing there? Check spam, or send it again.</p>
          {error && <p role="alert" className="text-rose-400">{error}</p>}
          <button type="button" onClick={resend} disabled={loading || resent} className={btnCls}>
            {resent ? "Sent again" : loading ? "Sending…" : "Resend email"}
          </button>
          <button type="button" onClick={() => { setSent(false); setResent(false); setError(null); }} className={`w-full ${linkCls}`}>
            Use a different email
          </button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Start free" subtitle="No credit card. Your first board is set up for you." footer={signIn}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="register-name" className={labelCls}>Your name</label>
          <input id="register-name" type="text" required autoFocus autoComplete="name" maxLength={80} value={name}
            onChange={(e) => setName(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="register-email" className={labelCls}>Email</label>
          <input id="register-email" type="email" required autoComplete="email" placeholder="name@company.com" value={email}
            onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label htmlFor="register-password" className={labelCls}>Password</label>
          <div className="relative">
            <input id="register-password" type={showPassword ? "text" : "password"} required minLength={8} autoComplete="new-password"
              placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} pr-11`} />
            <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-zinc-400 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-400">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-rose-400">{error}</p>}
        <button disabled={loading} className={btnCls}>{loading ? "Creating your board…" : "Create my board"}</button>
      </form>
    </AuthCard>
  );
}
