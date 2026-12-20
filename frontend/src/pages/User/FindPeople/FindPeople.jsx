import React, { useState } from "react";
import { UserNavbar } from "../../../components/UserNavbar/UserNavbar";
import { PeopleCard } from "../../../components/FindPeople/PeopleCard";
import { useGetCollegePeoplesQuery } from "../../../services/collegeUsersApi";
import { SignupLoginPageLoader } from "../../../components/Loader/SignupLoginPageLoader";
import { useSendFriendRequestMutation } from "../../../services/friendshipApi";

// import { PeopleCard } from "./PeopleCard";

export const FindPeople = () => {
  const [actionError, setActionError] = useState('')
  // Dummy users array
  // let users = [
  //   { full_name: "Shabi Abdullah", avatar_key: "avatar_1.png", degree: "B.Tech, CSE" },
  //   { full_name: "Ayesha Khan", avatar_key: "avatar_2.png", degree: "B.Sc, IT" },
  //   { full_name: "Rohan Sharma", avatar_key: "avatar_3.png", degree: "B.Com, Finance" },
  //   { full_name: "Priya Singh", avatar_key: "avatar_4.png", degree: "MBA, HR" },
  // ];

  //rtk

  const { data: response, isLoading, error } = useGetCollegePeoplesQuery()
  const [sendFriendRequest, { isLoading: sendRequestLoading, isError: sendRequestError }] = useSendFriendRequestMutation()

  const handleAddFriend = async (id) => {
    setActionError('')
    try {
      await sendFriendRequest(id).unwrap()
    } catch (error) {
      setActionError(error?.data?.message || 'Could not send friend request')
    }

  };


  if (isLoading) {
    return <SignupLoginPageLoader />
  }


  return (
    <>
      <UserNavbar />

      <main className="min-h-screen bg-gray-50 pt-28 px-4">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-2xl font-bold mb-6">Find People</h1>
          {error && <p role="alert">Could not load people.</p>}
          {actionError && <p role="alert">{actionError}</p>}

          {/* People cards grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {response?.data?.map((u) => (

              <PeopleCard key={u.id} user={u} loading={sendRequestLoading} onClick={() => handleAddFriend(u.id)} />

            ))}

            {response?.data?.length === 0 && <div>No users found from your college.</div>}
          </div>

        </div>
      </main>
    </>
  );
};
