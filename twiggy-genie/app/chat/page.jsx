'use client'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'

export default function ChatPage() {
    const router = useRouter()
    const [ready, setReady] = useState(false)
    const [cart, setCart] = useState({ items: [], total: 0 })
    const [input, setInput] = useState('')
    const tokenRef = useRef(null)

    useEffect(() => {
        const t = localStorage.getItem('token')
        if (!t) {
            router.push('/')
        } else {
            tokenRef.current = t
            setReady(true)
        }
    }, [])

    const { messages, sendMessage, status, error } = useChat({
        transport: new DefaultChatTransport({ api: '/api/chat' }),
        onFinish: () => refreshCart()
    })

    const isLoading = status === 'submitted' || status === 'streaming'

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!input.trim() || isLoading) return
        sendMessage({ text: input }, { body: { token: tokenRef.current } })
        setInput('')
    }

    const refreshCart = async () => {
        if (!tokenRef.current) return
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart`, {
            headers: { Authorization: `Bearer ${tokenRef.current}` }
        })
        const data = await res.json()
        setCart(data)
    }

    useEffect(() => {
        if (ready) refreshCart()
    }, [ready])

    if (!ready) return <div className="flex items-center justify-center h-screen">Loading...</div>

    return (
        <div className="flex h-screen bg-gray-50">
            {/* Chat Panel */}
            <div className="flex flex-col flex-1 max-w-3xl mx-auto p-4">
                <div className="bg-orange-500 text-white p-4 rounded-t-xl">
                    <h1 className="text-xl font-bold">🧞 Genie</h1>
                    <p className="text-sm opacity-80">Your AI food ordering assistant</p>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto bg-white p-4 space-y-4">
                    {messages.length === 0 && (
                        <p className="text-gray-400 text-center mt-10">
                            Say something like "order something spicy under ₹300"
                        </p>
                    )}
                    {messages.map((m) => (
                        <div key={m.id}>
                            {m.parts?.map((part, i) => {
                                if (part.type === 'text') {
                                    return (
                                        <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} mb-1`}>
                                            <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm ${
                                                m.role === 'user'
                                                    ? 'bg-orange-500 text-white'
                                                    : 'bg-gray-100 text-gray-800'
                                            }`}>
                                                {part.text}
                                            </div>
                                        </div>
                                    )
                                }
                                if (part.type?.startsWith('tool-')) {
                                    return (
                                        <div key={i} className="text-xs text-gray-400 bg-gray-100 rounded p-2 mb-1">
                                            🔧 {part.toolName}({JSON.stringify(part.input)})
                                        </div>
                                    )
                                }
                                return null
                            })}
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="bg-gray-100 px-4 py-2 rounded-2xl text-sm text-gray-500">
                                Genie is thinking...
                            </div>
                        </div>
                    )}
                    {error && (
                        <div className="text-red-500 text-sm text-center">{error.message}</div>
                    )}
                </div>

                {/* Input */}
                <form onSubmit={handleSubmit} className="bg-white border-t p-4 flex gap-2">
                    <input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="What would you like to order?"
                        className="flex-1 border rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="bg-orange-500 text-white px-4 py-2 rounded-full text-sm disabled:opacity-50"
                    >
                        Send
                    </button>
                </form>
            </div>

            {/* Cart Panel */}
            <div className="w-80 bg-white border-l p-4 hidden lg:block">
                <h2 className="font-bold text-lg mb-4">🛒 Your Cart</h2>
                {cart.items?.length === 0 ? (
                    <p className="text-gray-400 text-sm">Cart is empty</p>
                ) : (
                    <>
                        {cart.items?.map((item) => (
                            <div key={item.dish_id} className="flex justify-between text-sm py-2 border-b">
                                <span>{item.name} x{item.quantity}</span>
                                <span>₹{item.price * item.quantity}</span>
                            </div>
                        ))}
                        <div className="flex justify-between font-bold mt-4">
                            <span>Total</span>
                            <span>₹{cart.total}</span>
                        </div>
                        <button
                            onClick={refreshCart}
                            className="mt-4 w-full text-xs text-gray-400 underline"
                        >
                            Refresh cart
                        </button>
                    </>
                )}
            </div>
        </div>
    )
}
