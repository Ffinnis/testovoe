import "@/lib/polyfills"
import { mnemonicValidate, mnemonicToPrivateKey } from "@ton/crypto"
import {
  WalletContractV5R1,
  WalletContractV4,
  WalletContractV3R2,
} from "@ton/ton"
import {
  generateSalt,
  deriveKey,
  encryptMnemonic,
  exportKeyMaterial,
} from "@/shared/lib/crypto-storage"
import { getTonClient } from "@/shared/lib/ton/client"

export async function validateMnemonic(words: string[]): Promise<boolean> {
  return mnemonicValidate(words)
}

type WalletVersion = "v5r1" | "v4" | "v3r2"

type WalletContract = WalletContractV5R1 | WalletContractV4 | WalletContractV3R2

function createContract(
  version: WalletVersion,
  publicKey: Buffer,
): WalletContract {
  switch (version) {
    case "v5r1":
      return WalletContractV5R1.create({
        publicKey,
        walletId: {
          networkGlobalId: -3,
          context: { workchain: 0, walletVersion: "v5r1", subwalletNumber: 0 },
        },
      })
    case "v4":
      return WalletContractV4.create({ publicKey, workchain: 0 })
    case "v3r2":
      return WalletContractV3R2.create({ publicKey, workchain: 0 })
  }
}

async function deriveAddress(
  mnemonic: string[],
  version: WalletVersion,
): Promise<{ address: string; contract: WalletContract }> {
  const keypair = await mnemonicToPrivateKey(mnemonic)
  const contract = createContract(version, keypair.publicKey)

  const address = contract.address.toString({
    testOnly: true,
    bounceable: false,
  })

  return { address, contract }
}

async function checkBalance(
  mnemonic: string[],
  version: WalletVersion,
): Promise<{ version: WalletVersion; address: string; balance: bigint }> {
  const { address, contract } = await deriveAddress(mnemonic, version)
  const client = getTonClient()
  const opened = client.open(contract)
  const balance = await opened.getBalance()
  return { version, address, balance }
}

export async function detectWalletVersion(
  mnemonic: string[],
): Promise<{ version: WalletVersion; address: string }> {
  const checks = [
    checkBalance(mnemonic, "v5r1"),
    checkBalance(mnemonic, "v4"),
    checkBalance(mnemonic, "v3r2"),
  ]

  const results = await Promise.allSettled(checks)

  // Return first version with balance > 0, checking by priority order
  for (let i = 0; i < results.length; i++) {
    const result = results[i]
    if (result.status === "fulfilled" && result.value.balance > BigInt(0)) {
      return { version: result.value.version, address: result.value.address }
    }
  }

  // Default to V5R1: use fulfilled result if available, else derive fresh
  for (const result of results) {
    if (result.status === "fulfilled" && result.value.version === "v5r1") {
      return { version: "v5r1", address: result.value.address }
    }
  }

  const { address } = await deriveAddress(mnemonic, "v5r1")
  return { version: "v5r1", address }
}

export async function importWallet(
  mnemonic: string[],
  password: string,
  detected?: { version: WalletVersion; address: string },
): Promise<{
  address: string
  encryptedMnemonic: string
  salt: string
  walletVersion: WalletVersion
  keyMaterial: string
}> {
  const { version, address } = detected ?? await detectWalletVersion(mnemonic)

  const salt = generateSalt()
  const key = await deriveKey(password, salt)
  const encryptedMnemonicStr = await encryptMnemonic(mnemonic.join(" "), key)
  const keyMaterial = await exportKeyMaterial(key)
  const saltBase64 = btoa(String.fromCharCode(...salt))

  return {
    address,
    encryptedMnemonic: encryptedMnemonicStr,
    salt: saltBase64,
    walletVersion: version,
    keyMaterial,
  }
}
