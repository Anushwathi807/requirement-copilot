    "use client";

    import { useState } from "react";
    import { useRouter } from "next/navigation";
    import { auth } from "../../lib/firebase"; // <-- Kept your exact path!
    import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "firebase/auth";

    export default function LoginPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState(""); // NEW: Success state
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false); // NEW: Password visibility state

    const router = useRouter();

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setSuccessMsg("");
        setLoading(true);

        try {
        if (isLogin) {
            await signInWithEmailAndPassword(auth, email, password);
            router.push("/");
        } else {
            await createUserWithEmailAndPassword(auth, email, password);
            await signOut(auth); // NEW: Force them out so they have to log in manually
            setSuccessMsg("Successfully created account! Please log in.");
            setIsLogin(true); // Switch the UI back to login mode
            setPassword(""); // Clear the password for security
        }
        } catch (err: any) {
        // NEW: Custom, user-friendly error messages
        if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found') {
            setError("No user found with this email. Please sign up.");
        } else if (err.code === 'auth/email-already-in-use') {
            setError("Email already in use. Please log in.");
        } else {
            setError(err.message);
        }
        } finally {
        setLoading(false);
        }
    };

    return (
        <main className="min-h-screen bg-gray-50 flex flex-col justify-center items-center font-sans text-black p-4">
        <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-lg border-t-4 border-blue-600">
            <h1 className="text-3xl font-bold text-center text-blue-600 mb-2">
            {isLogin ? "Welcome Back" : "Create Account"}
            </h1>
            <p className="text-center text-gray-500 mb-8">
            {isLogin ? "Log in to view your history." : "Sign up to start architecting."}
            </p>

            <form onSubmit={handleAuth} className="space-y-6">
            <div>
                <label className="block text-gray-700 font-semibold mb-2">Email Address</label>
                <input
                type="email"
                required
                className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
                placeholder="developer@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                />
            </div>

            <div>
                <label className="block text-gray-700 font-semibold mb-2">Password</label>
                <div className="relative">
                <input
                    type={showPassword ? "text" : "password"} // NEW: Toggles input type
                    required
                    className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-black pr-10"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
                <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-gray-500 hover:text-gray-700"
                >
                    {showPassword ? "🙈" : "👁️"}
                </button>
                </div>
            </div>

            {error && (
                <div className="p-3 bg-red-100 text-red-700 text-sm rounded border border-red-300">
                {error}
                </div>
            )}

            {successMsg && (
                <div className="p-3 bg-green-100 text-green-700 text-sm rounded border border-green-300">
                {successMsg}
                </div>
            )}

            <button
                type="submit"
                disabled={loading || !email || !password}
                className={`w-full text-white font-bold py-3 px-4 rounded transition duration-200 
                ${loading ? "bg-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"}`}
            >
                {loading ? "Processing..." : isLogin ? "Log In" : "Sign Up"}
            </button>
            </form>

            <div className="mt-6 text-center">
            <button
                onClick={() => {
                setIsLogin(!isLogin);
                setError("");
                setSuccessMsg("");
                }}
                className="text-blue-600 hover:underline text-sm font-semibold"
            >
                {isLogin ? "Need an account? Sign up" : "Already have an account? Log in"}
            </button>
            </div>
        </div>
        </main>
    );
    } 