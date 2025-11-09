import { minioClient } from "~/server/minio";
import { Policy } from "minio";
import { seedData } from "./seedData";

async function setup() {
  // Create MinIO bucket for complaint photos
  const bucketName = "complaints";
  const bucketExists = await minioClient.bucketExists(bucketName);
  
  if (!bucketExists) {
    await minioClient.makeBucket(bucketName, "us-east-1");
    console.log(`Created bucket: ${bucketName}`);
    
    // Set bucket policy to allow public read access
    const policy: Policy = {
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: { AWS: ["*"] },
          Action: ["s3:GetObject"],
          Resource: [`arn:aws:s3:::${bucketName}/*`],
        },
      ],
    };
    
    await minioClient.setBucketPolicy(bucketName, JSON.stringify(policy));
    console.log(`Set public read policy for bucket: ${bucketName}`);
  }

  // Seed database with sample data
  await seedData();
}

setup()
  .then(() => {
    console.log("setup.ts complete");
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
