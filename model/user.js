import  mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const userSchema=new mongoose.Schema({
    name:{type:String,required:true},
    email:{type:String,required:true,unique:true},
    password:{type:String,required:true},
    diet:{type:String,enum:['veg','nonveg','jain','eggetarian'],required:true},
    allergens:{type:[String],default:[]},
    city:{type:String,required:true},
    budget:{type:Number,default:500},
    address:{type:String,default:''}
},{timestamps:true})

userSchema.pre('save',async function (){
    if (!this.isModified('password')) return 
    this.password=await  bcrypt.hash(this.password,10)
})

const User=mongoose.model('User',userSchema)

export default User