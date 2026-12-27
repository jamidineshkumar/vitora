"use client";

import "../access.css";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

const validStudentEmail = (value: string) =>
  /^[a-z0-9._%+-]+@vitapstudent\.ac\.in$/.test(value.trim().toLowerCase());

export default function StudentAccess() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstTime, setFirstTime] = useState(false);
  const [setupPassword, setSetupPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      const user = data.user;
      if (!active || !user) return;
      if (user.app_metadata?.role === "admin") {
        router.replace("/admin/dashboard");
        return;
      }
      const { data: application } = await supabase.from("provider_applications")
        .select("id").eq("applicant_id", user.id).eq("status", "approved").maybeSingle();
      if (active && application) { router.replace("/organizer/dashboard"); return; }
      if (!user.user_metadata?.vitora_password_set) { setEmail(user.email ?? ""); setSetupPassword(true); }
    });
    return () => { active = false; };
  }, [router]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!validStudentEmail(address)) { setMessage("This is the student portal. Use your @vitapstudent.ac.in email. Administrators must use the Admin portal."); return; }
    const supabase = getSupabase();
    if (!supabase) { setMessage("Student access is temporarily unavailable. Please try again shortly."); return; }
    setBusy(true); setMessage("");
    if (firstTime) {
      const preflight = await fetch("/api/email-check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: address }) });
      const check = await preflight.json();
      if (!preflight.ok || !check.valid) { setMessage(check.message || "This email could not be validated."); setBusy(false); return; }
      const { error } = await supabase.auth.signInWithOtp({ email: address, options: { emailRedirectTo: "https://vitora-vitap.vercel.app/auth/callback", shouldCreateUser: true } });
      setSent(!error);
      setMessage(error ? error.message : `First-time verification email sent to ${address}. Verify your email, then create your VITORA password.`);
      setBusy(false); return;
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email: address, password });
    if (error || !data.user) { setMessage("Sign-in failed. Check your email and password. First-time users must verify their email first."); setBusy(false); return; }
    if (data.user.app_metadata?.role === "admin") { await supabase.auth.signOut(); setMessage("This is the student portal. Please sign in through the Admin portal."); setBusy(false); return; }
    const { data: application } = await supabase.from("provider_applications").select("id").eq("applicant_id", data.user.id).eq("status", "approved").maybeSingle();
    if (application) { router.replace("/organizer/dashboard"); return; }
    if (!data.user.user_metadata?.vitora_password_set) { setSetupPassword(true); setBusy(false); return; }
    router.replace("/");
  }

  async function savePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (password.length < 8) { setMessage("Use at least 8 characters for your password."); return; }
    if (password !== confirmPassword) { setMessage("Passwords do not match."); return; }
    const supabase = getSupabase();
    if (!supabase) { setMessage("Student access is temporarily unavailable."); return; }
    setBusy(true); setMessage("");
    const { error } = await supabase.auth.updateUser({ password, data: { vitora_password_set: true } });
    if (error) { setMessage(error.message); setBusy(false); return; }
    router.replace("/");
  }
  return (
    <main className="access-shell student-cinematic">
      <div className="student-scene" aria-hidden="true">
        <div className="student-aura student-aura-one" />
        <div className="student-aura student-aura-two" />
        <div className="student-orbit student-orbit-one" />
        <div className="student-orbit student-orbit-two" />
        <div className="student-lightbeam" />
        <div className="student-grain" />
      </div>

      <section className="student-login-card">
        <Link href="/" className="student-brand" aria-label="Back to VITORA home">
          <span className="student-brand-mark">V<span>.</span></span>
          <span>VITORA</span>
        </Link>

        <div className="student-eyebrow"><i /> VIT-AP STUDENT ACCESS</div>
        <h1>Your campus.<br /><span>Your moments.</span></h1>
        <p className="student-intro">Verify your VIT-AP email once, then use your email and password for future sign-ins.</p>

        {setupPassword ? (
          <form className="student-form" onSubmit={savePassword}>
            <p className="student-intro">Your email is verified. Create a password to use for future sign-ins.</p>
            <label htmlFor="student-password">CREATE PASSWORD</label>
            <div className="student-input-wrap"><input id="student-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></div>
            <label htmlFor="student-confirm-password">CONFIRM PASSWORD</label>
            <div className="student-input-wrap"><input id="student-confirm-password" type="password" required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Re-enter password"/></div>
            <button className="student-submit" type="submit" disabled={busy}><span>{busy ? "Saving password…" : "Save password and continue"}</span><span className="student-submit-arrow">↗</span></button>
          </form>
        ) : (
          <form className="student-form" onSubmit={submit}>
            <label htmlFor="student-email">STUDENT EMAIL</label>
            <div className="student-input-wrap"><span className="student-mail-icon" aria-hidden="true">✉</span><input id="student-email" type="email" autoComplete="email" required title="Use your @vitapstudent.ac.in email address" placeholder="you@vitapstudent.ac.in" value={email} onChange={e => { setEmail(e.target.value); setMessage(""); setSent(false); }}/></div>
            {!firstTime && <>
              <label htmlFor="student-password">PASSWORD</label>
              <div className="student-input-wrap"><input id="student-password" type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your VITORA password"/></div>
            </>}
            <button className="student-submit" type="submit" disabled={busy}><span>{busy ? "Please wait…" : firstTime ? "Send first-time verification" : "Sign in"}</span><span className="student-submit-arrow" aria-hidden="true">↗</span></button>
            <button type="button" className="student-link-button" onClick={()=>{setFirstTime(!firstTime);setMessage("");setSent(false);}}>{firstTime ? "Already verified? Sign in with password" : "First time on VITORA? Verify your email"}</button>
          </form>
        )}

        {message && <div className={sent ? "student-feedback student-feedback-success" : "student-feedback"} role="status">{sent && <span aria-hidden="true">✓ </span>}{message}</div>}

        <div className="student-trust"><span className="student-lock" aria-hidden="true">◇</span><span>Access is limited to verified <b>@vitapstudent.ac.in</b> accounts.</span></div>

        <nav className="student-portal-links" aria-label="VITORA">
          <Link href="/">← Back to VITORA home</Link>
        </nav>
      </section>
      <div className="student-scene-caption" aria-hidden="true">VITORA <span>—</span> CAMPUS, IN MOTION</div>
    </main>
  );
}
