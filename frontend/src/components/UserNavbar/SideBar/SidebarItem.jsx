export const SidebarItem = ({ label, onClick, danger }) => (
    <button
        onClick={onClick}
        className={`text-left cursor-pointer px-4 py-2 rounded-2xl transition ${danger
            ? "text-red-700 font-medium hover:bg-red-100"
            : "text-gray-800 hover:bg-gray-200"
            } ${label === 'Logout' ? 'bg-red-600 transition mt-4 text-white hover:bg-red-500' : ''}`}
    >
        <div className={`${label === 'Logout' ? 'text-center':''}`}>{label}</div>
    </button>
);