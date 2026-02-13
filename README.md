# Bookmark Manager

A real-time bookmark manager built with Next.js, Supabase, and Tailwind CSS. Users can sign in with Google OAuth, add/delete bookmarks, with realtime data sync across different tabs and browsers.

## Features

-  **Google OAuth Authentication** - Sign in with Google only (no email/password)
-  **Add Bookmarks** - Store URLs with custom titles
-  **Delete Bookmarks** - Remove bookmarks you no longer need
-  **Private Bookmarks** - Each user can only see their own bookmarks (enforced by Row Level Security)
-  **Real-time Sync** - Changes appear instantly across tabs in same browser and within 10 seconds in cross browsers
  - **Same browser tabs**: Instant updates via BroadcastChannel API
  - **Different browsers/devices**: Updates every 10 seconds via polling

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS 4
- **Backend**: Supabase (PostgreSQL database, Authentication, Row Level Security with policies)
- **Deployment**: Vercel
- **Real-time Sync**: BroadcastChannel API + Polling mechanism

## Architecture & Problems Solved

### Problem 1: Real-time Updates Across Same-Browser Tabs

**Challenge**: When a user adds/deletes a bookmark in one tab, it should appear/disappear instantly in other tabs of the same browser without a page refresh.

**Solution**: Implemented **BroadcastChannel API** - a browser-native API that allows communication between tabs/windows of the same origin.

- Each tab creates a unique `tabId` to identify itself
- When a bookmark is added/deleted, the action tab broadcasts a message to all other tabs
- Other tabs receive the message and update their UI immediately
- Messages from the same tab are ignored to prevent duplicates

**Result**: Instant synchronization (0ms delay) for same-browser tabs.

### Problem 2: Cross-Browser/Cross-Device Sync

**Challenge**: Changes made in Chrome should appear in Firefox, Safari, or on mobile devices.

**Solution**: Implemented **Polling mechanism** (similar to Instagram/Facebook).

- Every 10 seconds, each tab fetches fresh bookmarks from Supabase
- Only updates the UI if the bookmark list actually changed (smart diffing)
- Works across any browser/device since it's just HTTP requests

**Result**: Cross-browser sync with ~15 second delay (acceptable trade-off for simplicity and reliability).

### Problem 3: Supabase Realtime WebSocket Issues

**Challenge**: Initially tried to use Supabase's built-in Realtime feature (WebSockets), but encountered `CHANNEL_ERROR` and `CLOSED` status issues in local development environments (likely due to browser extensions, network restrictions, or ad blockers).

**Solution**: Hybrid approach:
- **BroadcastChannel** for same-browser instant sync (works reliably)
- **Polling** for cross-browser sync (works everywhere, no WebSocket dependencies)
- Kept Supabase Realtime code commented/removed to avoid errors

**Result**: Reliable real-time sync without WebSocket connection issues.

### Problem 4: Duplicate Bookmarks in UI

**Challenge**: When BroadcastChannel messages fired multiple times (React Strict Mode, browser quirks), bookmarks appeared multiple times in the list.

**Solution**: Implemented **deduplication logic**:
- Before adding a bookmark, check if it already exists by `id`
- Only add if `prev.some((b) => b.id === payload.id)` returns false
- Applied to both BroadcastChannel handlers and optimistic updates

**Result**: No duplicates, even if messages fire multiple times.


## Project Structure

```
bookmark-manager/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/
│   │   │       └── page.tsx          # Google OAuth login page
│   │   ├── auth/
│   │   ├── bookmark-page.tsx         # Main bookmark management UI
│   │   ├── layout.tsx                # Root layout
│   │   └── page.tsx                  # Protected home page
│   └── lib/
│       └── supabaseClient.ts         # Supabase client configuration
├── .env.local                         # Environment variables (not in git)
└── README.md
```

## Vercel Deployment

vercel link: https://bookmark-manager-taupe.vercel.app/

## setup process

1) git clone, npm install
2) create supabase project and get public anon and pulic supbase base url of project
3) Create table and enable RSL with policies to read,write and delete the rows
4) setup Oauth credentials on google cloude console and we get client id and client secret for oauth
5) Enable google in supabase dashboard < Authentication < sigin/providers < enable google and paste the oauth ids here
5) Paste the callback url from supbase in oauth page of google cloud console
6) In .env.local put NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY which are being used to create supabase client
7) push to git and deploy in vercel
8) Add production link of vercel in supabase dash board < Authentication < url configuration in site url and redirect url. Also add localhost:3000 in redirect url.