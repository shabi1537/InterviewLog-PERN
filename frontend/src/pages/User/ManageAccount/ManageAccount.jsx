import React, { useState } from 'react'
import { ManageAccountCard } from '../../../components/ManageAccount/ManageAccountCard/ManageAccountCard'
import { BlockedAndSentRequestsModal } from '../../../components/ManageAccount/CommonModal/BlockedAndSentRequestsModal'
import { useLazyGetBlockedUserQuery, useLazyGetSentFriendRequestsQuery } from '../../../services/friendshipApi'

export const ManageAccount = () => {

    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false)
    const [isSentRequestsModalOpen, setIsSentRequestsModalOpen] = useState(false)

    //rtk
    const [getSentFriendRequests, { data: sentRequestData, isFetching, isLoading }] = useLazyGetSentFriendRequestsQuery();
    const [getBlockedUser, { data: blockedUsersData, isLoading: blockedUsersLoading }] = useLazyGetBlockedUserQuery()

    //functions
    const getSentRequestsFxn = async () => {
        setIsSentRequestsModalOpen(prev => !prev)
        try {
            await getSentFriendRequests()
            console.log('Sent Request List Fetched...', sentRequestData)
        } catch (error) {
            console.log('Error while fetching Sent Requests...', error)
        }
    }

    const getBlockedUsersFxn = async () => {
        setIsBlockModalOpen(prev => !prev)
        try {
            const result = await getBlockedUser()
            console.log('Blocked List Fetched...', result?.data?.data)
        } catch (error) {
            console.log('Error while fetching Blocked List...', error)
        }
    }

    return (
        <main className='min-h-screen pt-28 px-4 bg-gray-50'>

            {isBlockModalOpen && <BlockedAndSentRequestsModal
                users={blockedUsersData?.data || []}
                closeModal={() => setIsBlockModalOpen(false)} label='Blocked' />}

            {isSentRequestsModalOpen && <BlockedAndSentRequestsModal
                users={sentRequestData?.data ?? []}
                closeModal={() => setIsSentRequestsModalOpen(false)} label='Sent Requests'
            />}

            <div className='max-w-3xl mx-auto'>
                <h1 className="text-2xl text-center font-bold mb-12">Manage Your Account</h1>

                <ManageAccountCard
                    label='Personal details'
                    fields={[
                        'Edit Profile'
                    ]} />

                <ManageAccountCard
                    label='Password and security'
                    fields={[
                        'Change Password'
                    ]} />

                <ManageAccountCard

                    onClick={getSentRequestsFxn}
                    label='Connections'
                    fields={[
                        'Sent Requests', 'Pending Requests'
                    ]} />

                <ManageAccountCard

                    onClick={getBlockedUsersFxn}
                    label='Account setings'
                    fields={[
                        'Blocked Accounts', 'Deactivate Account', 'Delete Account',
                    ]} />
            </div>

        </main>
    )
}
