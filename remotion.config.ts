import {Config} from '@remotion/cli/config';
// 16 GB workstation: one render worker and a bounded fallback frame cache.
Config.setConcurrency(1);
Config.setOffthreadVideoCacheSizeInBytes(128 * 1024 * 1024);
