import React, { useState } from 'react'
import { ManageAccountCard } from '../../../components/ManageAccount/ManageAccountCard/ManageAccountCard'
import { BlockedAndSentRequestsModal } from '../../../components/ManageAccount/CommonModal/BlockedAndSentRequestsModal'
import { RequestsModal } from '../../../components/UserNavbar/SideBar/RequestsModal'
import { useLazyGetBlockedUserQuery, useLazyGetSentFriendRequestsQuery } from '../../../services/friendshipApi'

export const ManageAccount = () => {

    const [openModal, setOpenModal] = useState(null)

    //rtk
    const [getSentFriendRequests, { data: sentRequestData, error: sentError, isFetching, isLoading }] = useLazyGetSentFriendRequestsQuery();
    const [getBlockedUser, { data: blockedUsersData, error: blockedError, isLoading: blockedUsersLoading }] = useLazyGetBlockedUserQuery()

    //functions
    const actions = {
        'Sent Requests': () => { setOpenModal('Sent Requests'); getSentFriendRequests() },
        'Pending Requests': () => setOpenModal('Pending Requests'),
        'Blocked Accounts': () => { setOpenModal('Blocked'); getBlockedUser() },
    }

    return (
        <main className='min-h-screen pt-28 px-4 bg-gray-50'>

            {openModal === 'Blocked' && <BlockedAndSentRequestsModal
                users={blockedUsersData?.data || []}
                error={blockedError}
                loading={blockedUsersLoading}
                closeModal={() => setOpenModal(null)} label='Blocked' />}

            {openModal === 'Sent Requests' && <BlockedAndSentRequestsModal
                users={sentRequestData?.data ?? []}
                error={sentError}
                loading={isLoading || isFetching}
                closeModal={() => setOpenModal(null)} label='Sent Requests'
            />}
            {openModal === 'Pending Requests' && <RequestsModal close={() => setOpenModal(null)} />}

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

                    actions={actions}
                    label='Connections'
                    fields={[
                        'Sent Requests', 'Pending Requests'
                    ]} />

                <ManageAccountCard

                    actions={actions}
                    label='Account setings'
                    fields={[
                        'Blocked Accounts', 'Deactivate Account', 'Delete Account',
                    ]} />
            </div>

        </main>
    )
}
