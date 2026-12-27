"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export default function AuthCallback() {
  const router = useRouter();
  const [message, setMessage] = useState("Confirming your email…");

  useEffect(() => {
    let active = true;
    async function finish() {
      const supabase = getSupabase();
      if (!supabase) {
        setMessage("VITORA could not connect. Please return to the Student portal and try again.");
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          if (active) setMessage("This verification link is invalid or has expired. Return to VITORA and request a new verification email.");
          return;
        }
      }
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error || !data.session?.user) {
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const authError = hash.get("error_description") || hash.get("error");
        setMessage(authError ? decodeURIComponent(authError.replace(/\+/g, " ")) : "We could not confirm this email. The link may have expired. Request a new verification email.");
        return;
      }
      router.replace("/student?verified=1");
    }
    void finish();
    return () => { active = false; };
  }, [router]);

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#081321", color: "#f7f3ec", padding: 24, fontFamily: "Arial, sans-serif" }}>
      <section style={{ width: "min(440px, 100%)", padding: 32, border: "1px solid #26364a", borderRadius: 20, background: "#101e30", textAlign: "center" }}>
        <div style={{ letterSpacing: 5, fontWeight: 800, marginBottom: 24 }}>VITORA</div>
        <h1 style={{ fontSize: 24, marginBottom: 12 }}>Email verification</h1>
        <p style={{ color: "#b7c2d0", lineHeight: 1.6 }}>{message}</p>
        <a href="/student" style={{ display: "inline-block", marginTop: 20, color: "#ffad70" }}>Open Student portal</a>
      </section>
    </main>
  );
}
