'use client'
import { useChat } from '@ai-sdk/react'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useRef } from 'react'


export default function ChatPage() {
    const router = useRouter()
    
    const [ready, setReady] = useState(false)
    const [cart, setCart] = useState({ items: [], total: 0 })

   const tokenRef = useRef(null)

    useEffect(() => {
        const t = localStorage.getItem('token')
        console.log("token:",t)
        if (!t) {
            router.push('/')
        } else {
            tokenRef.current = t
           
            setReady(true)
        }
    }, [])

    const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
        api: '/api/chat',
        body:  () => ({ token: tokenRef.current }),
        onFinish: () => refreshCart()
    })


    const refreshCart = async () => {
        if (!tokenRef.current) return
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart`, {
            headers: { Authorization: `Bearer ${tokenRef.current}` }
        })
        const data = await res.json()
        console.log(data)
        setCart(data)
    }

    useEffect(() => {
        if (tokenRef.current) refreshCart()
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
                            {/* Tool calls trace */}
                            {m.toolInvocations?.map((t) => (
                                <div key={t.toolCallId} className="text-xs text-gray-400 bg-gray-100 rounded p-2 mb-1">
                                    🔧 {t.toolName}({JSON.stringify(t.args)})
                                </div>
                            ))}
                            {/* Message bubble */}
                            {m.content && (
                                <div className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm ${
                                        m.role === 'user'
                                            ? 'bg-orange-500 text-white'
                                            : 'bg-gray-100 text-gray-800'
                                    }`}>
                                        {m.content}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="bg-gray-100 px-4 py-2 rounded-2xl text-sm text-gray-500">
                                Genie is thinking...
                            </div>
                        </div>
                    )}
                </div>

                {/* Input */}
                <form onSubmit={handleSubmit} className="bg-white border-t p-4 flex gap-2">
                    <input
                        value={input}
                        onChange={handleInputChange}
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
