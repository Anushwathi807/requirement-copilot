"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { auth, db } from "../lib/firebase";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { collection, query, where, getDocs } from "firebase/firestore"; // NEW: Firestore fetch tools

export default function Home() {
  const [requirements, setRequirements] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  
  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<any[]>([]); // NEW: State to hold past projects
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        fetchHistory(currentUser.uid); // Fetch their past specs immediately upon logging in!
      } else {
        router.push("/login"); 
      }
    });
    return () => unsubscribe();
  }, [router]);

  // --- NEW: Function to grab data from Firebase ---
  const fetchHistory = async (uid: string) => {
    try {
      // Look in "generated_specs" ONLY for documents where the user_id matches me
      const q = query(collection(db, "generated_specs"), where("user_id", "==", uid));
      const querySnapshot = await getDocs(q);
      
      const pastSpecs = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Sort them so the newest ones are at the top
      pastSpecs.sort((a: any, b: any) => {
        const timeA = a.timestamp?.seconds || 0;
        const timeB = b.timestamp?.seconds || 0;
        return timeB - timeA;
      });

      setHistory(pastSpecs);
    } catch (err) {
      console.error("Failed to fetch history:", err);
    }
  };
  // ------------------------------------------------

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleGenerate = async () => {
    if (!requirements.trim() || !user) return;
    
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("http://127.0.0.1:8000/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          text: requirements,
          user_id: user.uid 
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || "Failed to connect to backend");
      }

      setResult(data);
      fetchHistory(user.uid); // NEW: Refresh the sidebar after generating a new one!
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!user) return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-black">Loading Copilot...</div>;

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col font-sans text-black">
      
      {/* Navigation Bar */}
      <nav className="w-full bg-white shadow-sm p-4 flex justify-between items-center px-8 border-b border-gray-200 z-10">
        <div className="text-xl font-bold text-blue-600 flex items-center">
          <span className="text-2xl mr-2">🤖</span> Requirements Copilot
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-gray-600 text-sm font-medium">👤 {user.email}</span>
          <button
            onClick={handleLogout}
            className="text-red-500 hover:text-white border border-red-500 hover:bg-red-500 px-4 py-1.5 rounded transition duration-200 text-sm font-bold"
          >
            Log Out
          </button>
        </div>
      </nav>

      {/* Main App Layout (Sidebar + Workspace) */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* --- NEW: History Sidebar --- */}
        <aside className="w-80 bg-white border-r border-gray-200 p-4 overflow-y-auto hidden md:block">
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
            <span className="mr-2">📂</span> Your Projects
          </h2>
          
          {history.length === 0 ? (
            <p className="text-gray-500 text-sm italic">No past specs found. Start architecting!</p>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => {
                    // When clicked, reload the past generation into the main view!
                    setRequirements(item.original_notes);
                    setResult(item.structured_specs);
                  }}
                  className="p-3 bg-gray-50 hover:bg-blue-50 border border-gray-200 rounded-lg cursor-pointer transition duration-150"
                >
                  <p className="text-sm text-gray-800 font-medium truncate">
                    {item.original_notes.substring(0, 40)}...
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Click to view specs
                  </p>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Workspace Area */}
        <div className="flex-1 overflow-y-auto p-8 flex flex-col items-center">
          
          <div className="w-full max-w-4xl bg-white p-6 rounded-xl shadow-md mb-8">
            <label className="block text-gray-700 font-bold mb-2 text-lg">
              Paste your messy notes here:
            </label>
            <textarea
              className="w-full h-32 p-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-black resize-none"
              placeholder="e.g., We need a login page. Users should sign up with email..."
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              disabled={loading}
            />
            
            <div className="flex gap-4 mt-4">
              <button
                onClick={handleGenerate}
                disabled={loading || !requirements.trim()}
                className={`flex-1 text-white font-bold py-3 px-4 rounded-lg transition duration-200 
                  ${loading ? "bg-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 shadow-md"}`}
              >
                {loading ? "✨ Architecting..." : "Generate Specs"}
              </button>
              
              <button
                onClick={() => {
                  setRequirements("");
                  setResult(null);
                }}
                className="px-6 py-3 bg-gray-100 text-gray-700 font-bold rounded-lg hover:bg-gray-200 border border-gray-300 transition duration-200"
              >
                Clear
              </button>
            </div>

            {error && (
              <div className="mt-4 p-4 bg-red-100 text-red-700 rounded-lg border border-red-300">
                <strong>Error:</strong> {error}
              </div>
            )}
          </div>

          {result && (
            <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6 pb-12">
              
              <div className="bg-white p-6 rounded-xl shadow-md border-t-4 border-blue-500">
                <h2 className="text-xl font-bold text-blue-700 mb-4 flex items-center">👤 User Stories</h2>
                <ul className="space-y-3">
                  {result.user_stories?.map((story: string, idx: number) => (
                    <li key={idx} className="flex items-start">
                      <span className="text-blue-500 mr-2">✔</span>
                      <span className="text-gray-700 leading-tight">{story}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-md border-t-4 border-green-500">
                <h2 className="text-xl font-bold text-green-700 mb-4 flex items-center">🔌 API Endpoints</h2>
                <div className="space-y-3">
                  {result.api_specs?.map((api: string, idx: number) => (
                    <div key={idx} className="p-3 bg-gray-100 rounded text-sm font-mono text-gray-800 border border-gray-200">{api}</div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-md border-t-4 border-purple-500">
                <h2 className="text-xl font-bold text-purple-700 mb-4 flex items-center">🗄️ Database Schema</h2>
                <ul className="space-y-2">
                  {result.db_schema?.map((schema: string, idx: number) => (
                    <li key={idx} className="flex items-center p-2 hover:bg-purple-50 rounded transition text-gray-700 font-mono text-sm">
                      <span className="text-purple-500 mr-2">🗃️</span> {schema}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-md border-t-4 border-orange-500">
                <h2 className="text-xl font-bold text-orange-700 mb-4 flex items-center">⚠️ Edge Cases to Handle</h2>
                <ul className="space-y-2">
                  {result.edge_cases?.map((edge: string, idx: number) => (
                    <li key={idx} className="flex items-start p-2 bg-orange-50 text-orange-800 rounded border border-orange-100 text-sm">
                      <span className="mr-2">🚨</span> {edge}
                    </li>
                  ))}
                </ul>
              </div>

            </div>
          )}
        </div>
      </div>
    </main>
  );
}