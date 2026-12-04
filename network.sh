#!/usr/bin/env bash
# Switch the Registry and the app between the local Anvil chain and Etherlink Shadownet.
# Usage (Git Bash): ./network.sh local | testnet
# Afterwards: restart `npm run dev` in web/ and run `npm run demo:fresh` (TARs differ per chain).
set -euo pipefail
cd "$(dirname "$0")"
RPC=https://node.shadownet.etherlink.com

case "${1:-}" in
  local)
    docker compose up -d --force-recreate registry-api
    : > web/.env.local
    echo "Registry now anchors on the local Anvil chain (31337)."
    ;;
  testnet)
    [ -f .env.testnet ] || { echo "Missing .env.testnet (testnet wallet)."; exit 1; }
    BAL=$(curl -s -X POST "$RPC" -H "Content-Type: application/json" \
      -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getBalance\",\"params\":[\"$(grep -o '0x[0-9a-fA-F]\{40\}' .env.testnet | head -1)\",\"latest\"]}" | grep -o '"result":"[^"]*"')
    echo "Testnet wallet balance: $BAL"
    [ "$BAL" != '"result":"0x0"' ] || { echo "Wallet is empty. Fund it at https://shadownet.faucet.etherlink.com first."; exit 1; }
    docker compose --env-file .env.testnet up -d --force-recreate registry-api
    printf 'CHAIN_RPC_URL=%s\nNEXT_PUBLIC_CHAIN_RPC_URL=%s\n' "$RPC" "$RPC" > web/.env.local
    echo "Registry now anchors on Etherlink Shadownet (127823). Browsers verify directly against $RPC."
    ;;
  *)
    echo "Usage: ./network.sh local | testnet"; exit 1 ;;
esac
