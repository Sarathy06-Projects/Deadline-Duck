const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const sharedPackageDir = path.resolve(monorepoRoot, 'packages/shared');

const config = getDefaultConfig(projectRoot);

// Watch only app source and @app/shared on Windows to avoid EMFILE FD exhaustion in .pnpm
config.watchFolders = [projectRoot, sharedPackageDir];

config.resolver.nodeModulesPaths = Array.from(
  new Set([
    ...(config.resolver.nodeModulesPaths ?? []),
    path.resolve(projectRoot, 'node_modules'),
    path.resolve(monorepoRoot, 'node_modules'),
  ]),
);

const existingBlockList = Array.isArray(config.resolver.blockList)
  ? config.resolver.blockList
  : config.resolver.blockList
    ? [config.resolver.blockList]
    : [];

config.resolver.blockList = [
  ...existingBlockList,
  /apps[/\\]mobile-web[/\\]dist[/\\].*/,
  /packages[/\\][^/\\]+[/\\]dist[/\\].*/,
];

module.exports = config;
