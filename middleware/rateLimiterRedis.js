const {redisClient} =require('../config/redis')
const MAX_REQUEST=5;
const WINDOW_SIZE=60;
const rateLimitRedis=async(req,res,next)=>{
    try{
        const userId=req.userId;
        const key=`rate_limit:${userId}`

        const count=await redisClient.incr(key);
        console.log("count===",count)
        if(count===1){
            await redisClient.expire(key,WINDOW_SIZE);
        }
        if(count>=MAX_REQUEST){
             return res.status(429).json({
                success:false,
                message:"Too many requests.Wait for 60 seconds",
            })
        }
        next()
    }
    catch(error){
        console.log(error)
        // next()
        return res.status(500).json({
                success:false,
                message:"Rate limter error",
            })
            
    }
}

module.exports=rateLimitRedis;