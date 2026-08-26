import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import anime from 'animejs'
import { LiveKitRoom, VideoConference } from '@livekit/components-react'
import '@livekit/components-styles'
import api from '../lib/api'
import { useAuthStore } from '../store/authStore'
import ChatPanel from '../components/ChatPanel.jsx'

export default function RoomPage() {
  const { roomId } = useParams()
  const [lkToken, setLkToken] = useState(null)
  const [lkUrl, setLkUrl] = useState(null)
  const [showChat, setShowChat] = useState(true)
  const pulseRef = useRef(null)

  useEffect(() => {
    async function fetchToken() {
      const { data } = await api.get(`/api/rooms/${roomId}/livekit-token`)
      setLkToken(data.token)
      setLkUrl(data.livekit_url)
    }
    fetchToken()
  }, [roomId])

  useEffect(() => {
    if (lkToken && pulseRef.current) {
      // anime.js: quick "connected" pulse once the token/room is ready
      anime({
        targets: pulseRef.current,
        scale: [0.85, 1],
        opacity: [0, 1],
        duration: 500,
        easing: 'easeOutElastic(1, 0.6)',
      })
    }
  }, [lkToken])

  if (!lkToken || !lkUrl) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
        <p>Connecting to room…</p>
      </div>
    )
  }

  return (
    <div ref={pulseRef} className="min-h-screen flex bg-gray-900">
      <div className="flex-1">
        <LiveKitRoom
          serverUrl={lkUrl}
          token={lkToken}
          connect
          video
          audio
          data-lk-theme="default"
          style={{ height: '100vh' }}
        >
          <VideoConference />
        </LiveKitRoom>
      </div>

      <motion.div
        initial={false}
        animate={{ width: showChat ? 340 : 0 }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
        className="overflow-hidden border-l border-gray-800 bg-gray-950"
      >
        {showChat && <ChatPanel roomId={roomId} />}
      </motion.div>

      <button
        onClick={() => setShowChat((v) => !v)}
        className="absolute top-4 right-4 z-10 bg-gray-800 text-white text-sm px-3 py-1.5 rounded-lg hover:bg-gray-700"
      >
        {showChat ? 'Hide chat' : 'Show chat'}
      </button>
    </div>
  )
}
