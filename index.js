const path = require('path');

/**
 * @amorydev/android-agent-kit
 * AI Agent system for Android development — Kotlin + Jetpack Compose
 *
 * Returns the root path of the agent kit so you can reference skill files programmatically.
 */
module.exports = {
  /**
   * Absolute path to the root of the agent kit
   * Use this to load skill files, workflows, or agent definitions
   */
  root: __dirname,

  /**
   * Paths to key directories
   */
  paths: {
    agents:    path.join(__dirname, 'agents'),
    workflows: path.join(__dirname, 'workflows'),
    skills:    path.join(__dirname, 'skills'),
    rules:     path.join(__dirname, 'rules'),
  },

  /**
   * Package metadata
   */
  version: require('./package.json').version,
};
