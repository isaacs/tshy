// liveDev is off when npm packs or publishes the package, because then
// the code has to be compiled.
import config from './config.js'

const { npm_command = '' } = process.env

export default !!config.liveDev &&
  !['pack', 'publish', 'stage'].includes(npm_command)
