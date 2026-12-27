"use client";

import "../../access.css";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export default function OrganizerLogin(){
 const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);const router=useRouter();
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const supabase=getSupabase();if(!supabase){setMessage("Authentication is temporarily unavailable.");return;}setBusy(true);setMessage("");const {data,error}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password});if(error||!data.user){setMessage("Sign-in failed. Check your organiser credentials.");setBusy(false);return;}if(data.user.app_metadata?.role==="admin"){await supabase.auth.signOut();setMessage("This is the organiser portal. Please sign in through the Admin portal.");setBusy(false);return;}const {data:application,error:appError}=await supabase.from("provider_applications").select("id").eq("applicant_id",data.user.id).eq("status","approved").maybeSingle();if(appError||!application){await supabase.auth.signOut();setMessage("This account does not have an approved organiser profile.");setBusy(false);return;}router.replace("/organizer/dashboard");}
 return <main className="portal-cinematic">
  <div className="portal-scene" aria-hidden="true"><i className="portal-aura portal-aura-one"/><i className="portal-aura portal-aura-two"/><i className="portal-orbit"/><i className="portal-orbit portal-orbit-two"/><i className="portal-beam"/><i className="portal-grain"/></div>
  <section className="portal-card portal-card-organizer">
   <Link href="/" className="portal-brand"><span className="portal-brand-mark">V<span>.</span></span> VITORA</Link>
   <div className="portal-eyebrow"><i/> PRIVATE ORGANISER ACCESS</div>
   <h1>Organiser <span>portal.</span></h1>
   <p className="portal-intro">Your space to bring campus experiences to life. Sign in with the credentials issued by VITORA.</p>
   <form className="portal-form" onSubmit={submit}>
    <label htmlFor="org-login-email">ACCOUNT EMAIL</label>
    <div className="portal-field"><span aria-hidden="true">✉</span><input id="org-login-email" type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Your issued email"/></div>
    <label htmlFor="org-login-password">PASSWORD</label>
    <div className="portal-field"><span aria-hidden="true">⌑</span><input id="org-login-password" type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your issued password"/></div>
    <button className="portal-submit" disabled={busy}><span>{busy?"Verifying access…":"Enter organiser workspace"}</span><b>↗</b></button>
   </form>
   {message&&<div className="portal-feedback" role="status">{message}</div>}
   <div className="portal-trust"><span>⌑</span><p><b>Invite-only access.</b> Accounts are created by the VITORA administrator. Public organiser registration is closed.</p></div>
   <div className="portal-footer"><Link href="/">← Return to VITORA</Link><span>ORGANISER WORKSPACE</span></div>
  </section>
  <div className="portal-caption">VITORA <span>•</span> CAMPUS IN MOTION</div>
 </main>;
}