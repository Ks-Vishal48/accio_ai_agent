import Cart from '../model/cart.js'
import Dish from '../model/dishes.js'
import Restaurant from '../model/restaurant.js'


export const addToCart = async (req, res) => {
    try {
        const { dish_id, quantity = 1 } = req.body
        const user = req.user

        const dish = await Dish.findOne({ id: dish_id })
        if (!dish) return res.status(404).json({ message: 'Dish not found' })

        // guardrail: check restaurant is open
        const restaurant = await Restaurant.findOne({ id: dish.restaurant_id })
        if (!restaurant.is_open) return res.status(400).json({ message: 'Restaurant is closed' })

        // guardrail: diet check
        if (user.diet === 'veg' && dish.veg_type !== 'veg')
            return res.status(400).json({ message: 'Dish does not match your diet (veg)' })
        if (user.diet === 'jain' && (!dish.jain_friendly || dish.veg_type !== 'veg'))
            return res.status(400).json({ message: 'Dish is not jain friendly' })
        if (user.diet === 'eggetarian' && dish.veg_type === 'nonveg')
            return res.status(400).json({ message: 'Dish does not match your diet (eggetarian)' })

          // guardrail: allergen check
        const userAllergens = user.allergens || []
        const dishAllergens = dish.allergens || []
        const conflict = dishAllergens.find(a => userAllergens.includes(a))
        if (conflict) return res.status(400).json({ message: `Dish contains ${conflict} which you are allergic to` })

        // get or create cart
         let cart = await Cart.findOne({ user_id: user._id })
        if (!cart) cart = new Cart({ user_id: user._id, items: [], restaurant_id: dish.restaurant_id })

         if (cart.restaurant_id && cart.restaurant_id !== dish.restaurant_id)
            return res.status(400).json({ message: 'Your cart has items from another restaurant. Clear cart first.' })
        const existing = cart.items.find(i => i.dish_id === dish_id)
        if (existing) {
            existing.quantity += quantity
        } else {
            cart.items.push({
                dish_id: dish.id,
                name: dish.name,
                price: dish.price,
                quantity,
                veg_type: dish.veg_type,
                jain_friendly: dish.jain_friendly,
                allergens: dish.allergens,
                restaurant_id: dish.restaurant_id
            })
        }

        cart.restaurant_id = dish.restaurant_id
        await cart.save()
        res.json(cart)
    } catch (e) {
        res.status(500).json({ message: e.message })
    }
}

export const viewCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({ user_id: req.user._id })
        if (!cart) return res.json({ items: [], total: 0 })

        const total = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0)
        res.json({ ...cart.toObject(), total })
    } catch (e) {
        res.status(500).json({ message: e.message })
    }
}


export const clearCart = async (req, res) => {
    try {
        await Cart.findOneAndDelete({ user_id: req.user._id })
        res.json({ message: 'Cart cleared' })
    } catch (e) {
        res.status(500).json({ message: e.message })
    }
}
