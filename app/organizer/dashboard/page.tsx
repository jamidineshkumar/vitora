"use client";

import "../../access.css";
import { useEffect,useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export default function OrganizerDashboard(){
 const [email,setEmail]=useState("");const [status,setStatus]=useState("Checking organiser access…");const router=useRouter();
 useEffect(()=>{const supabase=getSupabase();if(!supabase){setStatus("Authentication unavailable.");return;}supabase.auth.getUser().then(async({data})=>{if(!data.user){router.replace("/organizer/login");return;}if(data.user.app_metadata?.role==="admin"){router.replace("/admin/dashboard");return;}const {data:app}=await supabase.from("provider_applications").select("id,organization_name").eq("applicant_id",data.user.id).eq("status","approved").maybeSingle();if(!app){await supabase.auth.signOut();router.replace("/organizer/login");return;}setEmail(data.user.email??"");setStatus("Approved organiser · "+app.organization_name);});},[router]);
 async function signOut(){await getSupabase()?.auth.signOut();router.replace("/organizer/login");}
 return <main className="access-shell"><div className="access-card"><Link href="/" className="access-back">← VITORA</Link><div className="access-kicker">ORGANISER WORKSPACE</div><h1>Your <span>dashboard.</span></h1><p>{status}</p>{email&&<><div className="access-verified">Signed in as {email}</div><p>Your organiser account is active. Event management tools will be available here.</p><button onClick={signOut}>Sign out →</button></>}</div></main>;
}