import "@/lib/polyfills"
import {
  generateSalt,
  deriveKey,
  encryptMnemonic,
  exportKeyMaterial,
} from "@/shared/lib/crypto-storage"

export async function generateMnemonic(): Promise<string[]> {
  const { mnemonicNew } = await import("@ton/crypto")
  return mnemonicNew(24)
}

export async function createWalletFromMnemonic(
  mnemonic: string[],
  password: string,
): Promise<{
  address: string
  encryptedMnemonic: string
  salt: string
  walletVersion: "v5r1"
  keyMaterial: string
}> {
  const { mnemonicToPrivateKey } = await import("@ton/crypto")
  const { WalletContractV5R1 } = await import("@ton/ton")

  const keypair = await mnemonicToPrivateKey(mnemonic)

  const contract = WalletContractV5R1.create({
    publicKey: keypair.publicKey,
    walletId: {
      networkGlobalId: -3,
      context: { workchain: 0, walletVersion: "v5r1", subwalletNumber: 0 },
    },
  })

  const address = contract.address.toString({
    testOnly: true,
    bounceable: false,
  })

  const salt = generateSalt()
  const key = await deriveKey(password, salt)
  const encryptedMnemonicStr = await encryptMnemonic(mnemonic.join(" "), key)
  const keyMaterial = await exportKeyMaterial(key)
  const saltBase64 = btoa(String.fromCharCode(...salt))

  return {
    address,
    encryptedMnemonic: encryptedMnemonicStr,
    salt: saltBase64,
    walletVersion: "v5r1",
    keyMaterial,
  }
}
