import 'dotenv/config'
import mongoose from 'mongoose'
import fs from 'fs'
import Restaurant from './model/restaurant.js'
import Dish from './model/dishes.js'
import connectDB from './db/db.js'

await connectDB()

const restaurants=JSON.parse(fs.readFileSync('./data/restaurants.json','utf-8'))
const dishes=JSON.parse(fs.readFileSync('./data/dishes.json','utf-8'))


await Restaurant.deleteMany({})
await Dish.deleteMany({})

await Restaurant.insertMany(restaurants)
await Dish.insertMany(dishes)

console.log(`seeded ${restaurants.length} restaurants and ${dishes.length} dishes inserted`)


await mongoose.disconnect()