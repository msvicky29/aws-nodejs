const express=require('express');
const route=express.Router();
const {login,signUp,addTask,getTask,addProduct,getAllProduct,calculate,getProductById,deleteImage,getProductsFromAPI,loginOtp,verifyOtp}=require('../routes/router');
const auth=require('../middleware/auth')
const upload=require('../middleware/multer')
const rateLimiter=require('../middleware/rateLimiter')
const rateLimitRedis=require('../middleware/rateLimiterRedis')

route.post('/login',login);
route.post('/sign-up',signUp);
route.post('/add-task',auth,rateLimitRedis,addTask)
route.get('/get-task',auth,getTask)
route.post('/add-product',upload.single("image"),addProduct)
route.get('/get-all-products',getAllProduct)
route.post('/calculate',calculate)
route.get('/get-product/:id',getProductById)
route.delete('/delete-img',deleteImage)
route.get('/get-from-api',getProductsFromAPI)
route.post('/login-otp',rateLimitRedis,loginOtp)
route.post('/verify-otp',verifyOtp)

// NOW edit will seen in feature-login branch
module.exports=route;
