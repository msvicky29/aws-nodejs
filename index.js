const express=require('express');
const mongoose=require('mongoose');
const app=express();
require('dotenv').config();
const userRoute=require('./controller/controller');
const {connectRedis} =require('./config/redis')

app.use(express.json());
connectRedis();

mongoose.connect(process.env.MONGODB_URI)
.then(()=>{console.log("Database connected")})
.catch(()=>{console.log("DB Connection issue")})



app.use('/api',userRoute);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

app.listen(3000,()=>{
    console.log("RUNNING......");
})