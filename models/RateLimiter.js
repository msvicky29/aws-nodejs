const mongoose=require('mongoose')

const RateLimiter=new mongoose.Schema({
    userId:{
        type:String,
        required:true,
        index:true
    },
    count:{
        type:Number,
        required:true,
        default:0
    },
    createdAt:{
        type:Date,
        default:Date.now,
        expires:60
    }
})

module.exports=mongoose.model("RateLimiter",RateLimiter)