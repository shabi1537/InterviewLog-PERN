import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useVerifyEmailQuery } from "../../services/authApi";

export const AccountCreationVerifyEmail = () => {
  
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");

  const [status, setStatus] = useState(token ? "loading" : "error"); // loading | success | error
  const [message, setMessage] = useState("Verifying your email...");
  const [seconds, setSeconds] = useState(5);

  // RTK Query hook
  const { data, error, isLoading } = useVerifyEmailQuery(token, { skip: !token });

  // Update status and message based on query
  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Verification link is missing a token.");
      return;
    }
    if (isLoading) {
      setStatus("loading");
      setMessage("Verifying your email...");
    } else if (error) {
      setStatus("error");
      setMessage(
        error?.status === "FETCH_ERROR"
          ? "Cannot reach the backend. Start the API server, then reopen this link before it expires."
          : error?.data?.message || "Verification failed. Invalid or expired link."
      );
    } else if (data) {
      setStatus("success");
      setMessage("Email verified successfully!");
    }
  }, [token, isLoading, error, data]);

  // Countdown & redirect
  useEffect(() => {
    if (status !== "success") return;

    const timer = setInterval(() => {
      setSeconds((prev) => {
        if (prev === 1) {
          clearInterval(timer);
          navigate("/login");
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [status, navigate]);

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white max-w-md w-full rounded-2xl shadow-lg p-8 text-center">

        {/* ICONS */}
        {status === "loading" && (
          <div className="flex justify-center mb-6">
            <svg
              className="w-16 h-16 text-blue-500 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
              />
            </svg>
          </div>
        )}

        {status === "success" && (
          <div className="flex justify-center mb-6">
            <svg
              className="w-16 h-16 text-green-500"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
        )}

        {status === "error" && (
          <div className="flex justify-center mb-6">
            <svg
              className="w-16 h-16 text-red-500"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m0 3.75h.008M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
        )}

        {/* MESSAGE */}
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          {status === "loading" && "Verifying Email"}
          {status === "success" && "Verification Successful"}
          {status === "error" && "Verification Failed"}
        </h2>

        <p className="text-gray-600 text-sm mb-4">{message}</p>

        {/* COUNTDOWN */}
        {status === "success" && (
          <p className="text-xs text-gray-500">
            Redirecting to login in{" "}
            <span className="font-semibold text-blue-500">{seconds}</span> seconds...
          </p>
        )}

        {/* ERROR ACTION */}
        {status === "error" && (
          <div className="mt-4 flex justify-center gap-4 text-sm text-blue-500">
            <button onClick={() => navigate("/verification-link-sent")} className="hover:underline">Resend verification</button>
            <button onClick={() => navigate("/login")} className="hover:underline">Go to Login</button>
          </div>
        )}
      </div>
    </main>
  );
};
