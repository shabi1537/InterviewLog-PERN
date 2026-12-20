import React, { useState } from 'react'
import { ManageAccountCard } from '../../../components/ManageAccount/ManageAccountCard/ManageAccountCard'
import { BlockedAndSentRequestsModal } from '../../../components/ManageAccount/CommonModal/BlockedAndSentRequestsModal'
import { useLazyGetBlockedUserQuery, useLazyGetSentFriendRequestsQuery } from '../../../services/friendshipApi'

export const ManageAccount = () => {

    const [isBlockModalOpen, setIsBlockModalOpen] = useState(false)
    const [isSentRequestsModalOpen, setIsSentRequestsModalOpen] = useState(false)

    //rtk
    const [getSentFriendRequests, { data: sentRequestData, error: sentError, isFetching, isLoading }] = useLazyGetSentFriendRequestsQuery();
    const [getBlockedUser, { data: blockedUsersData, error: blockedError, isLoading: blockedUsersLoading }] = useLazyGetBlockedUserQuery()

    //functions
    const getSentRequestsFxn = async () => {
        setIsSentRequestsModalOpen(prev => !prev)
        try {
            await getSentFriendRequests()
        } catch (error) {
            console.warn('Could not fetch sent requests', error?.status)
        }
    }

    const getBlockedUsersFxn = async () => {
        setIsBlockModalOpen(prev => !prev)
        try {
            await getBlockedUser()
        } catch (error) {
            console.warn('Could not fetch blocked users', error?.status)
        }
    }

    return (
        <main className='min-h-screen pt-28 px-4 bg-gray-50'>

            {isBlockModalOpen && <BlockedAndSentRequestsModal
                users={blockedUsersData?.data || []}
                error={blockedError}
                loading={blockedUsersLoading}
                closeModal={() => setIsBlockModalOpen(false)} label='Blocked' />}

            {isSentRequestsModalOpen && <BlockedAndSentRequestsModal
                users={sentRequestData?.data ?? []}
                error={sentError}
                loading={isLoading || isFetching}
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
