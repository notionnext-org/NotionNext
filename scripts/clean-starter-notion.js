#!/usr/bin/env node
'use strict'
const args = process.argv.slice(2)
process.argv = [process.argv[0], process.argv[1], 'clean-starter', ...args]
import('./matrix/manage.mjs').catch(err => {
  console.error(err)
  process.exit(1)
})
