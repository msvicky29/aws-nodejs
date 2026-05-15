const RateLimiter =require('../models/RateLimiter')
const auth=require('./auth')
const MAX_REQUEST=5;
const rateLimiter=async(req,res,next)=>{
    try {
        const userId=req.userId;
        console.log("user id from ratelimiter==",userId)
        const rateLimit=await RateLimiter.findOne({userId})
        console.log(rateLimit)
        if(!rateLimit){
            await RateLimiter.create({userId})
            return next()
        }
        console.log("count=",rateLimit.count)
        if(rateLimit.count>=MAX_REQUEST){
            return res.status(429).json({
                success:false,
                message:"Too many requests.Wait for 60 seconds",
            })
        }
        rateLimit.count+=1;
        await rateLimit.save();
        next();
    } catch (error) {
        return res.status(500).json({
                success:false,
                message:"Rate limter error",
            })
    }
}
module.exports=rateLimiter;