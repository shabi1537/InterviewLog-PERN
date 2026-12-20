export const MyExperienceCard = ({ experience, onClick }) => {
    return (
        <div onClick={onClick} className="bg-white px-4 py-7 rounded-xl shadow border border-gray-100">
            <div className="flex justify-between items-center mb-1 md:mb-5">
                <h2 className="text-lg font-semibold">
                    {experience.company_name}
                </h2>
                <span className="text-xs text-gray-500">
                    {new Date(experience.interview_date).toLocaleDateString('en-IN')}
                </span>
            </div>

            <div className="flex gap-4 text-xs text-gray-600">
                <span>Role: {experience.role}</span>
                <span>Status: {experience.status}</span>
                {/* <span>Difficulty: {experience.difficulty}</span> */}
            </div>
        </div>
    );
};
