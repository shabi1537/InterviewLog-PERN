export const ExperienceCard = ({ experience, onClick, reference, isLast }) => {
    return (
        <div
            onClick={onClick}
            role={onClick ? 'button' : undefined}
            tabIndex={onClick ? 0 : undefined}
            onKeyDown={onClick ? (event) => { if (event.key === 'Enter' || event.key === ' ') onClick() } : undefined}
            ref={isLast ? reference : null}
            className={`bg-white p-6 rounded-xl shadow border border-gray-100 mb-4 ${onClick ? 'cursor-pointer' : ''}`}>

            <div className="flex justify-between items-center mb-2">
                <h2 className="text-lg font-semibold">
                    {experience.company_name}
                </h2>
                <span className="text-xs text-gray-500">
                    {new Date(experience.created_at).toLocaleDateString('')}
                </span>
            </div>

            <p className="text-sm text-gray-700 mb-3 line-clamp-3">
                {experience.description}
            </p>

            <div className="flex gap-4 text-xs text-gray-600">
                <span>Role: {experience.role}</span>
                <span>Difficulty: {experience.difficulty}</span>
            </div>
        </div>
    );
};
