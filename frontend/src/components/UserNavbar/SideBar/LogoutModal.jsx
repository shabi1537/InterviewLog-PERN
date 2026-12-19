import React from "react";
import { useLogoutMutation } from "../../../services/authApi";
import { useNavigate } from "react-router-dom";

export const LogoutModal = ({ onCancel, onConfirm }) => {

    const [logout] = useLogoutMutation()
    const navigate = useNavigate()

    const handleLogout = async () => {
        try {
            await logout().unwrap();
            navigate('/', { replace: true });
        } catch {
            // Keep the session visible so the user can retry a failed server logout.
        }
    };
  return (
    <>
      {/* BACKDROP */}
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[70]" />

      {/* MODAL */}
      <div className="fixed inset-0 z-[80] flex items-center justify-center">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 animate-scaleIn">
          
          {/* Title */}
          <h2 className="text-lg font-semibold text-gray-800">
            Confirm Logout
          </h2>

          {/* Message */}
          <p className="text-sm text-gray-600 mt-2">
            Are you sure you want to logout from your account?
          </p>

          {/* Buttons */}
          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 transition"
            >
              Cancel
            </button>

            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm rounded-lg bg-red-600 text-white hover:bg-red-700 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
