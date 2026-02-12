"use client";

import { useEffect, useRef, useState } from "react";
import { supabaseClient } from "@/lib/supabaseClient";

type Bookmark = {
  id: string;
  url: string;
  title: string;
  created_at: string;
};

export default function BookmarkPage({ userId }: { userId: string }) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const tabIdRef = useRef<string>(Math.random().toString(36).slice(2));

  useEffect(() => {
    // Single BroadcastChannel per user (we're not relying on Supabase Realtime
    // because the local browser environment was closing the channel)
    let broadcast: BroadcastChannel | null = null;

    async function load() {
      const { data, error } = await supabaseClient
        .from("bookmarks")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error loading bookmarks", error);
      } else if (data) {
        setBookmarks(data as Bookmark[]);
      }
      setLoading(false);

      // Cross-tab sync using BroadcastChannel
      if (typeof BroadcastChannel !== "undefined") {
        broadcast = new BroadcastChannel(`bookmarks-${userId}`);
        broadcast.onmessage = (event) => {
          const { source, type, payload } = event.data as
            | { source: string; type: "insert"; payload: Bookmark }
            | { source: string; type: "delete"; payload: { id: string } };

          // Ignore messages sent from this same tab
          if (source === tabIdRef.current) return;

          if (type === "insert") {
            setBookmarks((prev) => {
              // Avoid duplicates if the message fires multiple times
              if (prev.some((b) => b.id === payload.id)) return prev;
              return [payload, ...prev];
            });
          } else if (type === "delete") {
            setBookmarks((prev) => prev.filter((b) => b.id !== payload.id));
          }
        };
      }
    }

    load();

    return () => {
      if (broadcast) {
        broadcast.close();
      }
    };
  }, [userId]);

  const addBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || !title.trim()) return;

    const { data, error } = await supabaseClient
      .from("bookmarks")
      .insert({
        url,
        title,
        user_id: userId,
      })
      .select()
      .single();

    if (error) {
      console.error("Error adding bookmark", error);
    } else if (data) {
      // Optimistically update immediately; realtime will sync other tabs
      setBookmarks((prev) => {
        const bookmark = data as Bookmark;
        if (prev.some((b) => b.id === bookmark.id)) return prev;
        return [bookmark, ...prev];
      });

      // Notify other tabs via BroadcastChannel
      if (typeof BroadcastChannel !== "undefined") {
        const bc = new BroadcastChannel(`bookmarks-${userId}`);
        bc.postMessage({ source: tabIdRef.current, type: "insert", payload: data });
        bc.close();
      }
    }

    setUrl("");
    setTitle("");
  };

  const deleteBookmark = async (id: string) => {
    const { error } = await supabaseClient.from("bookmarks").delete().eq("id", id);
    if (error) {
      console.error("Error deleting bookmark", error);
      return;
    }

    // Optimistic update for current tab
    setBookmarks((prev) => prev.filter((b) => b.id !== id));

    // Notify other tabs via BroadcastChannel
    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel(`bookmarks-${userId}`);
      bc.postMessage({ source: tabIdRef.current, type: "delete", payload: { id } });
      bc.close();
    }
  };

  const logout = async () => {
    await supabaseClient.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <div className="flex min-h-screen justify-center px-4 py-10">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-8 shadow-sm">
        <header className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl text-black font-semibold tracking-tight">Your bookmarks</h1>
          <button
            onClick={logout}
            className="rounded-md border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Log out
          </button>
        </header>

        <form onSubmit={addBookmark} className="mb-6 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="url"
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="flex-1 rounded-md text-black border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-black focus:ring-1 focus:ring-black"
              required
            />
            <input
              type="text"
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="flex-1 rounded-md border border-zinc-200 px-3 py-2 text-black text-sm outline-none focus:border-black focus:ring-1 focus:ring-black"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 sm:w-auto"
          >
            Add bookmark
          </button>
        </form>

        {loading ? (
          <p className="text-sm text-zinc-500">Loading bookmarks...</p>
        ) : bookmarks.length === 0 ? (
          <p className="text-sm text-zinc-500">No bookmarks yet. Add your first one above.</p>
        ) : (
          <ul className="space-y-2">
            {bookmarks.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between rounded-md border border-zinc-100 px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <a
                    href={b.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate font-medium text-zinc-900 hover:underline"
                  >
                    {b.title}
                  </a>
                  <p className="truncate text-xs text-zinc-500">{b.url}</p>
                </div>
                <button
                  onClick={() => deleteBookmark(b.id)}
                  className="ml-3 hover:cursor-pointer text-xs text-red-500 hover:text-red-600"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

