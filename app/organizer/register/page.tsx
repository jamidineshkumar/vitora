"use client";

import "../../access.css";


import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

const validStudentEmail = (value: string) => /^[a-z0-9._%+-]+@vitapstudent\.ac\.in$/.test(value.trim().toLowerCase());

export default function OrganizerRegistration() {
  const [email,setEmail]=useState("");
  const [name,setName]=useState("");
  const [description,setDescription]=useState("");
  const [sessionEmail,setSessionEmail]=useState<string|null>(null);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const supabase=getSupabase();

  useEffect(()=>{
    if(!supabase) return;
    supabase.auth.getSession().then(({data})=>setSessionEmail(data.session?.user.email??null));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>setSessionEmail(session?.user.email??null));
    return ()=>subscription.unsubscribe();
  },[supabase]);

  async function verifyEmail(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const address=email.trim().toLowerCase();
    if(!validStudentEmail(address)){setMessage("Use your VIT-AP student email ending in @vitapstudent.ac.in.");return;}
    if(!supabase){setMessage("Sign-in is temporarily unavailable.");return;}
    setBusy(true);
    const {error}=await supabase.auth.signInWithOtp({email:address,options:{emailRedirectTo:window.location.origin+"/organizer/register",shouldCreateUser:true}});
    setMessage(error?error.message:"Verification link sent. Verify your VIT-AP email, then return here to complete your organiser application.");
    setBusy(false);
  }

  async function apply(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!supabase||!sessionEmail||!validStudentEmail(sessionEmail)){setMessage("Verify your VIT-AP student email first.");return;}
    setBusy(true);setMessage("");
    const {data:userData}=await supabase.auth.getUser();
    const {data:campus,error:campusError}=await supabase.from("campuses").select("id").eq("slug","vit-ap").single();
    if(campusError||!campus||!userData.user){setMessage("Could not verify your VIT-AP account. Please try again.");setBusy(false);return;}
    const {error}=await supabase.from("provider_applications").insert({
      campus_id:campus.id,applicant_id:userData.user.id,organization_name:name.trim(),
      contact_email:sessionEmail,description:description.trim()
    });
    setMessage(error?error.message:"Application submitted. Your organiser access will be enabled after campus admin approval.");
    setBusy(false);
  }

  return <main className="access-shell"><div className="access-card">
    <Link href="/" className="access-back">← VITORA</Link>
    <div className="access-kicker">ORGANISER ONBOARDING · PRIVATE REGISTRATION LINK</div><h1>Bring your <span>campus event.</span></h1>
    <p>This registration link is for organisers. Verify your VIT-AP student email, submit your organisation details, and wait for admin approval before publishing events.</p>
    {!sessionEmail ? <form onSubmit={verifyEmail}>
      <label htmlFor="org-email">VIT-AP STUDENT EMAIL</label><input id="org-email" type="email" required placeholder="you@vitapstudent.ac.in" value={email} onChange={e=>setEmail(e.target.value)}/>
      <button disabled={busy}>{busy?"Sending verification…":"Verify email →"}</button>
    </form> : <form onSubmit={apply}>
      <div className="access-verified">✓ Verified as {sessionEmail}</div>
      <label htmlFor="org-name">ORGANISATION / CLUB NAME</label><input id="org-name" required value={name} onChange={e=>setName(e.target.value)} placeholder="Your club or organisation"/>
      <label htmlFor="org-description">ABOUT YOUR ORGANISATION</label><textarea id="org-description" required rows={4} value={description} onChange={e=>setDescription(e.target.value)} placeholder="What events do you organise?"/>
      <button disabled={busy}>{busy?"Submitting…":"Submit organiser application →"}</button>
    </form>}
    {message&&<div className="access-message" role="status">{message}</div>}
    <small>Verification does not grant organiser privileges. Applications are reviewed separately.</small>
    <div className="access-links"><Link href="/student">Student sign in</Link><Link href="/admin/login">Admin sign in</Link></div>
  </div></main>;
}