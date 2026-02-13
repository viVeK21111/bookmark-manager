"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabaseClient } from "@/lib/supabaseClient";

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    // If already logged in, go straight to home
    supabaseClient.auth.getSession().then(({ data }) => {
      if (data.session) {
        router.replace("/");
      }
    });
  }, [router]);

  const signInWithGoogle = async () => {
    await supabaseClient.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin, // after Supabase callback, return to our site
      },
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50">
      <div className="space-y-4 rounded-xl bg-white p-8 shadow">
        <h1 className="text-xl font-semibold text-zinc-900">Sign in to Bookmark Manager</h1>
        <button
          type="button"
          onClick={signInWithGoogle}
          className="w-full hover:cursor-pointer rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Continue with Google
        </button>
      </div>
    </div>
  );
}

