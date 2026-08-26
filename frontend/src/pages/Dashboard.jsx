import { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { useAuthStore } from '../store/authStore'

export default function Dashboard() {
  const [roomName, setRoomName] = useState('')
  const [isGroup, setIsGroup] = useState(false)
  const [joinId, setJoinId] = useState('')
  const navigate = useNavigate()
  const logout = useAuthStore((s) => s.logout)

  async function createRoom(e) {
    e.preventDefault()
    const { data } = await api.post('/api/rooms', { name: roomName, is_group: isGroup })
    navigate(`/rooms/${data.id}`)
  }

  async function joinRoom(e) {
    e.preventDefault()
    await api.post(`/api/rooms/${joinId}/join`)
    navigate(`/rooms/${joinId}`)
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-semibold text-brand-900">Your rooms</h1>
          <button onClick={logout} className="text-sm text-gray-500 hover:text-gray-800">
            Log out
          </button>
        </div>

        <motion.form
          onSubmit={createRoom}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white rounded-2xl shadow p-6 space-y-4"
        >
          <h2 className="font-medium text-gray-800">Create a new room</h2>
          <input
            required
            placeholder="Room name"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" checked={isGroup} onChange={(e) => setIsGroup(e.target.checked)} />
            Group room (more than 2 people)
          </label>
          <button className="bg-brand-600 hover:bg-brand-700 text-white rounded-lg px-4 py-2 font-medium transition-colors">
            Create room
          </button>
        </motion.form>

        <motion.form
          onSubmit={joinRoom}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-white rounded-2xl shadow p-6 space-y-4"
        >
          <h2 className="font-medium text-gray-800">Join an existing room</h2>
          <input
            required
            placeholder="Room ID"
            value={joinId}
            onChange={(e) => setJoinId(e.target.value)}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <button className="bg-gray-800 hover:bg-gray-900 text-white rounded-lg px-4 py-2 font-medium transition-colors">
            Join room
          </button>
        </motion.form>
      </div>
    </div>
  )
}
