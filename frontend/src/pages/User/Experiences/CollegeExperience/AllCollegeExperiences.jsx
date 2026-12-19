import React, { useEffect, useRef, useState } from "react";
//components
import { useNavigate } from "react-router-dom";
import { UserNavbar } from "../../../../components/UserNavbar/UserNavbar.jsx";
import { ExperienceCard } from "../../../../components/ExperiencePage/ExperienceCard.jsx";
import { UpdateExperienceLoader } from "../../../../components/Loader/UpdateExperienceLoader.jsx";
import { useGetAllCollegeExperiencesQuery } from "../../../../services/experienceApi.js";
import { BallTriangleLoader } from "../../../../components/Loader/BallTriangleLoader.jsx";
import { useInView } from "react-intersection-observer";

const LIMIT = 5

export const AllCollegeExperiences = () => {



    const navigate = useNavigate();

    const [experiences, setExperiences] = useState([]);
    const [cursor, setCursor] = useState(undefined);
    const lastCursorRef = useRef(null)

    //intersection observer
    const { ref: reference, inView } = useInView({
        threshold: 0,
        rootMargin: '200px',
    })

    //rtk query
    const { data: response, isLoading, isError, isFetching } = useGetAllCollegeExperiencesQuery({
        limit: LIMIT,
        cursor
    })

    useEffect(() => {

        if (!response) return;
        if (isError) return;

        setExperiences((prev) => (
            [...prev, ...response.data?.experiences]
        ))
    }, [response, isLoading])


    useEffect(() => {
        if (!inView) return
        if (!response.data.pagination.hasNextPage) return
        if (isFetching) return

        const nextCursor = response?.data?.pagination?.nextCursor

        if (nextCursor && lastCursorRef.current !== nextCursor) {
            lastCursorRef.current = nextCursor
            setCursor(nextCursor)
        }
    }, [inView, response?.data?.pagination.hasNextPage, isFetching])




    if (isLoading || experiences.length == 0) {
        return <BallTriangleLoader />
    }

    return (
        <>
            {/* Navbar */}
            <UserNavbar />

            {/* Main Content */}
            <main className="min-h-screen bg-gray-50 pt-28 px-4">
                <div className="max-w-5xl mx-auto">
                    <div className="flex justify-between items-center mb-6">
                        <h1 className="text-2xl font-bold mb-6">
                            Interview Experiences From Your College
                        </h1>
                        <button
                            onClick={() => navigate('/post-experience')}
                            className="px-3 py-2 text-white font-medium rounded-xl bg-blue-500 hover:bg-blue-400 cursor-pointer"
                        >
                            Post experience
                        </button>
                    </div>

                    <div className="space-y-4">
                        {experiences.length && experiences.map((exp) => (
                            <ExperienceCard onClick={() => navigate(`/my-college-experiences/${exp.id}`)} key={exp.id} experience={exp} />
                        ))}
                    </div>

                    <div ref={reference} className="h-10" />


                </div>
            </main>
        </>
    );
};

