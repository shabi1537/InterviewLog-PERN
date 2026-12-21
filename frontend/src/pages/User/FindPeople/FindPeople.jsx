import React, { useState } from "react";
import { UserNavbar } from "../../../components/UserNavbar/UserNavbar";
import { PeopleCard } from "../../../components/FindPeople/PeopleCard";
import { useGetCollegePeoplesQuery } from "../../../services/collegeUsersApi";
import { SignupLoginPageLoader } from "../../../components/Loader/SignupLoginPageLoader";
import { useSendFriendRequestMutation } from "../../../services/friendshipApi";

// import { PeopleCard } from "./PeopleCard";

export const FindPeople = () => {
  const [actionError, setActionError] = useState('')
  const [page, setPage] = useState(0)
  const pageSize = 10
  const { currentData: response, isLoading, isFetching, error } = useGetCollegePeoplesQuery({ limit: pageSize + 1, offset: page * pageSize })
  const people = response?.data?.slice(0, pageSize) ?? []
  const hasNext = (response?.data?.length ?? 0) > pageSize
  const [sendFriendRequest, { isLoading: sendRequestLoading }] = useSendFriendRequestMutation()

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
          {error && <p role="alert">Could not load people from your college.</p>}
          {actionError && <p role="alert">{actionError}</p>}
          {isFetching && <p>Loading people...</p>}

          {/* People cards grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {!error && people.map((u) => (

              <PeopleCard key={u.id} user={u} loading={sendRequestLoading} onClick={() => handleAddFriend(u.id)} />

            ))}

            {!error && !isFetching && people.length === 0 && <div>No more people found from your college.</div>}
          </div>
          <div className="flex gap-4 mt-6">
            <button type="button" disabled={page === 0 || isFetching} onClick={() => setPage(page - 1)}>Previous</button>
            <button type="button" disabled={!hasNext || isFetching} onClick={() => setPage(page + 1)}>Next</button>
          </div>

        </div>
      </main>
    </>
  );
};
