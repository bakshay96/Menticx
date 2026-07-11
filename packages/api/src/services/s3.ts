import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  MediaConvertClient,
  CreateJobCommand,
} from '@aws-sdk/client-mediaconvert';
import { getSignedUrl as getCFSignedUrl } from '@aws-sdk/cloudfront-signer';
import { validateEnv } from '../config/env';
import { v4 as uuidv4 } from 'uuid';

// ── S3 Client ─────────────────────────────────────────────────
let _s3: S3Client | null = null;
function getS3(): S3Client {
  if (_s3) return _s3;
  const env = validateEnv();
  _s3 = new S3Client({
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID || 'dummy_aws_key_id_placeholder',
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY || 'dummy_aws_secret_placeholder',
    },
  });
  return _s3;
}

// ── MediaConvert Client ───────────────────────────────────────
let _mc: MediaConvertClient | null = null;
function getMediaConvert(): MediaConvertClient {
  if (_mc) return _mc;
  const env = validateEnv();
  _mc = new MediaConvertClient({
    region: env.AWS_REGION,
    endpoint: env.AWS_MEDIACONVERT_ENDPOINT || 'https://dummy-endpoint.mediaconvert.ap-south-1.amazonaws.com',
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID || 'dummy_aws_key_id_placeholder',
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY || 'dummy_aws_secret_placeholder',
    },
  });
  return _mc;
}

/**
 * Generate a pre-signed S3 PUT URL for direct browser upload.
 * The client uploads directly to S3 — AWS credentials never leave the server.
 */
export async function generateUploadPresignedUrl({
  tenantId,
  fileName,
  contentType,
  prefix = 'raw',
}: {
  tenantId: string;
  fileName: string;
  contentType: string;
  prefix?: string;
}): Promise<{ uploadUrl: string; s3Key: string }> {
  const env = validateEnv();
  const ext = fileName.split('.').pop();
  const s3Key = `${prefix}/${tenantId}/${uuidv4()}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: env.AWS_S3_BUCKET || 'dummy-bucket-placeholder',
    Key: s3Key,
    ContentType: contentType,
    // Prevent public access — files served ONLY via CloudFront signed URLs
    Metadata: {
      'tenant-id': tenantId,
      'original-name': encodeURIComponent(fileName),
    },
  });

  const uploadUrl = await getSignedUrl(getS3(), command, { expiresIn: 3600 });
  return { uploadUrl, s3Key };
}

/**
 * Trigger an AWS MediaConvert job to transcode raw video → HLS.
 * Output: multiple quality levels (1080p, 720p, 480p, 360p)
 */
export async function triggerHLSTranscode({
  s3RawKey,
  tenantId,
  subjectId,
}: {
  s3RawKey: string;
  tenantId: string;
  subjectId: string;
}): Promise<string> {
  const env = validateEnv();
  const mc = getMediaConvert();

  const inputUrl = `s3://${env.AWS_S3_BUCKET || 'dummy-bucket-placeholder'}/${s3RawKey}`;
  const outputPrefix = `hls/${tenantId}/${subjectId}/`;

  const job = await mc.send(
    new CreateJobCommand({
      Role: env.AWS_MEDIACONVERT_ROLE_ARN || 'arn:aws:iam::123456789012:role/dummy-role-arn',
      Settings: {
        Inputs: [
          {
            FileInput: inputUrl,
            AudioSelectors: { 'Audio Selector 1': { DefaultSelection: 'DEFAULT' } },
          },
        ],
        OutputGroups: [
          {
            Name: 'Apple HLS',
            OutputGroupSettings: {
              Type: 'HLS_GROUP_SETTINGS',
              HlsGroupSettings: {
                Destination: `s3://${env.AWS_S3_BUCKET || 'dummy-bucket-placeholder'}/${outputPrefix}`,
                SegmentLength: 6,
                MinSegmentLength: 0,
              },
            },
            Outputs: [
              buildHLSOutput('1080p', 1920, 1080, 5000000, 192000),
              buildHLSOutput('720p', 1280, 720, 3000000, 128000),
              buildHLSOutput('480p', 854, 480, 1500000, 96000),
              buildHLSOutput('360p', 640, 360, 800000, 96000),
            ],
          },
        ],
      },
    })
  );

  return job.Job?.Id ?? '';
}

function buildHLSOutput(
  label: string,
  width: number,
  height: number,
  videoBitrate: number,
  audioBitrate: number
) {
  return {
    NameModifier: `_${label}`,
    OutputSettings: { HlsSettings: {} },
    ContainerSettings: { Container: 'M3U8' as const },
    VideoDescription: {
      Width: width,
      Height: height,
      CodecSettings: {
        Codec: 'H_264' as const,
        H264Settings: {
          Bitrate: videoBitrate,
          RateControlMode: 'CBR' as const,
          CodecProfile: 'HIGH' as const,
          GopSize: 90,
          GopSizeUnits: 'FRAMES' as const,
          ParControl: 'INITIALIZE_FROM_SOURCE' as const,
        },
      },
    },
    AudioDescriptions: [
      {
        AudioSourceName: 'Audio Selector 1',
        CodecSettings: {
          Codec: 'AAC' as const,
          AacSettings: {
            Bitrate: audioBitrate,
            SampleRate: 48000,
            Specification: 'MPEG4' as const,
          },
        },
      },
    ],
  };
}

/**
 * Generate a CloudFront signed URL for HLS playlist (.m3u8).
 * Expires in 4 hours — prevents URL sharing/piracy.
 */
export function generateSignedHLSUrl({
  s3Key,
  expiresInSeconds = 14400, // 4 hours
}: {
  s3Key: string;
  expiresInSeconds?: number;
}): string {
  const env = validateEnv();

  const url = `https://${env.AWS_CLOUDFRONT_DOMAIN || 'dummy-cloudfront-domain.net'}/${s3Key}`;
  const dateLessThan = new Date(Date.now() + expiresInSeconds * 1000).toISOString();

  return getCFSignedUrl({
    url,
    keyPairId: env.AWS_CLOUDFRONT_KEY_PAIR_ID || 'dummy-keypair-id',
    dateLessThan,
    privateKey: (env.AWS_CLOUDFRONT_PRIVATE_KEY || 'dummy-private-key').replace(/\\n/g, '\n'),
  });
}

/**
 * Generate a signed S3 GET URL (for PDFs, attachments — not video).
 */
export async function generateDownloadPresignedUrl(s3Key: string): Promise<string> {
  const env = validateEnv();

  const command = new GetObjectCommand({
    Bucket: env.AWS_S3_BUCKET || 'dummy-bucket-placeholder',
    Key: s3Key,
  });

  return getSignedUrl(getS3(), command, { expiresIn: 3600 });
}

/**
 * Delete an S3 object (used when a subject/course is deleted).
 */
export async function deleteS3Object(s3Key: string): Promise<void> {
  const env = validateEnv();
  await getS3().send(
    new DeleteObjectCommand({ Bucket: env.AWS_S3_BUCKET || 'dummy-bucket-placeholder', Key: s3Key })
  );
}
