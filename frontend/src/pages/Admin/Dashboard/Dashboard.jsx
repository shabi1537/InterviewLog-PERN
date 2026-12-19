import React, { useEffect, useState, useRef } from 'react'
import { UserNavbar } from '../../../components/UserNavbar/UserNavbar'
import { useGetPendingExperiencesQuery } from '../../../services/adminApi'
import { BallTriangleLoader } from '../../../components/Loader/BallTriangleLoader'
import { useInView } from 'react-intersection-observer'
import { ExperienceCard } from '../../../components/AdminDashboard/PendingExpCard/ExperienceCard'

const LIMIT = 2

export const Dashboard = () => {
    const [allExperiences, setAllExperiences] = useState([])
    const [cursor, setCursor] = useState(undefined)
    const [activeTab, setActiveTab] = useState(1)
    const lastCursorRef = useRef(null)

    // intersection observer
    const { ref:reference, inView } = useInView({
        threshold: 0,
        rootMargin: '200px',
    })

    // RTK Query
    const {
        data,
        isLoading,
        isFetching,
        isError,
    } = useGetPendingExperiencesQuery({
        limit: LIMIT,
        cursor,
    })

    // append data
    useEffect(() => {
        if (data?.data?.experiences?.length) {
            setAllExperiences(prev => [
                ...prev,
                ...data.data.experiences,
            ])
        }
    }, [data])

    // trigger next page
    useEffect(() => {
        const nextCursor = data?.data?.pagination?.nextCursor

        if (
            inView &&
            nextCursor &&
            !isFetching &&
            lastCursorRef.current !== nextCursor
        ) {
            lastCursorRef.current = nextCursor
            setCursor(nextCursor)
        }
    }, [inView, data, isFetching])

    if (isLoading && allExperiences.length === 0) {
        return <BallTriangleLoader />
    }

    return (
        <>
            <UserNavbar />

            <main className="min-h-screen bg-gray-50 pt-24 px-4">
                <div className="grid grid-cols-1 w-full max-w-4xl mx-auto">

                    <h1 className='text-2xl font-bold mb-6'>Dashboard</h1>

                    <div className="flex justify-between items-center p-1 mb-12">
                        <button onClick={() => setActiveTab(1)}
                            className={`text-xl font-xl cursor-pointer ${activeTab == 1 ? 'border-b-2' : ''} border-gray-500 px-7 py-2`}>
                            Pending
                        </button>

                        <button onClick={() => setActiveTab(2)}
                            className={`text-xl font-xl cursor-pointer ${activeTab == 2 ? 'border-b-2' : ''} border-gray-500 px-7 py-2`}>
                            Approved
                        </button>

                        <button onClick={() => setActiveTab(3)}
                            className={`text-xl font-xl cursor-pointer ${activeTab == 3 ? 'border-b-2' : ''} border-gray-500 px-7 py-2`}>
                            Rejected
                        </button>

                    </div>

                    <div>

                        {/* <div
                            key={item.id}
                            ref={isLast ? ref : null}
                            className="text-3xl bg-amber-300 p-6 mb-100"
                        >
                            {item.company_name}
                        </div> */}


                        {allExperiences.length === 0 ? 
                        <div className="bg-white p-6 rounded-xl shadow border">
                            <p className="text-gray-600">
                                No interview experiences available yet.
                            </p>
                        </div> : 
                            allExperiences.map((item, idx) => {
                            const isLast = idx === allExperiences.length - 1

                            return (
                                <ExperienceCard
                                experience={item}
                                key={item.id}
                                reference={reference}
                                isLast={isLast}
                                />
                            )
                        })
                        }    

                    </div>

                    {isFetching && (
                        <p className="text-center text-2xl font-bold bg-black h-40 text-red-500">
                            Loading more...
                        </p>
                    )}

                </div>
            </main>
        </>
    )
}
