const {Upload}=require('@aws-sdk/lib-storage')

const s3=require('../config/s3')
const {v4:uuid}=require('uuid');

const uploadToS3=async(file)=>{
    const upload=new Upload({
        client:s3,
        params:{
            Bucket:process.env.BUCKET_NAME,
            Key:`products/${uuid()}-${file.originalName}`,
            Body:file.buffer,
            ContentType:file.mimetype   

        }
    })

    const result=await upload.done();
    return result.Location;
}

module.exports=uploadToS3;

