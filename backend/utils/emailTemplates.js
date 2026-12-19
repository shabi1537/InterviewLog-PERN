exports.verificationEmailTemplate = (verifyLink) => {
  return `
    <div style="font-family: Arial, sans-serif;">
      <h2>Verify your email</h2>
      <p>Thanks for signing up.</p>
      <p>Click the button below to verify your email:</p>

      <a href="${verifyLink}"
         style="
           display:inline-block;
           padding:10px 16px;
           background:#4f46e5;
           color:#fff;
           text-decoration:none;
           border-radius:6px;
         ">
         Verify Email
      </a>

      <p style="margin-top:20px;">
        This link will expire in 15 minutes.
      </p>
    </div>
  `;
};


exports.resetPasswordEmailTemplate = (resetLink) => `
  <div style="font-family: Arial, sans-serif;">
    <h2>Reset your password</h2>
    <p>You requested a password reset.</p>

    <a href="${resetLink}"
       style="
         display:inline-block;
         padding:10px 16px;
         background:#dc2626;
         color:#fff;
         text-decoration:none;
         border-radius:6px;
       ">
      Reset Password
    </a>

    <p style="margin-top:20px;">
      This link expires in 15 minutes.
    </p>
  </div>
`;
