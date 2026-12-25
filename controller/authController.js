import User from '../model/user.js'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'

export const signup = async (req, res) => {
    try {
        const { name, email, password, diet, allergens, city, budget, address } = req.body

        const existing = await User.findOne({ email })
        if (existing) return res.status(400).json({ message: 'Email already registered' })

        const user = await User.create({ name, email, password, diet, allergens, city, budget, address })
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })

        res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } })
    } catch (e) {
        res.status(500).json({ message: e.message })
    }
}

export const login = async (req, res) => {
    try {
        const { email, password } = req.body

        const user = await User.findOne({ email })
        if (!user) return res.status(400).json({ message: 'Invalid credentials' })

        const match = await bcrypt.compare(password, user.password)
        if (!match) return res.status(400).json({ message: 'Invalid credentials' })

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })
        res.json({ token, user: { id: user._id, name: user.name, email: user.email } })
    } catch (e) {
        res.status(500).json({ message: e.message })
    }
}
