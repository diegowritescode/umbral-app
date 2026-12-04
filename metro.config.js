const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// landing/ is the website: a separate npm project (React 18, three.js) that the app never
// imports. Keep Metro from crawling it and its node_modules.
const landing = new RegExp(`^${path.join(__dirname, 'landing').replace(/[/\\.]/g, '\\$&')}\\/.*`);
const blockList = config.resolver.blockList;
config.resolver.blockList = [...(Array.isArray(blockList) ? blockList : blockList ? [blockList] : []), landing];

module.exports = withNativeWind(config, { input: './src/app/global.css' });
