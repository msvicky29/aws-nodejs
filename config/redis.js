const redis=require('redis')

const redisClient=redis.createClient({
    url:'redis://127.0.0.1:6379'
})

redisClient.on("error",(err)=>{console.log("Error in connecting redis")})


const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
    console.log("Redis connected");
  }
};

module.exports={redisClient,connectRedis};