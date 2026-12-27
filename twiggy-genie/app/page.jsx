'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
    const router = useRouter()
    const [isSignup, setIsSignup] = useState(false)
    const [form, setForm] = useState({
        name: '', email: '', password: '',
        diet: 'veg', allergens: '', city: 'Bengaluru', budget: 500, address: ''
    })
    const [error, setError] = useState('')

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/auth/${isSignup ? 'signup' : 'login'}`
        const body = isSignup
            ? { ...form, allergens: form.allergens.split(',').map(a => a.trim()).filter(Boolean) }
            : { email: form.email, password: form.password }

        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        })
        const data = await res.json()
        if (data.token) {
            localStorage.setItem('token', data.token)
            router.push('/chat')
        } else {
            setError(data.message || 'Something went wrong')
        }
    }

    return (
        <div className="min-h-screen bg-orange-50 flex items-center justify-center">
            <div className="bg-white p-8 rounded-2xl shadow-md w-96">
                <h1 className="text-2xl font-bold text-orange-500 mb-2">🧞 Genie</h1>
                <p className="text-gray-500 text-sm mb-6">by Twiggy — AI food ordering</p>

                <form onSubmit={handleSubmit} className="space-y-3">
                    {isSignup && (
                        <input placeholder="Name" value={form.name}
                            onChange={e => setForm({...form, name: e.target.value})}
                            className="w-full border rounded-lg px-3 py-2 text-sm" />
                    )}
                    <input placeholder="Email" value={form.email} type="email"
                        onChange={e => setForm({...form, email: e.target.value})}
                        className="w-full border rounded-lg px-3 py-2 text-sm" />
                    <input placeholder="Password" value={form.password} type="password"
                        onChange={e => setForm({...form, password: e.target.value})}
                        className="w-full border rounded-lg px-3 py-2 text-sm" />

                    {isSignup && (
                        <>
                            <select value={form.diet} onChange={e => setForm({...form, diet: e.target.value})}
                                className="w-full border rounded-lg px-3 py-2 text-sm">
                                <option value="veg">Vegetarian</option>
                                <option value="nonveg">Non-Vegetarian</option>
                                <option value="jain">Jain</option>
                                <option value="eggetarian">Eggetarian</option>
                            </select>
                            <input placeholder="Allergens (comma separated e.g. peanut, gluten)"
                                value={form.allergens}
                                onChange={e => setForm({...form, allergens: e.target.value})}
                                className="w-full border rounded-lg px-3 py-2 text-sm" />
                            <select value={form.city} onChange={e => setForm({...form, city: e.target.value})}
                                className="w-full border rounded-lg px-3 py-2 text-sm">
                                {['Bengaluru','Mumbai','Delhi','Hyderabad','Chennai','Pune'].map(c => (
                                    <option key={c}>{c}</option>
                                ))}
                            </select>
                            <input placeholder="Address" value={form.address}
                                onChange={e => setForm({...form, address: e.target.value})}
                                className="w-full border rounded-lg px-3 py-2 text-sm" />
                        </>
                    )}

                    {error && <p className="text-red-500 text-xs">{error}</p>}

                    <button type="submit"
                        className="w-full bg-orange-500 text-white py-2 rounded-lg text-sm font-medium">
                        {isSignup ? 'Sign Up' : 'Login'}
                    </button>
                </form>

                <p className="text-center text-sm text-gray-500 mt-4">
                    {isSignup ? 'Already have an account?' : "Don't have an account?"}
                    <button onClick={() => setIsSignup(!isSignup)}
                        className="text-orange-500 ml-1 underline">
                        {isSignup ? 'Login' : 'Sign Up'}
                    </button>
                </p>
            </div>
        </div>
    )
}
