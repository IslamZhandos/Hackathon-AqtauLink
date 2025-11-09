import { z } from "zod";
import { baseProcedure } from "~/server/trpc/main";
import { minioClient } from "~/server/minio";

export const generatePhotoUploadUrl = baseProcedure
  .input(
    z.object({
      fileName: z.string(),
      fileType: z.string(),
    })
  )
  .mutation(async ({ input }) => {
    const bucketName = "complaints";
    const timestamp = Date.now();
    const objectName = `public/${timestamp}-${input.fileName}`;
    
    // Generate presigned URL valid for 10 minutes
    const uploadUrl = await minioClient.presignedPutObject(
      bucketName,
      objectName,
      10 * 60
    );
    
    return {
      uploadUrl,
      objectName,
    };
  });
