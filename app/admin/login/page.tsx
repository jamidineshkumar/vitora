"use client";

import "../../access.css";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

const ADMIN_EMAIL = "jamidinesh77@gmail.com";

export default function AdminLogin() {
  const [email,setEmail]=useState(ADMIN_EMAIL);
  const [password,setPassword]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const router=useRouter();
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(email.trim().toLowerCase()!==ADMIN_EMAIL){setMessage("This email is not authorised for VITORA administration.");return;}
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
  return <main className="access-shell"><div className="access-card">
    <Link href="/" className="access-back">← VITORA</Link>
    <div className="access-kicker">OWNER-RESTRICTED ACCESS</div><h1>Admin <span>portal.</span></h1>
    <p>Sign in with the single authorised administrator account. Admin registration is disabled.</p>
    <form onSubmit={submit}>
      <label htmlFor="admin-email">AUTHORISED EMAIL</label>
      <input id="admin-email" type="email" value={email} readOnly autoComplete="username"/>
      <label htmlFor="admin-password">PASSWORD</label>
      <input id="admin-password" type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter admin password"/>
      <button disabled={busy}>{busy?"Signing in…":"Admin sign in →"}</button>
    </form>
    {message&&<div className="access-message" role="status">{message}</div>}
    <small>Only the provisioned administrator account can enter this portal.</small>
    <div className="access-links"><Link href="/">Back to VITORA</Link></div>
  </div></main>;
}