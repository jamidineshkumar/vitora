"use client";

import "../access.css";


import { useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

const validStudentEmail = (value: string) => /^[a-z0-9._%+-]+@vitapstudent\.ac\.in$/.test(value.trim().toLowerCase());

export default function StudentAccess() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!validStudentEmail(address)) {
      setMessage("Only @vitapstudent.ac.in email addresses are allowed.");
      return;
    }
    const supabase = getSupabase();
    if (!supabase) { setMessage("Sign-in is temporarily unavailable. Please try again later."); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: window.location.origin, shouldCreateUser: true }
    });
    setMessage(error ? error.message : "Verification link sent. Open the email in your VIT-AP student inbox to finish signing in.");
    setBusy(false);
  }

  return <main className="access-shell"><div className="access-card">
    <Link href="/" className="access-back">← VITORA</Link>
    <div className="access-kicker">VIT-AP CAMPUS ACCESS</div><h1>Student <span>portal.</span></h1>
    <p>New here? Enter your student email to create your account. Already registered? The same secure link signs you in.</p>
    <form onSubmit={submit}><label htmlFor="student-email">VIT-AP STUDENT EMAIL</label>
      <input id="student-email" type="email" autoComplete="email" required placeholder="you@vitapstudent.ac.in" value={email} onChange={e=>setEmail(e.target.value)} />
      <button disabled={busy}>{busy ? "Sending verification…" : "Continue with email →"}</button>
    </form>
    {message && <div className="access-message" role="status">{message}</div>}
    <small>Only verified @vitapstudent.ac.in accounts can access student features.</small>
    <div className="access-links"><Link href="/organizer/register">Register as an organiser</Link><Link href="/admin/login">Admin sign in</Link></div>
  </div></main>;
}