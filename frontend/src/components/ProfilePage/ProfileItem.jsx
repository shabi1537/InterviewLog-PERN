export const ProfileItem = ({ label, value }) => (
  <div className="w-full flex justify-between gap-12 md:gap-32 items-center">
    <p className="text-sm    text-gray-500">{label}</p>
    <p className="text-base font-medium text-gray-800">
      {value ?? "-"}
    </p>
  </div>
);
