/** Minimal shell for the sign-in / sign-up screens. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#050b14]">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 text-xl font-semibold tracking-tight">
            <span className="text-2xl">🧠</span>
            <span>
              Revenue Recovery <span className="text-blue-400">Brain</span>
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-400">
            Autonomous failed-payment recovery for Razorpay merchants
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}
