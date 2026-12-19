import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useResetPasswordMutation, useVerifyResetTokenQuery } from "../../services/authApi";
import { Logo } from "../../components/Navbar/Logo";
import { Buttons } from "../../components/Navbar/Buttons";

export const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { isSuccess: tokenValid, isError: tokenInvalid, isLoading: checkingToken } =
    useVerifyResetTokenQuery(token, { skip: !token });
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  const [form, setForm] = useState({
    newPassword: "",
    confirmPassword: "",
  });

  const [status, setStatus] = useState({
    loading: false,
    message: "",
    error: false,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!tokenValid || isLoading) return;

    if (form.newPassword !== form.confirmPassword) {
      return setStatus({
        loading: false,
        message: "Passwords do not match",
        error: true,
      });
    }

    try {
      setStatus({ loading: true, message: "", error: false });

      await resetPassword({ token, ...form }).unwrap();

      setStatus({
        loading: false,
        message: "Password reset successfully. Redirecting to login...",
        error: false,
      });

      navigate("/login", { replace: true });
    } catch (err) {
      setStatus({
        loading: false,
        message:
          err?.data?.message ||
          "Something went wrong. Please try again.",
        error: true,
      });
    }
  };

  return (
    <>
      {/* Header */}
      <header className="w-full bg-white shadow-md flex justify-between items-center h-15 fixed top-0 left-0 z-50">
        <Logo />
        <nav className="mr-3">
          <Buttons text="Home" to="/" />
        </nav>
      </header>

      {/* Page Content */}
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-14 px-4">
        <div className="bg-white w-full max-w-md rounded-xl shadow-lg border border-gray-100 px-6 py-10">
          
          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div className="bg-blue-100 text-blue-600 p-4 rounded-full text-3xl">
              🔒
            </div>
          </div>

          {/* Heading */}
          <h2 className="text-2xl font-bold text-center mb-9">
            Reset Your Password
          </h2>


          {/* Form */}
          {!token && <p role="alert" className="text-sm text-red-600 text-center">Reset link is missing.</p>}
          {checkingToken && <p role="status" className="text-sm text-center">Checking reset link...</p>}
          {tokenInvalid && <p role="alert" className="text-sm text-red-600 text-center">Reset link is invalid or expired.</p>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-1">
                New Password
              </label>
              <input
                type="password"
                name="newPassword"
                value={form.newPassword}
                onChange={handleChange}
                required
                minLength={6}
                placeholder="Enter new password"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                required
                placeholder="Re-enter new password"
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Status Message */}
            {status.message && (
              <p
                className={`text-sm text-center ${
                  status.error ? "text-red-600" : "text-green-600"
                }`}
              >
                {status.message}
              </p>
            )}

            {/* Button */}
            <button
              type="submit"
              disabled={!tokenValid || isLoading}
              className="w-full bg-blue-500 text-white py-2 rounded-xl hover:bg-blue-600 transition font-medium shadow-md disabled:opacity-50"
            >
              {isLoading ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
};
