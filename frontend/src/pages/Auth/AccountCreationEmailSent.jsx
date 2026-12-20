import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useResendEmailMutation } from "../../services/authApi";

export const AccountCreationEmailSent = () => {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || "");
  const [message, setMessage] = useState("");
  const [resend, { isLoading }] = useResendEmailMutation();

  const handleResend = async (event) => {
    event.preventDefault();
    try {
      const response = await resend(email).unwrap();
      setMessage(response.message);
    } catch (error) {
      setMessage(error?.data?.message || "Could not request a new link. Please try later.");
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white max-w-2xl w-full rounded-2xl shadow-lg p-8 text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-3">Check your email</h2>
        <p className="text-gray-600 text-sm mb-4">If your signup succeeded, open the verification link sent to your email address. Check spam or junk if needed.</p>
        <form onSubmit={handleResend} className="text-sm text-gray-600 space-y-3">
          <label htmlFor="resend-email">Did not receive the email? Request another link.</label>
          <input id="resend-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full border rounded-lg px-3 py-2" placeholder="Email address" />
          <button type="submit" disabled={isLoading} className="text-blue-600 hover:underline disabled:opacity-50">{isLoading ? "Requesting..." : "Resend verification"}</button>
          {message && <p role="status">{message}</p>}
        </form>
        <Link to="/login" className="block mt-5 text-sm text-blue-600">Go to Login</Link>
      </div>
    </main>
  );
};
