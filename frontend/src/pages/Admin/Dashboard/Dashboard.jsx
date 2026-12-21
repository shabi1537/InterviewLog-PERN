import React, { useState } from 'react'
import { UserNavbar } from '../../../components/UserNavbar/UserNavbar'
import { useGetPendingExperiencesQuery, useGetApprovedExperiencesQuery, useGetRejectedExperiencesQuery, useGetSinglePendingExperienceQuery, useApproveExperienceMutation, useRejectExperienceMutation } from '../../../services/adminApi'
import { apiBaseUrl } from '../../../services/baseApi'
import { ExperienceCard } from '../../../components/AdminDashboard/PendingExpCard/ExperienceCard'

const TABS = ['PENDING', 'APPROVED', 'REJECTED']
const REASONS = ['Spam', 'Fake', 'Abusive']

export const Dashboard = () => {
    const [tab, setTab] = useState('PENDING')
    const [cursor, setCursor] = useState(undefined)
    const [previous, setPrevious] = useState([])
    const [selectedId, setSelectedId] = useState(null)
    const [reason, setReason] = useState(REASONS[0])
    const [actionError, setActionError] = useState('')
    const args = { limit: 10, cursor }
    const pending = useGetPendingExperiencesQuery(args,
        { skip: tab !== 'PENDING', refetchOnMountOrArgChange: true })
    const approved = useGetApprovedExperiencesQuery(args,
        { skip: tab !== 'APPROVED', refetchOnMountOrArgChange: true })
    const rejected = useGetRejectedExperiencesQuery(args,
        { skip: tab !== 'REJECTED', refetchOnMountOrArgChange: true })
    const detail = useGetSinglePendingExperienceQuery(selectedId,
        { skip: !selectedId || tab !== 'PENDING', refetchOnMountOrArgChange: true })
    const [approve, approveState] = useApproveExperienceMutation()
    const [reject, rejectState] = useRejectExperienceMutation()
    const list = tab === 'PENDING' ? pending : tab === 'APPROVED' ? approved : rejected
    const experiences = list.data?.data?.experiences ?? []
    const nextCursor = list.data?.data?.pagination?.nextCursor
    const busy = approveState.isLoading || rejectState.isLoading

    const changeTab = (nextTab) => {
        setTab(nextTab)
        setCursor(undefined)
        setPrevious([])
        setSelectedId(null)
        setActionError('')
    }

    const moderate = async (action) => {
        if (busy || !selectedId) return
        setActionError('')
        try {
            if (action === 'approve') await approve(selectedId).unwrap()
            else await reject({ id: selectedId, reason }).unwrap()
            setSelectedId(null)
            setCursor(undefined)
            setPrevious([])
        } catch (error) {
            setActionError(error?.data?.message || 'Moderation failed. Please try again.')
        }
    }

    return <>
        <UserNavbar />
        <main className="min-h-screen bg-gray-50 pt-24 px-4">
            <div className="w-full max-w-4xl mx-auto">
                <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
                <div className="flex gap-4 mb-8" role="tablist" aria-label="Interview moderation status">
                    {TABS.map(item => <button key={item} type="button" role="tab" aria-selected={tab === item}
                        onClick={() => changeTab(item)} className={`px-4 py-2 ${tab === item ? 'border-b-2 border-gray-700' : ''}`}>
                        {item[0] + item.slice(1).toLowerCase()}
                    </button>)}
                </div>
                {list.isLoading || list.isFetching ? <p>Loading interviews...</p> : list.isError ?
                    <p role="alert">Could not load interviews.</p> : experiences.length === 0 ?
                    <p className="bg-white p-6 rounded-xl shadow">No {tab.toLowerCase()} interview experiences.</p> :
                    <div>{experiences.map(item => <ExperienceCard key={item.id} experience={item}
                        onClick={tab === 'PENDING' ? () => { setSelectedId(item.id); setActionError('') } : undefined} />)}</div>}
                <div className="flex gap-4 my-6">
                    <button type="button" disabled={previous.length === 0 || list.isFetching}
                        onClick={() => { setCursor(previous[previous.length - 1]); setPrevious(previous.slice(0, -1)); setSelectedId(null) }}>Previous</button>
                    <button type="button" disabled={!nextCursor || list.isFetching}
                        onClick={() => { setPrevious([...previous, cursor]); setCursor(nextCursor); setSelectedId(null) }}>Next</button>
                </div>
                {selectedId && tab === 'PENDING' && <section className="bg-white p-6 rounded-xl shadow mb-8" aria-label="Pending interview detail">
                    <button type="button" onClick={() => setSelectedId(null)}>Close</button>
                    {detail.isLoading ? <p>Loading detail...</p> : detail.isError || !detail.data?.data ?
                        <p role="alert">Pending interview unavailable. Refresh the list.</p> : <>
                            <h2 className="text-xl font-semibold my-3">{detail.data.data.title}</h2>
                            <p>{detail.data.data.company_name} · {detail.data.data.role}</p>
                            <p>By {detail.data.data.user?.full_name} at {detail.data.data.college?.name}</p>
                            <p className="whitespace-pre-line my-4">{detail.data.data.description}</p>
                            {detail.data.data.resume_filename && <div className="mb-4">
                                <p>Resume: {detail.data.data.resume_filename}</p>
                                <a className="text-blue-600" target="_blank" rel="noopener noreferrer"
                                    href={`${apiBaseUrl.replace(/\/+$/, '')}/admin/interviews/pending/${encodeURIComponent(selectedId)}/resume`}>
                                    View Resume
                                </a>
                                <a className="text-blue-600 ml-4"
                                    href={`${apiBaseUrl.replace(/\/+$/, '')}/admin/interviews/pending/${encodeURIComponent(selectedId)}/resume?download=1`}>
                                    Download Resume
                                </a>
                            </div>}
                            <div className="flex gap-3 items-center">
                                <button type="button" disabled={busy} onClick={() => moderate('approve')}>Approve</button>
                                <label htmlFor="rejection-reason">Reason</label>
                                <select id="rejection-reason" value={reason} onChange={event => setReason(event.target.value)}>
                                    {REASONS.map(item => <option key={item} value={item}>{item}</option>)}
                                </select>
                                <button type="button" disabled={busy} onClick={() => moderate('reject')}>Reject</button>
                            </div>
                            {actionError && <p role="alert" className="text-red-600">{actionError}</p>}
                        </>}
                </section>}
            </div>
        </main>
    </>
}
