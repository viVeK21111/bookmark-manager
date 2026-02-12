// This route is no longer required because we are using
// Supabase's hosted callback URL and a pure client-side
// auth flow in the browser.
//
// It is kept here as a no-op redirect in case you already
// configured /auth/callback somewhere.
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  return NextResponse.redirect(new URL("/", request.url));
}

