import Restaurant from '../model/restaurant.js'
import Dish from '../model/dishes.js'

export const getRestaurants=async(req,res)=>{
    try{
        const {city,cuisine,rating,maxPrice,veg}=req.query

        const filter={}
        if(city) filter.city=city
        if(cuisine) filter.cuisine = cuisine
        if (rating) filter.rating = { $gte: parseFloat(rating) }
        if (maxPrice) filter.price_band = { $lte: parseInt(maxPrice) }
        
        const restaurants=await Restaurant.find(filter)
         // if veg=true, only return restaurants that have at least one veg dish
        if (veg === 'true') {
            const vegRestaurantIds = await Dish.distinct('restaurant_id', { veg_type: 'veg' })
            restaurants = restaurants.filter(r => vegRestaurantIds.includes(r.id))
        }
        res.json(restaurants)
    }
    catch(e){
        res.status(500).json({message:e.message})
    }
}

export const getMenu = async (req, res) => {
    try {
        const { veg_type, jain, maxPrice, maxSpice } = req.query

        const filter = { restaurant_id: req.params.id }
        if (veg_type) filter.veg_type = veg_type
        if (jain === 'true') filter.jain_friendly = true
        if (maxPrice) filter.price = { $lte: parseInt(maxPrice) }
        if (maxSpice) filter.spice_level = { $lte: parseInt(maxSpice) }

        const dishes = await Dish.find(filter)
        res.json(dishes)
    } catch (e) {
        res.status(500).json({ message: e.message })
    }
}
