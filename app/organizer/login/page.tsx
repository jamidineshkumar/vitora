"use client";

import "../../access.css";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export default function OrganizerLogin(){
 const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);const router=useRouter();
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const supabase=getSupabase();if(!supabase){setMessage("Authentication is temporarily unavailable.");return;}setBusy(true);setMessage("");const {data,error}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password});if(error||!data.user){setMessage("Sign-in failed. Check your organiser credentials.");setBusy(false);return;}const {data:application,error:appError}=await supabase.from("provider_applications").select("id").eq("applicant_id",data.user.id).eq("status","approved").maybeSingle();if(appError||!application){await supabase.auth.signOut();setMessage("This account does not have an approved organiser profile.");setBusy(false);return;}router.replace("/organizer/dashboard");}
 return <main className="access-shell"><div className="access-card"><Link href="/" className="access-back">← VITORA</Link><div className="access-kicker">PRIVATE ORGANISER ACCESS</div><h1>Organiser <span>portal.</span></h1><p>Use the credentials issued by the VITORA administrator. Organiser accounts cannot be created publicly.</p><form onSubmit={submit}><label htmlFor="org-login-email">ACCOUNT EMAIL</label><input id="org-login-email" type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Your issued email"/><label htmlFor="org-login-password">PASSWORD</label><input id="org-login-password" type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your issued password"/><button disabled={busy}>{busy?"Signing in…":"Organiser sign in →"}</button></form>{message&&<div className="access-message" role="status">{message}</div>}<small>Access is available only to approved and provisioned organisers.</small></div></main>;
}