# Object Storage Configuration

HT PLUS accesses object storage through the S3-compatible interface. The business code does not depend on a specific storage brand. The `local` mode is still kept for local development without object storage.

## Local Development

`docker-compose.yml` includes a MinIO service. `make dev-all` starts it. The default local configuration uses file system storage. To verify the S3 path, set these variables in the backend environment:

```bash
SKILLHUB_STORAGE_PROVIDER=s3
SKILLHUB_STORAGE_S3_ENDPOINT=http://127.0.0.1:9000
SKILLHUB_STORAGE_S3_ACCESS_KEY=<minio access key>
SKILLHUB_STORAGE_S3_SECRET_KEY=<minio secret key>
SKILLHUB_STORAGE_S3_BUCKET=skillhub
SKILLHUB_STORAGE_S3_FORCE_PATH_STYLE=true
SKILLHUB_STORAGE_S3_AUTO_CREATE_BUCKET=true
```

The environment variables in `docker-compose.yml` control the default MinIO port, account and password. Do not write real production credentials to the repository.

## External S3

When you connect to external S3, also use `SKILLHUB_STORAGE_S3_*`. Make sure that the endpoint, region, bucket, path addressing and credentials are correct. In production, we recommend that you disable automatic bucket creation. The storage administrator must create the bucket in advance and configure a least-privilege policy.

## Diagnostics

You can still use `scripts/storage-diagnostics.sh` for diagnostics in the source environment. It requires an accessible S3 endpoint and a prepared private bucket. It writes only to a random diagnostic prefix and does not change business objects.
