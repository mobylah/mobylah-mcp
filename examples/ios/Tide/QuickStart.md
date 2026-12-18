# Tide · Mobylah Native 1.8

A SwiftUI sample for a local iOS Simulator on Apple silicon. Both apps are included in `Tide.xcodeproj`. They have no third-party Swift packages, private credentials, paid APIs or provisioning profiles.

## Run it in Xcode

1. Open `Tide.xcodeproj` with Xcode. Select **Tide** and an iPhone Simulator on iOS 17 or newer, then press ⌘R.
2. Select **Open MOBYLAH transfer**. A real receipt from Robinhood Chain mainnet should appear. Check the full transaction hash, exact amount and block. You can expand **Full addresses**.
3. Select **Watch sender** or **Watch recipient**. The current address appears at the top. Tap it for unrounded balances and the block at which they were read.
4. Keep the same simulated device. Select **Relay** in Xcode, press ⌘R, then choose **Open in Tide**. The other app should open directly on the original transfer. Relay also includes malformed and missing-link test cases.
5. Add a second address and restart Tide. The watchlist is saved locally. Swipe a row to remove it.

The test used an iPhone 17 Simulator on iOS 27.3. This archive contains source for the two apps. The local Mobylah controller and its recordings are separate.

## Data boundary

Tide reads [Robinhood Chain](https://docs.robinhood.com/chain/connecting/) through the public JSON-RPC endpoint. The node sees requested account addresses, transaction hashes and request metadata. It may rate-limit requests. The portfolio only shows ETH and MOBYLAH. Use public test addresses only. Never enter a private key or seed phrase.

Tide accepts a 20-byte account address or a transaction URL from Robinhood Blockscout or Robinhood Etherscan. It rejects a bare 32-byte value. The receipt parser requires exactly one supported, successful MOBYLAH transfer. The summary trims decimals for display. **Balance details** and **Exact amount** preserve full precision. The app cannot sign or send a transaction.

- Chain ID `4663`
- Token `0xeb21d3e922f1b72f33b3a9a591d3df6696dca6e8`
- [Public sample transaction](https://robinhoodchain.blockscout.com/tx/0xc8e1d14c2c0452708fb1ace4be996d89c373113f282fb4e48f0ef6e725988056)

## Check the parser

Run in the directory containing the project.

```sh
xcrun swiftc Tide/Network.swift Tests/NetworkChecks.swift -o /tmp/tide-network-checks
/tmp/tide-network-checks
```

The checks use local fixtures. The app itself needs internet access to read fresh public data.
