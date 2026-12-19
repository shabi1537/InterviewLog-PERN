import React from 'react'
import { UserNavbar } from '../../../../components/UserNavbar/UserNavbar';
import { PeopleCard } from '../../../../components/PeopleCard/PeopleCard';

export const MyFriends = () => {

    const users = [
        { full_name: "Shabi Abdullah", avatar_key: "avatar_1.png", degree: "B.Tech, CSE" },
        { full_name: "Ayesha Khan", avatar_key: "avatar_2.png", degree: "B.Sc, IT" },
        { full_name: "Rohan Sharma", avatar_key: "avatar_3.png", degree: "B.Com, Finance" },
        { full_name: "Priya Singh", avatar_key: "avatar_4.png", degree: "MBA, HR" },
    ];

        const handleClick = (name) => {
            console.log(`${name} is clicked`)
        }

    return (
        <>
            <UserNavbar />

            <main className='min-h-screen bg-gray-50 pt-28 px-4'>
                
                <div className='max-w-5xl mx-auto'>
                    <h1 className="text-2xl font-bold mb-6">Friends</h1>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-7'>

                        {users.map((u, idx) => {
                            return <PeopleCard key={idx} user={u} text='Message' handleClick={() => handleClick(u.full_name)}/>
                        })}
                    </div>
                </div>
            </main>
        </>
    )
}

