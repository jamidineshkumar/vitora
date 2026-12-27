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
      if (active && application) router.replace("/organizer/dashboard");
    });
    return () => { active = false; };
  }, [router]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!validStudentEmail(address)) {
      setMessage("Use your VIT-AP student email ending in @vitapstudent.ac.in.");
      setSent(false);
      return;
    }
    setBusy(true);
    setMessage("Checking the email domain…");
    const preflight = await fetch("/api/email-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: address })
    });
    const check = await preflight.json();
    if (!preflight.ok || !check.valid) {
      setMessage(check.message || "This email could not be validated. No OTP was sent.");
      setSent(false);
      setBusy(false);
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setMessage("Student access is temporarily unavailable. Please try again shortly.");
      setSent(false);
      setBusy(false);
      return;
    }
    setMessage("Email domain verified. Sending OTP…");
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: window.location.origin + "/student", shouldCreateUser: true }
    });
    setSent(!error);
    setMessage(error
      ? error.message
      : `Verification email sent to ${address}. Open the email in your VIT-AP inbox and click “Verify email” to complete sign-in. If it isn’t visible, check Spam or Junk.`);
    setBusy(false);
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
        <p className="student-intro">Sign in or create your account with your official student email.</p>

        <form className="student-form" onSubmit={submit}>
          <label htmlFor="student-email">STUDENT EMAIL</label>
          <div className="student-input-wrap">
            <span className="student-mail-icon" aria-hidden="true">✉</span>
            <input
              id="student-email"
              type="email"
              autoComplete="email"
              required
              title="Use your @vitapstudent.ac.in email address"
              placeholder="you@vitapstudent.ac.in"
              value={email}
              onChange={e => { setEmail(e.target.value); setMessage(""); setSent(false); }}
            />
          </div>
          <button className="student-submit" type="submit" disabled={busy}>
            <span>{busy ? "Sending secure link…" : "Continue with email"}</span>
            <span className="student-submit-arrow" aria-hidden="true">↗</span>
          </button>
        </form>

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
