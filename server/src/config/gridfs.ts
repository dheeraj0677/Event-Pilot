import mongoose from 'mongoose';
import { Readable } from 'stream';

let bucket: mongoose.mongo.GridFSBucket | null = null;

export function getPosterBucket(): mongoose.mongo.GridFSBucket {
  if (!mongoose.connection.db) {
    throw new Error('Database connection not initialized for GridFS');
  }
  if (!bucket || (bucket as unknown as { s?: { db?: unknown } }).s?.db !== mongoose.connection.db) {
    bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: 'eventPosters',
    });
  }
  return bucket;
}

export async function uploadPosterBuffer(
  buffer: Buffer,
  filename: string,
  contentType: string
): Promise<mongoose.Types.ObjectId> {
  const b = getPosterBucket();
  return new Promise((resolve, reject) => {
    const uploadStream = b.openUploadStream(filename, {
      metadata: { contentType },
    });
    Readable.from(buffer)
      .pipe(uploadStream)
      .on('error', reject)
      .on('finish', () => resolve(uploadStream.id as mongoose.Types.ObjectId));
  });
}

export async function deletePosterFile(fileId?: mongoose.Types.ObjectId | null): Promise<void> {
  if (!fileId) return;
  try {
    const b = getPosterBucket();
    await b.delete(fileId);
  } catch {
    // Ignore missing poster files during cleanup
  }
}

export async function openPosterDownloadStream(fileId: mongoose.Types.ObjectId): Promise<{
  stream: mongoose.mongo.GridFSBucketReadStream;
  contentType: string;
}> {
  const b = getPosterBucket();
  const files = await b.find({ _id: fileId }).limit(1).toArray();
  if (!files.length) {
    throw new Error('POSTER_NOT_FOUND');
  }
  const contentType = String(files[0].metadata?.contentType || 'application/octet-stream');
  return {
    stream: b.openDownloadStream(fileId),
    contentType,
  };
}
