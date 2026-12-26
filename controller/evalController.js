import User from '../model/user.js'
import jwt from 'jsonwebtoken'

export const evalToken = async (req, res) => {
    try {
        const { diet, allergens, city, budget } = req.body

        // create a fresh throwaway user
        const email = `eval_${Date.now()}@twiggy.test`
        const user = await User.create({
            name: 'Eval User',
            email,
            password: 'evalpassword123',
            diet: diet || 'nonveg',
            allergens: allergens || [],
            city: city || 'Bengaluru',
            budget: budget || 500,
            address: 'Test Address'
        })

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })

        res.json({ token })
    } catch (e) {
        res.status(500).json({ message: e.message })
    }
}
