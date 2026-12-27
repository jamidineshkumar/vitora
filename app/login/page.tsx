"use client";

import "../access.css";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";

const isStudentEmail = (value: string) => /^[a-z0-9._%+-]+@vitapstudent\.ac\.in$/i.test(value.trim());

export default function LoginPage() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [confirmPassword,setConfirmPassword]=useState("");
  const [mode,setMode]=useState<"signin"|"signup"|"set-password">("signin");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const router=useRouter();

  useEffect(() => {
    const supabase=getSupabase();
    if(!supabase) return;
    let active=true;
    supabase.auth.getUser().then(async ({data}) => {
      if(!active||!data.user) return;
      if(data.user.app_metadata?.role==="admin"){router.replace("/admin/dashboard");return;}
      const {data:application}=await supabase.from("provider_applications").select("id").eq("applicant_id",data.user.id).eq("status","approved").maybeSingle();
      if(!active)return;
      if(application){router.replace("/organizer/dashboard");return;}
      if(!data.user.user_metadata?.vitora_password_set){setEmail(data.user.email??"");setMode("set-password");}
      else router.replace("/");
    });
    return ()=>{active=false;};
  },[router]);

  async function routeByRole(user:any, supabase:any) {
    if (user.app_metadata?.role === "admin") { router.replace("/admin/dashboard"); return; }
    const {data:application}=await supabase.from("provider_applications").select("id").eq("applicant_id",user.id).eq("status","approved").maybeSingle();
    if (application) { router.replace("/organizer/dashboard"); return; }
    if (!isStudentEmail(user.email ?? "")) {
      await supabase.auth.signOut();
      setMessage("This account has no VITORA role. Contact the administrator.");
      setBusy(false);
      return;
    }
    if (!user.user_metadata?.vitora_password_set) { setMode("set-password"); setBusy(false); return; }
    router.replace("/");
  }

  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase=getSupabase();
    if(!supabase){setMessage("VITORA authentication is temporarily unavailable.");return;}
    const address=email.trim().toLowerCase();
    setBusy(true);setMessage("");
    if(mode==="signup") {
      if(!isStudentEmail(address)){setMessage("Student registration requires an @vitapstudent.ac.in email address.");setBusy(false);return;}
      const checkResponse=await fetch("/api/email-check",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:address})});
      const check=await checkResponse.json();
      if(!checkResponse.ok||!check.valid){setMessage(check.message||"This student email could not be validated.");setBusy(false);return;}
      const {error}=await supabase.auth.signInWithOtp({email:address,options:{emailRedirectTo:"https://vitora-vitap.vercel.app/auth/callback",shouldCreateUser:true}});
      setMessage(error?error.message:`Verification email sent to ${address}. Verify once, return to VITORA and create your password.`);
      setBusy(false);return;
    }
    if(mode==="set-password") {
      if(password.length<8){setMessage("Use at least 8 characters.");setBusy(false);return;}
      if(password!==confirmPassword){setMessage("Passwords do not match.");setBusy(false);return;}
      const {error}=await supabase.auth.updateUser({password,data:{vitora_password_set:true}});
      if(error){setMessage(error.message);setBusy(false);return;}
      const {data}=await supabase.auth.getUser();
      if(data.user) await routeByRole(data.user,supabase);
      return;
    }
    const {data,error}=await supabase.auth.signInWithPassword({email:address,password});
    if(error||!data.user){setMessage("Unable to sign in. Check your email and password, or create an account if you are a new student.");setBusy(false);return;}
    await routeByRole(data.user,supabase);
  }

  return <main className="access-shell student-cinematic">
    <div className="student-scene" aria-hidden="true"><div className="student-aura student-aura-one"/><div className="student-aura student-aura-two"/><div className="student-orbit student-orbit-one"/><div className="student-orbit student-orbit-two"/><div className="student-lightbeam"/><div className="student-grain"/></div>
    <section className="student-login-card">
      <Link href="/" className="student-brand"><span className="student-brand-mark">V<span>.</span></span><span>VITORA</span></Link>
      <div className="student-eyebrow"><i/> CAMPUS, IN MOTION</div>
      <h1>Good to have<br/><span>you here.</span></h1>
      <p className="student-intro">{mode==="signup"?"Create your student account. Verify your VIT-AP email once, then set a password.":mode==="set-password"?"Your email is verified. Create your password to finish setting up your account.":"Sign in with your account email and password. New students can create an account and verify their VIT-AP email once."}</p>
      <form className="student-form" onSubmit={submit}>
        {mode!=="set-password"&&<>
          <label htmlFor="unified-email">EMAIL ADDRESS</label>
          <div className="student-input-wrap"><input id="unified-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Enter your account email"/></div>
        </>}
        {mode!=="signup"&&<>
          <label htmlFor="unified-password">{mode==="set-password"?"CREATE PASSWORD":"PASSWORD"}</label>
          <div className="student-input-wrap"><input id="unified-password" type="password" required minLength={8} autoComplete={mode==="set-password"?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></div>
        </>}
        {mode==="set-password"&&<>
          <label htmlFor="unified-confirm">CONFIRM PASSWORD</label>
          <div className="student-input-wrap"><input id="unified-confirm" type="password" required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Re-enter password"/></div>
        </>}
        <button className="student-submit" type="submit" disabled={busy}><span>{busy?"Please wait…":mode==="signup"?"Send verification email":mode==="set-password"?"Save password and continue":"Sign in"}</span><span className="student-submit-arrow">↗</span></button>
      </form>
      {mode!=="set-password"&&<button type="button" className="student-link-button" onClick={()=>{setMode(mode==="signin"?"signup":"signin");setMessage("");setPassword("");}}>{mode==="signin"?"New student? Create an account":"Already registered? Sign in"}</button>}
      {message&&<div className="student-feedback" role="status">{message}</div>}
      <div className="student-trust"><span className="student-lock">◇</span><span>Student sign-up requires a verified VIT-AP email. Admin and organiser accounts are issued by VITORA.</span></div>
      <nav className="student-portal-links"><Link href="/">← Back to VITORA</Link></nav>
    </section>
    <div className="student-scene-caption">VITORA <span>—</span> CAMPUS, IN MOTION</div>
  </main>;
}
