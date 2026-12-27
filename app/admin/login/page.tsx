"use client";

import "../../access.css";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

const ADMIN_EMAIL = "jamidinesh77@gmail.com";

export default function AdminLogin() {
  const [mode,setMode]=useState<"signup"|"signin">("signin");
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const router=useRouter();

  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(mode==="signup" && password!==confirm){setMessage("The passwords do not match.");return;}
    if(password.length<8){setMessage("Use a password with at least 8 characters.");return;}
    const supabase=getSupabase();
    if(!supabase){setMessage("Authentication is not configured. Please contact the site administrator.");return;}
    setBusy(true);setMessage("");
    if(mode==="signup"){
      const {data,error}=await supabase.auth.signUp({email:ADMIN_EMAIL,password,options:{emailRedirectTo:window.location.origin+"/admin/login"}});
      if(error){setMessage(error.message);setBusy(false);return;}
      if(data.session){
        if(data.user?.app_metadata?.role==="admin"){router.replace("/admin/dashboard");return;}
        await supabase.auth.signOut();
      }
      setSent(true);
      setMessage("Verification email sent to the authorised administrator address. Confirm it before signing in. Only the first admin registration is accepted.");
      setBusy(false);return;
    }
    const {data,error}=await supabase.auth.signInWithPassword({email:ADMIN_EMAIL,password});
    if(error){setMessage("Sign-in failed. Confirm your email first, then check your password.");setBusy(false);return;}
    if(data.user?.email?.toLowerCase()!==ADMIN_EMAIL || data.user?.app_metadata?.role!=="admin"){
      await supabase.auth.signOut();setMessage("This account is not the registered VITORA administrator.");setBusy(false);return;
    }
    router.replace("/admin/dashboard");
  }

  return <main className="portal-cinematic">
    <div className="portal-scene" aria-hidden="true"><i className="portal-aura portal-aura-one"/><i className="portal-aura portal-aura-two"/><i className="portal-orbit"/><i className="portal-orbit portal-orbit-two"/><i className="portal-beam"/><i className="portal-grain"/></div>
    <section className="portal-card">
      <Link href="/" className="portal-brand"><span className="portal-brand-mark">V<span>.</span></span> VITORA</Link>
      <div className="portal-eyebrow"><i/> FIRST-OWNER REGISTRATION</div>
      <h1>Admin <span>portal.</span></h1>
      <p className="portal-intro">Register the founding administrator or sign in to the VITORA control room. Only the authorised owner email is accepted.</p>
      <div className="portal-mode-switch" role="tablist" aria-label="Admin account action">
        <button type="button" role="tab" aria-selected={mode==="signup"} className={mode==="signup"?"active":""} onClick={()=>{setMode("signup");setMessage("");setSent(false);}}>First signup</button>
        <button type="button" role="tab" aria-selected={mode==="signin"} className={mode==="signin"?"active":""} onClick={()=>{setMode("signin");setMessage("");setSent(false);}}>Sign in</button>
      </div>
      <form className="portal-form" onSubmit={submit}>
        <label htmlFor="admin-email">OWNER EMAIL</label>
        <div className="portal-field"><span aria-hidden="true">✉</span><input id="admin-email" type="email" value={ADMIN_EMAIL} readOnly autoComplete="username"/></div>
        <label htmlFor="admin-password">PASSWORD</label>
        <div className="portal-field"><span aria-hidden="true">⌑</span><input id="admin-password" type="password" required minLength={8} autoComplete={mode==="signup"?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode==="signup"?"Create a secure password":"Enter your password"}/></div>
        {mode==="signup"&&<><label htmlFor="admin-confirm">CONFIRM PASSWORD</label><div className="portal-field"><span aria-hidden="true">⌑</span><input id="admin-confirm" type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Re-enter your password"/></div></>}
        <button className="portal-submit" disabled={busy||(sent&&mode==="signup")}><span>{busy?"Please wait…":mode==="signup"?"Create first admin account":"Enter admin control room"}</span><b>↗</b></button>
      </form>
      {message&&<div className="portal-feedback" role="status">{message}</div>}
      <div className="portal-trust"><span>⌑</span><p><b>One-time owner setup.</b> Only the authorised owner email can register. The first account receives the admin role; further admin signups are blocked by the database. Email confirmation is required.</p></div>
      <div className="portal-footer"><Link href="/">← Return to VITORA</Link><span>SECURE CAMPUS NETWORK</span></div>
    </section>
    <div className="portal-caption">VITORA <span>•</span> CAMPUS IN MOTION</div>
  </main>;
}