import { sdk } from '../sdk'
import { configure } from './configure'
import { connectedPeers } from './connected-peers'
import { ethereumPulse } from './ethereum-pulse'
import { walletRpc } from './wallet-rpc'

export const actions = sdk.Actions.of()
  .addAction(configure)
  .addAction(walletRpc)
  .addAction(connectedPeers)
  .addAction(ethereumPulse)
