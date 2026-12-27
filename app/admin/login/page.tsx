"use client";

import "../../access.css";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

const ADMIN_EMAIL = "jamidinesh77@gmail.com";

export default function AdminLogin() {
  const [password,setPassword]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const router=useRouter();
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const supabase=getSupabase();
    if(!supabase){setMessage("Authentication is temporarily unavailable.");return;}
    setBusy(true);setMessage("");
    const {data,error}=await supabase.auth.signInWithPassword({email:ADMIN_EMAIL,password});
    if(error){setMessage("Sign-in failed. Check your credentials and try again.");setBusy(false);return;}
    if(data.user?.email?.toLowerCase()!==ADMIN_EMAIL || data.user?.app_metadata?.role!=="admin"){
      await supabase.auth.signOut();
      setMessage("This account has not been provisioned with administrator privileges.");
      setBusy(false);return;
    }
    router.replace("/admin/dashboard");
  }
  return <main className="portal-cinematic">
    <div className="portal-scene" aria-hidden="true"><i className="portal-aura portal-aura-one"/><i className="portal-aura portal-aura-two"/><i className="portal-orbit"/><i className="portal-orbit portal-orbit-two"/><i className="portal-beam"/><i className="portal-grain"/></div>
    <section className="portal-card">
      <Link href="/" className="portal-brand"><span className="portal-brand-mark">V<span>.</span></span> VITORA</Link>
      <div className="portal-eyebrow"><i/> OWNER-RESTRICTED ACCESS</div>
      <h1>Admin <span>portal.</span></h1>
      <p className="portal-intro">Your control room for campus events, organisers and approvals.</p>
      <form className="portal-form" onSubmit={submit}>
        <label htmlFor="admin-email">AUTHORISED EMAIL</label>
        <div className="portal-field"><span aria-hidden="true">✉</span><input id="admin-email" type="email" value={ADMIN_EMAIL} readOnly autoComplete="username"/></div>
        <label htmlFor="admin-password">PASSWORD</label>
        <div className="portal-field"><span aria-hidden="true">⌑</span><input id="admin-password" type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/></div>
        <button className="portal-submit" disabled={busy}><span>{busy?"Verifying access…":"Enter admin control room"}</span><b>↗</b></button>
      </form>
      {message&&<div className="portal-feedback" role="status">{message}</div>}
      <div className="portal-trust"><span>⌑</span><p><b>Single-account access.</b> Only the provisioned administrator can enter this portal. Public admin registration is disabled.</p></div>
      <div className="portal-footer"><Link href="/">← Return to VITORA</Link><span>SECURE CAMPUS NETWORK</span></div>
    </section>
    <div className="portal-caption">VITORA <span>•</span> CAMPUS IN MOTION</div>
  </main>;
}