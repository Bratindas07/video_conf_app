import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import api from '../lib/api'
import { useAuthStore } from '../store/authStore'

export default function ChatPanel({ roomId }) {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [typingUsers, setTypingUsers] = useState(new Set())
  const wsRef = useRef(null)
  const bottomRef = useRef(null)
  const accessToken = useAuthStore((s) => s.accessToken)
  const currentUserId = useAuthStore((s) => s.user?.id)

  useEffect(() => {
    // load history
    api.get(`/api/rooms/${roomId}/messages`).then(({ data }) => setMessages(data))

    const wsUrl = `${(import.meta.env.VITE_WS_URL || 'ws://localhost:8000')}/ws/rooms/${roomId}?token=${accessToken}`
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'message') {
        setMessages((prev) => [...prev, data])
      } else if (data.type === 'typing') {
        setTypingUsers((prev) => {
          const next = new Set(prev)
          data.is_typing ? next.add(data.user_id) : next.delete(data.user_id)
          return next
        })
      }
    }

    return () => ws.close()
  }, [roomId, accessToken])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function sendMessage(e) {
    e.preventDefault()
    if (!draft.trim() || wsRef.current?.readyState !== WebSocket.OPEN) return
    wsRef.current.send(JSON.stringify({ type: 'message', content: draft }))
    setDraft('')
  }

  function handleTyping(value) {
    setDraft(value)
    wsRef.current?.readyState === WebSocket.OPEN &&
      wsRef.current.send(JSON.stringify({ type: 'typing', is_typing: value.length > 0 }))
  }

  return (
    <div className="flex flex-col h-full text-white">
      <div className="px-4 py-3 border-b border-gray-800 font-medium">Chat</div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
        <AnimatePresence initial={false}>
          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${
                m.sender_id === currentUserId
                  ? 'bg-brand-600 ml-auto'
                  : 'bg-gray-800'
              }`}
            >
              {m.content}
            </motion.div>
          ))}
        </AnimatePresence>
        {typingUsers.size > 0 && (
          <p className="text-xs text-gray-400 italic">Someone is typing…</p>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} className="p-3 border-t border-gray-800 flex gap-2">
        <input
          value={draft}
          onChange={(e) => handleTyping(e.target.value)}
          placeholder="Type a message…"
          className="flex-1 rounded-lg bg-gray-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <button className="bg-brand-600 hover:bg-brand-700 rounded-lg px-3 py-2 text-sm">Send</button>
      </form>
    </div>
  )
}
