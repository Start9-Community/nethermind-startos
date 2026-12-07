import { randomBytes } from 'node:crypto'
import { sdk } from '../sdk'
import { i18n } from '../i18n'
import { storeJson } from '../fileModels/store.json'
import { WALLET_RPC_HOST_ID, WALLET_RPC_PORT } from '../utils'

const { InputSpec, Value } = sdk

const inputSpec = InputSpec.of({
  rotate: Value.toggle({
    name: i18n('Generate a new token'),
    description: i18n(
      'Replace the token. Every wallet using the current URL stops working until you give it a new one.',
    ),
    default: false,
  }),
})

export const walletRpc = sdk.Action.withInput(
  'wallet-rpc',
  async () => ({
    name: i18n('Wallet RPC URL'),
    description: i18n(
      'Show the authenticated Wallet RPC URLs to paste into Ethereum wallets, or generate a new token.',
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),
  inputSpec,
  async () => null,
  async ({ effects, input }) => {
    let token = await storeJson.read((s) => s.walletRpcToken).once()
    if (input.rotate || !token) {
      token = randomBytes(32).toString('hex')
      await storeJson.merge(effects, { walletRpcToken: token })
    }

    const address = (await sdk.host.getOwn(effects, WALLET_RPC_HOST_ID).once())
      ?.bindings[WALLET_RPC_PORT]?.interfaces[WALLET_RPC_HOST_ID]?.addressInfo
      .nonLocal
    const rank = (h: { metadata: { kind: string }; hostname: string }) =>
      h.metadata.kind === 'public-domain'
        ? 0
        : h.hostname.endsWith('.local')
          ? 1
          : h.metadata.kind === 'ipv4'
            ? 2
            : 3
    const urls = [
      ...new Set(
        (address?.format('hostname-info') ?? [])
          .filter((h) => h.ssl)
          .sort((a, b) => rank(a) - rank(b))
          .map((h) => `${address!.toUrl(h).replace(/\/+$/, '')}/${token}`),
      ),
    ]

    if (urls.length === 0)
      return {
        version: '1',
        title: i18n('Wallet RPC URL'),
        message: i18n(
          'No HTTPS address is enabled on Wallet RPC. Enable one under Interfaces → Wallet RPC, then append `/<token>` to it.',
        ),
        result: {
          type: 'single',
          value: token,
          masked: true,
          copyable: true,
          qr: true,
          launchable: false,
        },
      }

    return {
      version: '1',
      title: i18n('Wallet RPC URL'),
      message: i18n(
        'Copy one of the URLs below into your wallet as a custom Ethereum Mainnet network (Chain ID **1**, currency **ETH**). Treat the URL as a secret — anyone with it can query your node and broadcast signed transactions.',
      ),
      result: {
        type: 'group',
        value: urls.map((value) => ({
          type: 'single',
          name: new URL(value).host,
          description: i18n(
            'Paste into your wallet as a custom Ethereum Mainnet RPC URL (requires trusting your StartOS root CA for local addresses).',
          ),
          value,
          masked: true,
          copyable: true,
          qr: true,
          launchable: false,
        })),
      },
    }
  },
)
