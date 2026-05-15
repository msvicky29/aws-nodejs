const jwt=require('jsonwebtoken');

const auth= async(req,res,next)=>{
    const token=req.headers.authorization?.split(" ")[1];
    if(!token) {
        return res.status(404).json({
            success:false,
            message:"Token not found"
        })
    }

    const decoded=jwt.verify(token,process.env.JWT_SECRET);
    req.userId=decoded.id;
    next();
}

module.exports=auth;